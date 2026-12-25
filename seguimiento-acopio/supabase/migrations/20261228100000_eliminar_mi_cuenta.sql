-- Etapa 13 del refactor: cada persona puede eliminar su propia cuenta desde la
-- app, como exige Google Play a las apps que permiten crear cuentas.
--
-- Qué pasa (decidido el 25 de diciembre de 2026, ver
-- docs/decisiones/eliminacion-de-cuenta.md):
--   - Se borra el usuario de Auth (correo, contraseña, sesiones e identidades
--     de Google). En cascada se borran su perfil (nombre) y su participación en
--     los trabajos (`integrantes`).
--   - Lo que cargó para el grupo se conserva sin nombre: las columnas
--     `creado_por` de trabajos, destinos, descargas y descargas ajenas, y
--     `actor_id` de la bitácora, pasan a null por sus claves foráneas
--     (`on delete set null`).
--   - Los trabajos donde era la única integrante quedan sin nadie que los vea:
--     se marcan como eliminados en el mismo paso.
--
-- La función corre con los permisos de la base (`security definer`) para poder
-- borrar de `auth.users`, pero solo actúa sobre quien la llama
-- (`auth.uid()`). Así el frontend no necesita la clave `service_role`.
--
-- Mientras se borra la cuenta, las claves foráneas ponen en null quién cargó
-- cada cosa, y eso dispara la bitácora. Ese cambio no lo hizo nadie a mano y,
-- además, la bitácora lo registraría con la cuenta que se está borrando (la
-- clave foránea lo rechaza). Por eso la función marca la transacción
-- (`acopio.eliminando_cuenta`) y la bitácora no registra nada mientras dura.
-- La eliminación de los trabajos que quedan sin integrantes sí se registra:
-- se hace antes de marcar.
--
-- Además, `validar_descarga_ajena()` volvía a poner el `creado_por` anterior en
-- cada actualización, también cuando lo ponía en null la clave foránea al
-- borrarse una cuenta: la descarga ajena quedaba apuntando a una cuenta que ya
-- no existe (pasaba también al borrar una cuenta desde el panel de Supabase).
-- Ahora deja pasar el null solo si la cuenta ya no existe.
--
-- No cambia ninguna tabla ni ningún dato existente: agrega la función y ajusta
-- la bitácora y la validación de descargas ajenas.

create function public.eliminar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario_id uuid := auth.uid();
begin
  if v_usuario_id is null then
    raise exception 'Tenés que iniciar sesión para eliminar tu cuenta.'
      using errcode = '42501';
  end if;

  -- Trabajos donde es la única integrante: nadie más los vería.
  update public.trabajos as t
  set eliminado_en = now()
  where t.eliminado_en is null
    and exists (
      select 1
      from public.integrantes as propia
      where propia.trabajo_id = t.id
        and propia.usuario_id = v_usuario_id
    )
    and not exists (
      select 1
      from public.integrantes as otra
      where otra.trabajo_id = t.id
        and otra.usuario_id <> v_usuario_id
    );

  -- Desde acá la bitácora no registra la anonimización (ver arriba). La marca
  -- vale solo dentro de esta transacción.
  perform set_config('acopio.eliminando_cuenta', 'si', true);

  delete from auth.users where id = v_usuario_id;
end;
$$;

comment on function public.eliminar_mi_cuenta() is
  'Elimina la cuenta de quien la llama. Conserva sin nombre lo que cargó para el grupo. Ver docs/decisiones/eliminacion-de-cuenta.md.';

revoke all on function public.eliminar_mi_cuenta() from public, anon;
grant execute on function public.eliminar_mi_cuenta() to authenticated;

-- ---------------------------------------------------------------------------
-- Bitácora: igual que en 20261226100000_base_en_espaniol.sql, más la salida
-- temprana durante eliminar_mi_cuenta().
-- ---------------------------------------------------------------------------

create or replace function public.registrar_cambio_en_bitacora()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_anterior jsonb := to_jsonb(old);
  v_nuevo jsonb := to_jsonb(new);
  v_trabajo_id uuid;
  v_destino_id uuid;
  v_tipo_entidad text;
  v_accion text := 'editar';
  v_cambios jsonb;
  v_diferencia_kilos numeric(12, 2);
begin
  -- Durante eliminar_mi_cuenta() no se registra la anonimización.
  if current_setting('acopio.eliminando_cuenta', true) = 'si' then
    return new;
  end if;

  if v_anterior -> 'eliminado_en' = 'null'::jsonb
    and v_nuevo -> 'eliminado_en' is not null
    and v_nuevo -> 'eliminado_en' <> 'null'::jsonb
  then
    v_accion := 'eliminar';
  end if;

  select coalesce(
    jsonb_object_agg(
      anterior.key,
      jsonb_build_object(
        'antes', anterior.value,
        'despues', v_nuevo -> anterior.key
      )
    ),
    '{}'::jsonb
  )
  into v_cambios
  from jsonb_each(v_anterior) as anterior
  where anterior.value is distinct from v_nuevo -> anterior.key;

  if v_cambios = '{}'::jsonb then
    return new;
  end if;

  if tg_table_name = 'trabajos' then
    v_trabajo_id := new.id;
    v_tipo_entidad := 'trabajo';
  elsif tg_table_name = 'campos' then
    v_trabajo_id := new.trabajo_id;
    v_tipo_entidad := 'campo';
  elsif tg_table_name = 'lotes' then
    select c.trabajo_id into v_trabajo_id
    from public.campos as c
    where c.id = new.campo_id;
    v_tipo_entidad := 'lote';
  elsif tg_table_name = 'destinos' then
    v_trabajo_id := new.trabajo_id;
    v_destino_id := new.id;
    v_tipo_entidad := 'destino';
  else
    select d.trabajo_id into v_trabajo_id
    from public.destinos as d
    where d.id = new.destino_id;
    v_tipo_entidad := 'carga';
    v_destino_id := new.destino_id;
    if v_anterior -> 'kilos' is distinct from v_nuevo -> 'kilos' then
      v_diferencia_kilos := (new.kilos - old.kilos)::numeric(12, 2);
    end if;
  end if;

  insert into public.bitacora_cambios (
    trabajo_id,
    destino_id,
    tipo_entidad,
    entidad_id,
    accion,
    actor_id,
    cambios,
    diferencia_kilos
  )
  values (
    v_trabajo_id,
    v_destino_id,
    v_tipo_entidad,
    new.id,
    v_accion,
    (select auth.uid()),
    v_cambios,
    v_diferencia_kilos
  );

  return new;
end;
$function$;

-- ---------------------------------------------------------------------------
-- Descargas ajenas: igual que en 20261226100000_base_en_espaniol.sql, salvo
-- que `creado_por` puede pasar a null cuando se borra la cuenta.
-- ---------------------------------------------------------------------------

create or replace function public.validar_descarga_ajena()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  new.trabajo_id := public.trabajo_del_lote(new.lote_id);
  if new.trabajo_id is null then
    raise exception 'No se encontró el lote elegido.';
  end if;

  new.duenio := nullif(btrim(coalesce(new.duenio, '')), '');

  if new.destino_id is null then
    new.suma_al_destino := false;
  elsif not exists (
    select 1 from public.destinos as d
    where d.id = new.destino_id and d.trabajo_id = new.trabajo_id
  ) then
    raise exception 'El destino elegido no pertenece a este trabajo.';
  end if;

  if tg_op = 'UPDATE' then
    -- Quién la cargó no se edita. Solo pasa a null cuando esa cuenta se borró
    -- (`on delete set null`): si se restaurara, quedaría apuntando a una
    -- cuenta que ya no existe.
    if not (
      new.creado_por is null
      and not exists (select 1 from auth.users as u where u.id = old.creado_por)
    ) then
      new.creado_por := old.creado_por;
    end if;
    new.creado_en := old.creado_en;
  end if;

  if new.eliminado_en is null
    and new.suma_al_destino
    and exists (
      select 1
      from public.destinos as d
      join public.lotes as lote_del_destino on lote_del_destino.id = d.lote_id
      join public.lotes as lote_de_la_descarga on lote_de_la_descarga.id = new.lote_id
      where d.id = new.destino_id
        and coalesce(lote_del_destino.cereal, '') <> coalesce(lote_de_la_descarga.cereal, '')
    )
  then
    raise exception 'No se pueden mezclar cereales: este destino tiene otro cereal que el lote.';
  end if;

  return new;
end;
$function$;
