-- Etapa 8 del refactor: la base pasa a español y los roles pasan a llamarse
-- carrero y observador. Se conservan todos los datos: tablas, columnas, tipos,
-- restricciones, índices y disparadores se renombran (nunca se borran). Solo se
-- borran y se crean de nuevo las políticas y las funciones, que no guardan
-- datos.
--
-- Todo el archivo corre en una sola transacción: si algo falla, no se aplica
-- nada. Al final se comprueba que no se perdió ninguna fila.
--
-- Decisiones (ver docs/GLOSARIO.md):
--   - La bitácora no se traduce: las filas viejas conservan las claves en
--     inglés dentro de `cambios` y el valor `carga` de `tipo_entidad`.
--   - Las claves del historial de humedad de los destinos sí se traducen.
--   - El disparador `on_auth_user_created` vive en el esquema `auth` y no se
--     toca; solo se renombra su función, que está en `public`.

-- Cantidad de filas antes de empezar, para compararla al final.
create temporary table conteo_antes as
select 'perfiles' as tabla, count(*) as filas from public.profiles
union all select 'trabajos', count(*) from public.groups
union all select 'integrantes', count(*) from public.members
union all select 'campanias', count(*) from public.seasons
union all select 'campos', count(*) from public.fields
union all select 'lotes', count(*) from public.lots
union all select 'destinos', count(*) from public.destinations
union all select 'descargas', count(*) from public.loads
union all select 'bitacora_cambios', count(*) from public.change_audit
union all select 'descargas_ajenas', count(*) from public.external_loads;

-- ---------------------------------------------------------------------------
-- 1. Políticas: se borran ahora y se crean con nombre en español al final.
-- ---------------------------------------------------------------------------

drop policy "Profiles are visible to the user and their group" on public.profiles;
drop policy "Users can update their own profile" on public.profiles;
drop policy "Members can view their groups" on public.groups;
drop policy "Providers can update group work" on public.groups;
drop policy "Members can view their group roster" on public.members;
drop policy "Members can view group seasons" on public.seasons;
drop policy "Providers can create group seasons" on public.seasons;
drop policy "Providers can update group seasons" on public.seasons;
drop policy "Providers can delete group seasons" on public.seasons;
drop policy "Members can view group fields" on public.fields;
drop policy "Providers can create group fields" on public.fields;
drop policy "Observers can create group fields" on public.fields;
drop policy "Work members can update group fields" on public.fields;
drop policy "Providers can delete group fields" on public.fields;
drop policy "Members can view fields of lots loaded into their destinations" on public.fields;
drop policy "Members can view lots in their groups" on public.lots;
drop policy "Providers can create lots in their groups" on public.lots;
drop policy "Observers can create lots in their groups" on public.lots;
drop policy "Work members can update lots in their groups" on public.lots;
drop policy "Members can view lots loaded into their destinations" on public.lots;
drop policy "Members can view active destinations in their groups" on public.destinations;
drop policy "Providers can create destinations" on public.destinations;
drop policy "Providers can update destinations" on public.destinations;
drop policy "Observers can update destinations" on public.destinations;
drop policy "Members can view destinations holding their lots" on public.destinations;
drop policy "Members can view loads in their groups" on public.loads;
drop policy "Providers can add loads to active destinations" on public.loads;
drop policy "Providers can update loads in their groups" on public.loads;
drop policy "Members can view loads from their lots" on public.loads;
drop policy "Members can view work change history" on public.change_audit;
drop policy "Members can view external loads in their groups" on public.external_loads;
drop policy "Work members can add external loads" on public.external_loads;
drop policy "Work members can update external loads" on public.external_loads;

-- ---------------------------------------------------------------------------
-- 2. Tipos enumerados y roles. Renombrar el valor convierte todas las filas a
--    la vez, sin reescribir la tabla.
-- ---------------------------------------------------------------------------

alter type public.member_role rename value 'proveedor' to 'carrero';
alter type public.member_role rename value 'cliente' to 'observador';
alter type public.member_role rename to rol_integrante;
alter type public.destination_type rename to tipo_destino;
alter type public.destination_status rename to estado_destino;

-- ---------------------------------------------------------------------------
-- 3. Tablas y columnas.
-- ---------------------------------------------------------------------------

alter table public.profiles rename to perfiles;
alter table public.perfiles rename column full_name to nombre_completo;
alter table public.perfiles rename column updated_at to actualizado_en;

alter table public.groups rename to trabajos;
alter table public.trabajos rename column name to nombre;
alter table public.trabajos rename column invite_code to codigo_invitacion;
alter table public.trabajos rename column created_by to creado_por;
alter table public.trabajos rename column created_at to creado_en;
alter table public.trabajos rename column deleted_at to eliminado_en;
alter table public.trabajos rename column archived_at to archivado_en;

alter table public.members rename to integrantes;
alter table public.integrantes rename column group_id to trabajo_id;
alter table public.integrantes rename column user_id to usuario_id;
alter table public.integrantes rename column role to rol;
alter table public.integrantes rename column created_at to creado_en;

alter table public.seasons rename to campanias;
alter table public.campanias rename column group_id to trabajo_id;
alter table public.campanias rename column name to nombre;
alter table public.campanias rename column year to anio;
alter table public.campanias rename column created_at to creado_en;

alter table public.fields rename to campos;
alter table public.campos rename column group_id to trabajo_id;
alter table public.campos rename column season_id to campania_id;
alter table public.campos rename column name to nombre;
alter table public.campos rename column created_at to creado_en;

alter table public.lots rename to lotes;
alter table public.lotes rename column field_id to campo_id;
alter table public.lotes rename column name to nombre;
alter table public.lotes rename column hectares to hectareas;
alter table public.lotes rename column created_at to creado_en;
alter table public.lotes rename column deleted_at to eliminado_en;

alter table public.destinations rename to destinos;
alter table public.destinos rename column group_id to trabajo_id;
alter table public.destinos rename column lot_id to lote_id;
alter table public.destinos rename column destination_type to tipo;
alter table public.destinos rename column name to nombre;
alter table public.destinos rename column status to estado;
alter table public.destinos rename column pinned to fijado;
alter table public.destinos rename column closed_from_group_id to cerrado_desde_trabajo_id;
alter table public.destinos rename column capacity_kg to capacidad_kilos;
alter table public.destinos rename column opening_humidity to humedad_inicial;
alter table public.destinos rename column opening_humidity_at to humedad_inicial_en;
alter table public.destinos rename column closing_humidity to humedad_cierre;
alter table public.destinos rename column closing_humidity_at to humedad_cierre_en;
alter table public.destinos rename column humidity_history to historial_humedad;
alter table public.destinos rename column created_by to creado_por;
alter table public.destinos rename column created_at to creado_en;
alter table public.destinos rename column closed_at to cerrado_en;
alter table public.destinos rename column deleted_at to eliminado_en;

alter table public.loads rename to descargas;
alter table public.descargas rename column destination_id to destino_id;
alter table public.descargas rename column lot_id to lote_id;
alter table public.descargas rename column date to fecha;
alter table public.descargas rename column kg to kilos;
alter table public.descargas rename column created_by to creado_por;
alter table public.descargas rename column created_at to creado_en;
alter table public.descargas rename column deleted_at to eliminado_en;

alter table public.change_audit rename to bitacora_cambios;
alter table public.bitacora_cambios rename column group_id to trabajo_id;
alter table public.bitacora_cambios rename column destination_id to destino_id;
alter table public.bitacora_cambios rename column entity_type to tipo_entidad;
alter table public.bitacora_cambios rename column entity_id to entidad_id;
alter table public.bitacora_cambios rename column action to accion;
alter table public.bitacora_cambios rename column occurred_at to ocurrio_en;
alter table public.bitacora_cambios rename column changes to cambios;
alter table public.bitacora_cambios rename column kg_delta to diferencia_kilos;

alter table public.external_loads rename to descargas_ajenas;
alter table public.descargas_ajenas rename column group_id to trabajo_id;
alter table public.descargas_ajenas rename column lot_id to lote_id;
alter table public.descargas_ajenas rename column destination_id to destino_id;
alter table public.descargas_ajenas rename column counts_in_destination to suma_al_destino;
alter table public.descargas_ajenas rename column owner_name to duenio;
alter table public.descargas_ajenas rename column kg to kilos;
alter table public.descargas_ajenas rename column date to fecha;
alter table public.descargas_ajenas rename column created_by to creado_por;
alter table public.descargas_ajenas rename column created_at to creado_en;
alter table public.descargas_ajenas rename column deleted_at to eliminado_en;

-- ---------------------------------------------------------------------------
-- 4. Restricciones e índices (regla <tabla>_<columna>_<tipo>). Renombrar una
--    clave primaria o única renombra también su índice.
-- ---------------------------------------------------------------------------

alter table public.perfiles rename constraint profiles_pkey to perfiles_pkey;
alter table public.perfiles rename constraint profiles_full_name_check to perfiles_nombre_completo_check;
alter table public.perfiles rename constraint profiles_id_fkey to perfiles_id_fkey;

alter table public.trabajos rename constraint groups_pkey to trabajos_pkey;
alter table public.trabajos rename constraint groups_name_check to trabajos_nombre_check;
alter table public.trabajos rename constraint groups_invite_code_check to trabajos_codigo_invitacion_check;
alter table public.trabajos rename constraint groups_invite_code_key to trabajos_codigo_invitacion_key;
alter table public.trabajos rename constraint groups_created_by_fkey to trabajos_creado_por_fkey;

alter table public.integrantes rename constraint members_pkey to integrantes_pkey;
alter table public.integrantes rename constraint members_group_id_user_id_key to integrantes_trabajo_id_usuario_id_key;
alter table public.integrantes rename constraint members_group_id_fkey to integrantes_trabajo_id_fkey;
alter table public.integrantes rename constraint members_user_id_fkey to integrantes_usuario_id_fkey;
alter index public.members_user_id_group_id_idx rename to integrantes_usuario_id_trabajo_id_idx;

alter table public.campanias rename constraint seasons_pkey to campanias_pkey;
alter table public.campanias rename constraint seasons_name_check to campanias_nombre_check;
alter table public.campanias rename constraint seasons_year_check to campanias_anio_check;
alter table public.campanias rename constraint seasons_group_id_name_key to campanias_trabajo_id_nombre_key;
alter table public.campanias rename constraint seasons_id_group_id_key to campanias_id_trabajo_id_key;
alter table public.campanias rename constraint seasons_group_id_fkey to campanias_trabajo_id_fkey;
alter index public.seasons_group_id_idx rename to campanias_trabajo_id_idx;

alter table public.campos rename constraint fields_pkey to campos_pkey;
alter table public.campos rename constraint fields_name_check to campos_nombre_check;
alter table public.campos rename constraint fields_id_group_id_key to campos_id_trabajo_id_key;
alter table public.campos rename constraint fields_season_id_name_key to campos_campania_id_nombre_key;
alter table public.campos rename constraint fields_season_id_group_id_fkey to campos_campania_id_trabajo_id_fkey;
alter index public.fields_group_id_season_id_idx rename to campos_trabajo_id_campania_id_idx;

alter table public.lotes rename constraint lots_pkey to lotes_pkey;
alter table public.lotes rename constraint lots_name_check to lotes_nombre_check;
alter table public.lotes rename constraint lots_cereal_check to lotes_cereal_check;
alter table public.lotes rename constraint lots_hectares_check to lotes_hectareas_check;
alter table public.lotes rename constraint lots_field_id_name_key to lotes_campo_id_nombre_key;
alter table public.lotes rename constraint lots_field_id_fkey to lotes_campo_id_fkey;
alter index public.lots_field_id_idx rename to lotes_campo_id_idx;

alter table public.destinos rename constraint destinations_pkey to destinos_pkey;
alter table public.destinos rename constraint destinations_name_check to destinos_nombre_check;
alter table public.destinos rename constraint destinations_capacity_positive to destinos_capacidad_kilos_check;
alter table public.destinos rename constraint destinations_check to destinos_estado_cerrado_en_check;
alter table public.destinos rename constraint destinations_humidity_history_check to destinos_historial_humedad_check;
alter table public.destinos rename constraint destinations_humidity_range to destinos_humedad_rango_check;
alter table public.destinos rename constraint destinations_humidity_timestamps to destinos_humedad_fechas_check;
alter table public.destinos rename constraint destinations_storage_humidity to destinos_humedad_por_tipo_check;
alter table public.destinos rename constraint destinations_opening_humidity_format to destinos_humedad_inicial_formato_check;
alter table public.destinos rename constraint destinations_closing_humidity_format to destinos_humedad_cierre_formato_check;
alter table public.destinos rename constraint destinations_group_id_fkey to destinos_trabajo_id_fkey;
alter table public.destinos rename constraint destinations_lot_id_fkey to destinos_lote_id_fkey;
alter table public.destinos rename constraint destinations_created_by_fkey to destinos_creado_por_fkey;
alter table public.destinos rename constraint destinations_closed_from_group_id_fkey to destinos_cerrado_desde_trabajo_id_fkey;
alter index public.destinations_group_deleted_idx rename to destinos_trabajo_id_eliminado_en_idx;
alter index public.destinations_group_status_created_idx rename to destinos_trabajo_id_estado_creado_en_idx;
alter index public.destinations_lot_id_idx rename to destinos_lote_id_idx;

alter table public.descargas rename constraint loads_pkey to descargas_pkey;
alter table public.descargas rename constraint loads_kg_check to descargas_kilos_check;
alter table public.descargas rename constraint loads_destination_id_fkey to descargas_destino_id_fkey;
alter table public.descargas rename constraint loads_lot_id_fkey to descargas_lote_id_fkey;
alter table public.descargas rename constraint loads_created_by_fkey to descargas_creado_por_fkey;
alter index public.loads_created_by_idx rename to descargas_creado_por_idx;
alter index public.loads_destination_date_idx rename to descargas_destino_id_fecha_idx;
alter index public.loads_destination_deleted_date_idx rename to descargas_destino_id_eliminado_en_fecha_idx;
alter index public.loads_lot_id_idx rename to descargas_lote_id_idx;

alter table public.bitacora_cambios rename constraint change_audit_pkey to bitacora_cambios_pkey;
alter table public.bitacora_cambios rename constraint change_audit_action_check to bitacora_cambios_accion_check;
alter table public.bitacora_cambios rename constraint change_audit_entity_type_check to bitacora_cambios_tipo_entidad_check;
alter table public.bitacora_cambios rename constraint change_audit_group_id_fkey to bitacora_cambios_trabajo_id_fkey;
alter table public.bitacora_cambios rename constraint change_audit_actor_id_fkey to bitacora_cambios_actor_id_fkey;
alter index public.change_audit_group_occurred_idx rename to bitacora_cambios_trabajo_id_ocurrio_en_idx;
alter index public.change_audit_destination_occurred_idx rename to bitacora_cambios_destino_id_ocurrio_en_idx;

alter table public.descargas_ajenas rename constraint external_loads_pkey to descargas_ajenas_pkey;
alter table public.descargas_ajenas rename constraint external_loads_kg_check to descargas_ajenas_kilos_check;
alter table public.descargas_ajenas rename constraint external_loads_owner_name_check to descargas_ajenas_duenio_check;
alter table public.descargas_ajenas rename constraint external_loads_destination_to_count to descargas_ajenas_suma_al_destino_check;
alter table public.descargas_ajenas rename constraint external_loads_group_id_fkey to descargas_ajenas_trabajo_id_fkey;
alter table public.descargas_ajenas rename constraint external_loads_lot_id_fkey to descargas_ajenas_lote_id_fkey;
alter table public.descargas_ajenas rename constraint external_loads_destination_id_fkey to descargas_ajenas_destino_id_fkey;
alter table public.descargas_ajenas rename constraint external_loads_created_by_fkey to descargas_ajenas_creado_por_fkey;
alter index public.external_loads_group_id_idx rename to descargas_ajenas_trabajo_id_idx;
alter index public.external_loads_lot_id_idx rename to descargas_ajenas_lote_id_idx;
alter index public.external_loads_destination_id_idx rename to descargas_ajenas_destino_id_idx;

-- ---------------------------------------------------------------------------
-- 5. Disparadores. `on_auth_user_created` (esquema auth) queda como está.
-- ---------------------------------------------------------------------------

alter trigger audit_destinations_update on public.destinos rename to bitacora_destinos_al_actualizar;
alter trigger audit_fields_update on public.campos rename to bitacora_campos_al_actualizar;
alter trigger audit_groups_update on public.trabajos rename to bitacora_trabajos_al_actualizar;
alter trigger audit_loads_update on public.descargas rename to bitacora_descargas_al_actualizar;
alter trigger audit_lots_update on public.lotes rename to bitacora_lotes_al_actualizar;
alter trigger create_default_work_structure_after_group_insert on public.trabajos rename to crear_estructura_inicial_tras_crear_trabajo;
alter trigger prevent_lot_deletion_with_active_destinations on public.lotes rename to impedir_eliminar_lote_con_destinos_activos;
alter trigger set_profile_updated_at on public.perfiles rename to actualizar_fecha_perfil;
alter trigger validate_destination_cereal_before_update on public.destinos rename to validar_cereal_destino_antes_de_actualizar;
alter trigger validate_destination_details_before_write on public.destinos rename to validar_datos_destino_antes_de_guardar;
alter trigger validate_load_lot_before_write on public.descargas rename to validar_lote_descarga_antes_de_guardar;
alter trigger validate_external_load_before_write on public.descargas_ajenas rename to validar_descarga_ajena_antes_de_guardar;
alter trigger validate_lot_cereal_before_update on public.lotes rename to validar_cereal_lote_antes_de_actualizar;
alter trigger validate_truck_license_plate_before_write on public.destinos rename to validar_patente_camion_antes_de_guardar;

-- ---------------------------------------------------------------------------
-- 6. Funciones con parámetros: Postgres no deja renombrar parámetros, así que
--    se borran y se crean de nuevo (en orden, porque las de SQL se validan al
--    crearlas). Los permisos se repiten tal cual estaban.
-- ---------------------------------------------------------------------------

drop function public.can_add_load(uuid);
drop function public.can_view_profile(uuid);
drop function public.create_group(text, public.rol_integrante);
drop function public.destination_cereal_conflict(uuid, uuid);
drop function public.destination_has_my_lots(uuid);
drop function public.ensure_default_work_structure(uuid);
drop function public.has_role_for_destination(uuid, public.rol_integrante);
drop function public.has_role_for_field(uuid, public.rol_integrante);
drop function public.has_role_for_group(uuid, public.rol_integrante);
drop function public.has_role_for_lot(uuid, public.rol_integrante);
drop function public.is_group_active(uuid);
drop function public.is_group_member(uuid);
drop function public.is_member_of_lot_group(uuid);
drop function public.join_group(text, public.rol_integrante);
drop function public.lot_group_id(uuid);
drop function public.lot_used_in_my_destinations(uuid);
drop function public.reopen_destination(uuid, numeric);
drop function public.restore_destination(uuid);
drop function public.set_group_archived(uuid, boolean);
drop function public.set_load_attribution(uuid, uuid);

-- Sin parámetros y sin tablas en el cuerpo: alcanza con renombrarla.
alter function public.is_debug_admin() rename to es_admin_de_prueba;

create function public.trabajo_esta_activo(p_trabajo_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.trabajos as t
    where t.id = p_trabajo_id
      and t.eliminado_en is null
  );
$$;

create function public.es_integrante_del_trabajo(p_trabajo_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.integrantes as i
    where i.trabajo_id = p_trabajo_id
      and i.usuario_id = (select auth.uid())
  );
$$;

create function public.trabajo_del_lote(p_lote_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select c.trabajo_id
  from public.lotes as l
  join public.campos as c on c.id = l.campo_id
  where l.id = p_lote_id;
$$;

create function public.es_integrante_del_trabajo_del_lote(p_lote_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.es_integrante_del_trabajo(public.trabajo_del_lote(p_lote_id));
$$;

create function public.tiene_rol_para_trabajo(p_trabajo_id uuid, p_rol public.rol_integrante)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.integrantes as i
    where i.trabajo_id = p_trabajo_id
      and i.usuario_id = (select auth.uid())
      and (
        i.rol = p_rol
        or (i.rol = 'admin' and public.es_admin_de_prueba())
      )
  );
$$;

create function public.tiene_rol_para_destino(p_destino_id uuid, p_rol public.rol_integrante)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.destinos as d
    join public.integrantes as i on i.trabajo_id = d.trabajo_id
    where d.id = p_destino_id
      and public.trabajo_esta_activo(d.trabajo_id)
      and i.usuario_id = (select auth.uid())
      and (
        i.rol = p_rol
        or (i.rol = 'admin' and public.es_admin_de_prueba())
      )
  );
$$;

create function public.tiene_rol_para_campo(p_campo_id uuid, p_rol public.rol_integrante)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.campos as c
    join public.integrantes as i on i.trabajo_id = c.trabajo_id
    where c.id = p_campo_id
      and public.trabajo_esta_activo(c.trabajo_id)
      and i.usuario_id = (select auth.uid())
      and (
        i.rol = p_rol
        or (i.rol = 'admin' and public.es_admin_de_prueba())
      )
  );
$$;

create function public.tiene_rol_para_lote(p_lote_id uuid, p_rol public.rol_integrante)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lotes as l
    join public.campos as c on c.id = l.campo_id
    join public.integrantes as i on i.trabajo_id = c.trabajo_id
    where l.id = p_lote_id
      and i.usuario_id = (select auth.uid())
      and (
        i.rol = p_rol
        or (i.rol = 'admin' and public.es_admin_de_prueba())
      )
  );
$$;

create function public.puede_agregar_descarga(p_destino_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.destinos as d
    join public.integrantes as i on i.trabajo_id = d.trabajo_id
    join public.lotes as l on l.id = d.lote_id
    where d.id = p_destino_id
      and d.estado = 'activo'
      and d.eliminado_en is null
      and l.eliminado_en is null
      and public.trabajo_esta_activo(d.trabajo_id)
      and i.usuario_id = (select auth.uid())
      and (
        i.rol = 'carrero'
        or (i.rol = 'admin' and public.es_admin_de_prueba())
      )
  );
$$;

create function public.puede_ver_perfil(p_perfil_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_perfil_id = (select auth.uid())
    or exists (
      select 1
      from public.integrantes as quien_mira
      join public.integrantes as integrante_del_perfil
        on integrante_del_perfil.trabajo_id = quien_mira.trabajo_id
      where quien_mira.usuario_id = (select auth.uid())
        and integrante_del_perfil.usuario_id = p_perfil_id
    );
$$;

create function public.destino_tiene_mis_lotes(p_destino_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.descargas as de
    where de.destino_id = p_destino_id
      and de.eliminado_en is null
      and public.es_integrante_del_trabajo_del_lote(de.lote_id)
  );
$$;

create function public.lote_usado_en_mis_destinos(p_lote_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.descargas as de
    join public.destinos as d on d.id = de.destino_id
    where de.lote_id = p_lote_id
      and de.eliminado_en is null
      and public.es_integrante_del_trabajo(d.trabajo_id)
  );
$$;

-- Un destino no puede mezclar cereales: cuentan su lote, sus descargas y las
-- descargas ajenas que suman al destino.
create function public.destino_tiene_cereal_mezclado(p_destino_id uuid, p_lote_extra_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(distinct coalesce(lote.cereal, '')) > 1
  from public.lotes as lote
  where lote.id in (
    select d.lote_id from public.destinos as d where d.id = p_destino_id
    union
    select de.lote_id from public.descargas as de
    where de.destino_id = p_destino_id and de.eliminado_en is null
    union
    select a.lote_id from public.descargas_ajenas as a
    where a.destino_id = p_destino_id
      and a.suma_al_destino
      and a.eliminado_en is null
    union
    select p_lote_extra_id where p_lote_extra_id is not null
  );
$$;

create function public.asegurar_estructura_inicial_trabajo(p_trabajo_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_campania_id uuid;
  v_nombre text;
begin
  select t.nombre into v_nombre from public.trabajos as t where t.id = p_trabajo_id;

  insert into public.campanias (trabajo_id, nombre, anio)
  values (p_trabajo_id, 'Campaña inicial', extract(year from now())::integer)
  on conflict (trabajo_id, nombre) do update set nombre = excluded.nombre
  returning id into v_campania_id;

  if not exists (select 1 from public.campos as c where c.trabajo_id = p_trabajo_id) then
    insert into public.campos (trabajo_id, campania_id, nombre)
    values (p_trabajo_id, v_campania_id, coalesce(v_nombre, 'Campo'));
  end if;
end;
$$;

create function public.crear_trabajo(
  p_nombre text,
  p_rol public.rol_integrante default 'observador'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario_id uuid := (select auth.uid());
  v_trabajo_id uuid;
  v_codigo_invitacion text;
begin
  if v_usuario_id is null then
    raise exception 'Tenés que iniciar sesión para crear un trabajo.';
  end if;

  if p_nombre is null or char_length(btrim(p_nombre)) not between 1 and 100 then
    raise exception 'El nombre del trabajo debe tener entre 1 y 100 caracteres.';
  end if;

  if p_rol is null then
    raise exception 'Elegí una modalidad válida.';
  end if;

  if p_rol = 'admin' and not public.es_admin_de_prueba() then
    raise exception 'La modalidad de administración solo está disponible para la cuenta de prueba.';
  end if;

  loop
    select string_agg(
      substr(
        'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
        (get_byte(extensions.gen_random_bytes(1), 0) % 32) + 1,
        1
      ),
      ''
      order by posicion
    )
    into v_codigo_invitacion
    from generate_series(1, 6) as codigos(posicion);

    begin
      insert into public.trabajos (nombre, codigo_invitacion, creado_por)
      values (btrim(p_nombre), v_codigo_invitacion, v_usuario_id)
      returning id into v_trabajo_id;
      exit;
    exception
      when unique_violation then
        v_trabajo_id := null;
    end;
  end loop;

  insert into public.integrantes (trabajo_id, usuario_id, rol)
  values (v_trabajo_id, v_usuario_id, p_rol);

  return v_trabajo_id;
end;
$$;

create function public.unirse_a_trabajo(p_codigo_invitacion text, p_rol public.rol_integrante)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario_id uuid := (select auth.uid());
  v_trabajo_id uuid;
begin
  if v_usuario_id is null then
    raise exception 'Tenés que iniciar sesión para sumarte a un trabajo.';
  end if;

  if p_codigo_invitacion is null
    or char_length(btrim(p_codigo_invitacion)) <> 6
    or p_rol is null
  then
    raise exception 'Ingresá un código válido y elegí una modalidad.';
  end if;

  if p_rol = 'admin' and not public.es_admin_de_prueba() then
    raise exception 'La modalidad de administración solo está disponible para la cuenta de prueba.';
  end if;

  select t.id into v_trabajo_id
  from public.trabajos as t
  where t.codigo_invitacion = upper(btrim(p_codigo_invitacion))
    and t.eliminado_en is null;

  if v_trabajo_id is null then
    raise exception 'El código de invitación no es válido.';
  end if;

  if exists (
    select 1
    from public.integrantes as i
    where i.trabajo_id = v_trabajo_id
      and i.usuario_id = v_usuario_id
  ) then
    raise exception 'Ya formás parte de este trabajo.';
  end if;

  insert into public.integrantes (trabajo_id, usuario_id, rol)
  values (v_trabajo_id, v_usuario_id, p_rol);

  return v_trabajo_id;
end;
$$;

create function public.reactivar_destino(
  p_destino_id uuid,
  p_humedad_inicial numeric default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajo_id uuid;
  v_destino public.destinos%rowtype;
begin
  select d.*
  into v_destino
  from public.destinos as d
  where d.id = p_destino_id
    and d.estado = 'cerrado'
    and d.eliminado_en is null
    and public.trabajo_esta_activo(d.trabajo_id);

  if v_destino.id is null then
    raise exception 'No se encontró el destino cerrado o el trabajo ya no está activo.';
  end if;

  v_trabajo_id := v_destino.trabajo_id;

  if not (
    public.tiene_rol_para_trabajo(v_trabajo_id, 'observador')
    or public.tiene_rol_para_trabajo(v_trabajo_id, 'carrero')
  ) then
    raise exception 'No tenés permiso para reabrir este destino.';
  end if;

  if v_destino.tipo = 'camion' then
    update public.destinos
    set estado = 'activo',
        cerrado_en = null,
        cerrado_desde_trabajo_id = null
    where id = p_destino_id;
    return;
  end if;

  if p_humedad_inicial is null
    or p_humedad_inicial < 10
    or p_humedad_inicial >= 100
    or p_humedad_inicial <> round(p_humedad_inicial, 1)
  then
    raise exception 'Ingresá la humedad inicial nueva con dos cifras, por ejemplo 12 o 12.5.';
  end if;

  update public.destinos
  set estado = 'activo',
      cerrado_en = null,
      cerrado_desde_trabajo_id = null,
      historial_humedad = historial_humedad || jsonb_build_array(
        jsonb_build_object(
          'inicial', v_destino.humedad_inicial,
          'inicial_en', v_destino.humedad_inicial_en,
          'cierre', v_destino.humedad_cierre,
          'cierre_en', v_destino.humedad_cierre_en,
          'cerrado_en', v_destino.cerrado_en
        )
      ),
      humedad_inicial = p_humedad_inicial,
      humedad_inicial_en = now(),
      humedad_cierre = null,
      humedad_cierre_en = null
  where id = p_destino_id;
end;
$$;

create function public.restaurar_destino(p_destino_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajo_id uuid;
begin
  select d.trabajo_id
  into v_trabajo_id
  from public.destinos as d
  where d.id = p_destino_id
    and d.eliminado_en is not null
    and public.trabajo_esta_activo(d.trabajo_id);

  if v_trabajo_id is null then
    raise exception 'No se encontró el destino eliminado o el trabajo ya no está activo.';
  end if;

  if not (
    public.tiene_rol_para_trabajo(v_trabajo_id, 'observador')
    or public.tiene_rol_para_trabajo(v_trabajo_id, 'carrero')
  ) then
    raise exception 'No tenés permiso para restaurar este destino.';
  end if;

  update public.destinos
  set eliminado_en = null
  where id = p_destino_id;
end;
$$;

create function public.archivar_trabajo(p_trabajo_id uuid, p_archivado boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (
    public.tiene_rol_para_trabajo(p_trabajo_id, 'carrero')
    or public.tiene_rol_para_trabajo(p_trabajo_id, 'observador')
  ) then
    raise exception 'No tenés permiso para archivar este trabajo.';
  end if;

  if p_archivado and exists (
    select 1 from public.destinos as d
    where d.trabajo_id = p_trabajo_id
      and d.estado = 'activo'
      and d.eliminado_en is null
  ) then
    raise exception 'Cerrá o eliminá los destinos activos antes de archivar el trabajo.';
  end if;

  update public.trabajos
  set archivado_en = case when p_archivado then now() else null end
  where id = p_trabajo_id;
end;
$$;

create function public.asignar_responsable_descarga(p_descarga_id uuid, p_creado_por uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajo_id uuid;
begin
  select d.trabajo_id
  into v_trabajo_id
  from public.descargas as de
  join public.destinos as d on d.id = de.destino_id
  where de.id = p_descarga_id
    and de.eliminado_en is null
    and d.eliminado_en is null
    and public.trabajo_esta_activo(d.trabajo_id);

  if v_trabajo_id is null then
    raise exception 'No se encontró la pesada o el trabajo ya no está activo.';
  end if;

  if not public.tiene_rol_para_trabajo(v_trabajo_id, 'observador') then
    raise exception 'No tenés permiso para corregir esta pesada.';
  end if;

  if p_creado_por is not null and not exists (
    select 1
    from public.integrantes as i
    where i.trabajo_id = v_trabajo_id
      and i.usuario_id = p_creado_por
  ) then
    raise exception 'La persona elegida no pertenece a este trabajo.';
  end if;

  update public.descargas
  set creado_por = p_creado_por
  where id = p_descarga_id;

  if not found then
    raise exception 'No se pudo actualizar quién realizó la pesada.';
  end if;
end;
$$;

-- Mismos permisos que tenían las funciones originales.
revoke all on function public.trabajo_esta_activo(uuid) from public, anon;
revoke all on function public.es_integrante_del_trabajo(uuid) from public, anon;
revoke all on function public.trabajo_del_lote(uuid) from public, anon;
revoke all on function public.es_integrante_del_trabajo_del_lote(uuid) from public, anon;
revoke all on function public.tiene_rol_para_trabajo(uuid, public.rol_integrante) from public, anon;
revoke all on function public.tiene_rol_para_destino(uuid, public.rol_integrante) from public, anon;
revoke all on function public.tiene_rol_para_campo(uuid, public.rol_integrante) from public, anon;
revoke all on function public.tiene_rol_para_lote(uuid, public.rol_integrante) from public, anon;
revoke all on function public.puede_agregar_descarga(uuid) from public, anon;
revoke all on function public.puede_ver_perfil(uuid) from public, anon;
revoke all on function public.destino_tiene_mis_lotes(uuid) from public, anon;
revoke all on function public.lote_usado_en_mis_destinos(uuid) from public, anon;
revoke all on function public.destino_tiene_cereal_mezclado(uuid, uuid) from public, anon;
revoke all on function public.asegurar_estructura_inicial_trabajo(uuid) from public, anon, authenticated;
revoke all on function public.crear_trabajo(text, public.rol_integrante) from public, anon;
revoke all on function public.unirse_a_trabajo(text, public.rol_integrante) from public, anon;
revoke all on function public.reactivar_destino(uuid, numeric) from public, anon;
revoke all on function public.restaurar_destino(uuid) from public, anon;
revoke all on function public.archivar_trabajo(uuid, boolean) from public, anon;
revoke all on function public.asignar_responsable_descarga(uuid, uuid) from public, anon;

grant execute on function public.trabajo_esta_activo(uuid) to authenticated, service_role;
grant execute on function public.es_integrante_del_trabajo(uuid) to authenticated, service_role;
grant execute on function public.trabajo_del_lote(uuid) to authenticated, service_role;
grant execute on function public.es_integrante_del_trabajo_del_lote(uuid) to authenticated, service_role;
grant execute on function public.tiene_rol_para_trabajo(uuid, public.rol_integrante) to authenticated, service_role;
grant execute on function public.tiene_rol_para_destino(uuid, public.rol_integrante) to authenticated, service_role;
grant execute on function public.tiene_rol_para_campo(uuid, public.rol_integrante) to authenticated, service_role;
grant execute on function public.tiene_rol_para_lote(uuid, public.rol_integrante) to authenticated, service_role;
grant execute on function public.puede_agregar_descarga(uuid) to authenticated, service_role;
grant execute on function public.puede_ver_perfil(uuid) to authenticated, service_role;
grant execute on function public.destino_tiene_mis_lotes(uuid) to authenticated, service_role;
grant execute on function public.lote_usado_en_mis_destinos(uuid) to authenticated, service_role;
grant execute on function public.destino_tiene_cereal_mezclado(uuid, uuid) to authenticated, service_role;
grant execute on function public.asegurar_estructura_inicial_trabajo(uuid) to service_role;
grant execute on function public.crear_trabajo(text, public.rol_integrante) to authenticated, service_role;
grant execute on function public.unirse_a_trabajo(text, public.rol_integrante) to authenticated, service_role;
grant execute on function public.reactivar_destino(uuid, numeric) to authenticated, service_role;
grant execute on function public.restaurar_destino(uuid) to authenticated, service_role;
grant execute on function public.archivar_trabajo(uuid, boolean) to authenticated, service_role;
grant execute on function public.asignar_responsable_descarga(uuid, uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 7. Funciones de los disparadores: se renombran (conservan sus permisos y sus
--    disparadores) y se reescribe el cuerpo con los nombres nuevos.
-- ---------------------------------------------------------------------------

alter function public.create_default_work_structure() rename to crear_estructura_inicial_trabajo;
alter function public.handle_new_user() rename to manejar_usuario_nuevo;
alter function public.prevent_deleting_lot_with_active_destinations() rename to impedir_eliminar_lote_con_destinos_activos;
alter function public.record_entity_change() rename to registrar_cambio_en_bitacora;
alter function public.set_profile_updated_at() rename to actualizar_fecha_perfil;
alter function public.validate_destination_cereal() rename to validar_cereal_destino;
alter function public.validate_destination_details() rename to validar_datos_destino;
alter function public.validate_load_lot() rename to validar_lote_descarga;
alter function public.validate_external_load() rename to validar_descarga_ajena;
alter function public.validate_lot_cereal() rename to validar_cereal_lote;
alter function public.validate_truck_license_plate() rename to validar_patente_camion;

create or replace function public.crear_estructura_inicial_trabajo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.asegurar_estructura_inicial_trabajo(new.id);
  return new;
end;
$$;

-- La clave `full_name` es de los metadatos de Supabase Auth y no se traduce.
create or replace function public.manejar_usuario_nuevo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre_completo)
  values (
    new.id,
    nullif(left(btrim(new.raw_user_meta_data ->> 'full_name'), 120), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function public.impedir_eliminar_lote_con_destinos_activos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lotes_activos integer;
begin
  perform c.id
  from public.campos as c
  where c.id = old.campo_id
  for update;

  select count(*) into v_lotes_activos
  from public.lotes as l
  where l.campo_id = old.campo_id
    and l.eliminado_en is null;

  if old.eliminado_en is null
    and new.eliminado_en is not null
    and v_lotes_activos <= 1
  then
    raise exception 'El trabajo debe conservar al menos un lote activo.';
  end if;

  if old.eliminado_en is null
    and new.eliminado_en is not null
    and exists (
      select 1
      from public.destinos as d
      where d.lote_id = old.id
        and d.estado = 'activo'
        and d.eliminado_en is null
    )
  then
    raise exception 'Cerrá o eliminá los destinos activos del lote antes de eliminarlo.';
  end if;
  return new;
end;
$$;

-- Los valores de `tipo_entidad` (`trabajo`, `campo`, `lote`, `destino`,
-- `carga`) y de `accion` no cambian: la bitácora es un registro histórico.
create or replace function public.registrar_cambio_en_bitacora()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
$$;

create or replace function public.actualizar_fecha_perfil()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

-- Al cambiar el lote de un destino se compara contra sus descargas y contra
-- las descargas ajenas que suman al destino.
create or replace function public.validar_cereal_destino()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.lote_id is distinct from old.lote_id and exists (
    select 1
    from public.lotes as lote_nuevo
    join public.lotes as lote_cargado
      on coalesce(lote_cargado.cereal, '') <> coalesce(lote_nuevo.cereal, '')
    where lote_nuevo.id = new.lote_id
      and (
        exists (
          select 1 from public.descargas as de
          where de.destino_id = new.id
            and de.lote_id = lote_cargado.id
            and de.eliminado_en is null
        )
        or exists (
          select 1 from public.descargas_ajenas as a
          where a.destino_id = new.id
            and a.lote_id = lote_cargado.id
            and a.suma_al_destino
            and a.eliminado_en is null
        )
      )
  ) then
    raise exception 'No se pueden mezclar cereales: el lote nuevo tiene otro cereal que las descargas de este destino.';
  end if;
  return new;
end;
$$;

create or replace function public.validar_datos_destino()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajo_del_lote uuid;
  v_lote_eliminado_en timestamptz;
begin
  select c.trabajo_id into v_trabajo_del_lote
  from public.lotes as l
  join public.campos as c on c.id = l.campo_id
  where l.id = new.lote_id;

  select l.eliminado_en into v_lote_eliminado_en
  from public.lotes as l
  where l.id = new.lote_id;

  if v_trabajo_del_lote is distinct from new.trabajo_id then
    raise exception 'El lote elegido no pertenece a este trabajo o ya no está disponible.';
  end if;
  if v_lote_eliminado_en is not null then
    if tg_op = 'INSERT' then
      raise exception 'No se pueden asignar destinos nuevos a un lote eliminado.';
    elsif old.lote_id is distinct from new.lote_id then
      raise exception 'No se pueden asignar destinos nuevos a un lote eliminado.';
    end if;
  end if;

  if new.tipo = 'camion' then
    if tg_op = 'INSERT' and new.capacidad_kilos is null then
      raise exception 'Ingresá el límite de carga para el camión.';
    end if;
    if tg_op = 'UPDATE'
      and old.tipo is distinct from new.tipo
      and new.capacidad_kilos is null
    then
      raise exception 'Ingresá el límite de carga para el camión.';
    end if;
    new.humedad_inicial := null;
    new.humedad_inicial_en := null;
    new.humedad_cierre := null;
    new.humedad_cierre_en := null;
  else
    if tg_op = 'INSERT' then
      if new.humedad_inicial is null then
        raise exception 'Ingresá la humedad inicial para abrir un silo o silobolsa.';
      end if;
      if new.humedad_inicial_en is null then
        new.humedad_inicial_en := now();
      end if;
    else
      if (new.estado = 'cerrado' or old.tipo = 'camion')
        and new.humedad_inicial is null
      then
        raise exception 'Completá la humedad inicial antes de cerrar el silo o silobolsa.';
      end if;
      if new.estado = 'cerrado' and new.humedad_cierre is null then
        raise exception 'Ingresá la humedad de cierre para cerrar un silo o silobolsa.';
      end if;
      if new.humedad_inicial is distinct from old.humedad_inicial
        and new.humedad_inicial_en is not distinct from old.humedad_inicial_en
      then
        new.humedad_inicial_en := now();
      end if;
      if new.humedad_cierre is distinct from old.humedad_cierre
        and new.humedad_cierre_en is not distinct from old.humedad_cierre_en
      then
        new.humedad_cierre_en := now();
      end if;
    end if;
    if new.humedad_cierre is not null and new.humedad_cierre_en is null then
      new.humedad_cierre_en := now();
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.validar_lote_descarga()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_trabajo_del_destino uuid;
  v_fijado boolean;
  v_trabajo_del_lote uuid;
begin
  select d.trabajo_id, d.fijado into v_trabajo_del_destino, v_fijado
  from public.destinos as d
  where d.id = new.destino_id;

  if new.lote_id is null then
    select d.lote_id into new.lote_id
    from public.destinos as d
    where d.id = new.destino_id;
  end if;

  v_trabajo_del_lote := public.trabajo_del_lote(new.lote_id);

  if v_trabajo_del_lote is null then
    raise exception 'No se encontró el lote elegido.';
  end if;

  if v_trabajo_del_lote is distinct from v_trabajo_del_destino then
    if tg_op = 'INSERT' and not (
      v_fijado
      and public.tiene_rol_para_trabajo(v_trabajo_del_lote, 'carrero')
      and public.tiene_rol_para_trabajo(v_trabajo_del_destino, 'carrero')
    ) then
      raise exception 'Este destino es de otro trabajo. Fijalo en su trabajo para cargarle lotes de otros campos.';
    end if;
  end if;

  if new.eliminado_en is null
    and public.destino_tiene_cereal_mezclado(new.destino_id, new.lote_id)
  then
    raise exception 'No se pueden mezclar cereales: este destino tiene otro cereal que el lote elegido.';
  end if;

  return new;
end;
$$;

create or replace function public.validar_descarga_ajena()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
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
    new.creado_por := old.creado_por;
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
$$;

-- Al cambiar el cereal de un lote se revisan los destinos donde está (como
-- lote del destino, por descargas o por descargas ajenas que suman) y que
-- tengan otro lote con otro cereal.
create or replace function public.validar_cereal_lote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.cereal is distinct from old.cereal and exists (
    select 1
    from public.destinos as d
    where d.eliminado_en is null
      and (
        d.lote_id = new.id
        or exists (
          select 1 from public.descargas as de
          where de.destino_id = d.id and de.lote_id = new.id and de.eliminado_en is null
        )
        or exists (
          select 1 from public.descargas_ajenas as a
          where a.destino_id = d.id and a.lote_id = new.id
            and a.suma_al_destino and a.eliminado_en is null
        )
      )
      and exists (
        select 1
        from public.lotes as otro
        where otro.id <> new.id
          and coalesce(otro.cereal, '') <> coalesce(new.cereal, '')
          and (
            otro.id = d.lote_id
            or exists (
              select 1 from public.descargas as de
              where de.destino_id = d.id and de.lote_id = otro.id and de.eliminado_en is null
            )
            or exists (
              select 1 from public.descargas_ajenas as a
              where a.destino_id = d.id and a.lote_id = otro.id
                and a.suma_al_destino and a.eliminado_en is null
            )
          )
      )
  ) then
    raise exception 'No se puede cambiar el cereal: quedaría mezclado con otro cereal en un destino.';
  end if;
  return new;
end;
$$;

create or replace function public.validar_patente_camion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.tipo = 'camion'
    and new.nombre !~ '^[A-Z0-9]{4,10}$'
  then
    raise exception 'La patente tiene que tener entre 4 y 10 letras o números, sin espacios.';
  end if;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Políticas con nombre en español y los roles nuevos.
-- ---------------------------------------------------------------------------

create policy "El perfil lo ven la persona y su trabajo"
  on public.perfiles for select to authenticated
  using (public.puede_ver_perfil(id));

create policy "Cada persona edita su propio perfil"
  on public.perfiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Los integrantes ven sus trabajos"
  on public.trabajos for select to authenticated
  using (public.es_integrante_del_trabajo(id));

create policy "El carrero edita el trabajo"
  on public.trabajos for update to authenticated
  using (public.tiene_rol_para_trabajo(id, 'carrero'))
  with check (public.tiene_rol_para_trabajo(id, 'carrero'));

create policy "Los integrantes ven la lista del trabajo"
  on public.integrantes for select to authenticated
  using (public.es_integrante_del_trabajo(trabajo_id));

create policy "Los integrantes ven las campañas"
  on public.campanias for select to authenticated
  using (public.es_integrante_del_trabajo(trabajo_id));

create policy "El carrero crea campañas"
  on public.campanias for insert to authenticated
  with check (public.tiene_rol_para_trabajo(trabajo_id, 'carrero'));

create policy "El carrero edita campañas"
  on public.campanias for update to authenticated
  using (public.tiene_rol_para_trabajo(trabajo_id, 'carrero'))
  with check (public.tiene_rol_para_trabajo(trabajo_id, 'carrero'));

create policy "El carrero elimina campañas"
  on public.campanias for delete to authenticated
  using (public.tiene_rol_para_trabajo(trabajo_id, 'carrero'));

create policy "Los integrantes ven los campos"
  on public.campos for select to authenticated
  using (public.es_integrante_del_trabajo(trabajo_id));

create policy "El carrero crea campos"
  on public.campos for insert to authenticated
  with check (public.tiene_rol_para_trabajo(trabajo_id, 'carrero'));

create policy "El observador crea campos"
  on public.campos for insert to authenticated
  with check (public.tiene_rol_para_trabajo(trabajo_id, 'observador'));

create policy "Los integrantes editan campos"
  on public.campos for update to authenticated
  using (
    public.tiene_rol_para_trabajo(trabajo_id, 'carrero')
    or public.tiene_rol_para_trabajo(trabajo_id, 'observador')
  )
  with check (
    public.tiene_rol_para_trabajo(trabajo_id, 'carrero')
    or public.tiene_rol_para_trabajo(trabajo_id, 'observador')
  );

create policy "El carrero elimina campos"
  on public.campos for delete to authenticated
  using (public.tiene_rol_para_trabajo(trabajo_id, 'carrero'));

create policy "Los integrantes ven campos de lotes cargados en sus destinos"
  on public.campos for select to authenticated
  using (
    exists (
      select 1
      from public.lotes as lote
      where lote.campo_id = campos.id
        and public.lote_usado_en_mis_destinos(lote.id)
    )
  );

create policy "Los integrantes ven los lotes del trabajo"
  on public.lotes for select to authenticated
  using (
    public.tiene_rol_para_campo(campo_id, 'observador')
    or public.tiene_rol_para_campo(campo_id, 'carrero')
  );

create policy "El carrero crea lotes"
  on public.lotes for insert to authenticated
  with check (public.tiene_rol_para_campo(campo_id, 'carrero'));

create policy "El observador crea lotes"
  on public.lotes for insert to authenticated
  with check (public.tiene_rol_para_campo(campo_id, 'observador'));

create policy "Los integrantes editan lotes"
  on public.lotes for update to authenticated
  using (
    public.tiene_rol_para_campo(campo_id, 'carrero')
    or public.tiene_rol_para_campo(campo_id, 'observador')
  )
  with check (
    public.tiene_rol_para_campo(campo_id, 'carrero')
    or public.tiene_rol_para_campo(campo_id, 'observador')
  );

create policy "Los integrantes ven los lotes cargados en sus destinos"
  on public.lotes for select to authenticated
  using (public.lote_usado_en_mis_destinos(id));

create policy "Los integrantes ven los destinos del trabajo"
  on public.destinos for select to authenticated
  using (
    public.es_integrante_del_trabajo(trabajo_id)
    and public.trabajo_esta_activo(trabajo_id)
  );

create policy "El carrero crea destinos"
  on public.destinos for insert to authenticated
  with check (
    creado_por = (select auth.uid())
    and estado = 'activo'
    and cerrado_en is null
    and public.tiene_rol_para_trabajo(trabajo_id, 'carrero')
  );

create policy "El carrero edita destinos"
  on public.destinos for update to authenticated
  using (public.tiene_rol_para_trabajo(trabajo_id, 'carrero'))
  with check (public.tiene_rol_para_trabajo(trabajo_id, 'carrero'));

create policy "El observador edita destinos"
  on public.destinos for update to authenticated
  using (public.tiene_rol_para_trabajo(trabajo_id, 'observador'))
  with check (public.tiene_rol_para_trabajo(trabajo_id, 'observador'));

create policy "Los integrantes ven los destinos que tienen sus lotes"
  on public.destinos for select to authenticated
  using (public.destino_tiene_mis_lotes(id));

create policy "Los integrantes ven las descargas del trabajo"
  on public.descargas for select to authenticated
  using (
    public.tiene_rol_para_destino(destino_id, 'carrero')
    or public.tiene_rol_para_destino(destino_id, 'observador')
  );

create policy "El carrero agrega descargas a destinos activos"
  on public.descargas for insert to authenticated
  with check (
    creado_por = (select auth.uid())
    and public.puede_agregar_descarga(destino_id)
  );

create policy "El carrero edita descargas"
  on public.descargas for update to authenticated
  using (public.tiene_rol_para_destino(destino_id, 'carrero'))
  with check (public.tiene_rol_para_destino(destino_id, 'carrero'));

create policy "Los integrantes ven las descargas de sus lotes"
  on public.descargas for select to authenticated
  using (public.es_integrante_del_trabajo_del_lote(lote_id));

create policy "Los integrantes ven la bitácora del trabajo"
  on public.bitacora_cambios for select to authenticated
  using (public.es_integrante_del_trabajo(trabajo_id));

create policy "Los integrantes ven las descargas ajenas del trabajo"
  on public.descargas_ajenas for select to authenticated
  using (public.es_integrante_del_trabajo(trabajo_id));

create policy "Los integrantes agregan descargas ajenas"
  on public.descargas_ajenas for insert to authenticated
  with check (
    public.tiene_rol_para_trabajo(public.trabajo_del_lote(lote_id), 'observador')
    or public.tiene_rol_para_trabajo(public.trabajo_del_lote(lote_id), 'carrero')
  );

create policy "Los integrantes editan descargas ajenas"
  on public.descargas_ajenas for update to authenticated
  using (
    public.tiene_rol_para_trabajo(trabajo_id, 'observador')
    or public.tiene_rol_para_trabajo(trabajo_id, 'carrero')
  )
  with check (
    public.tiene_rol_para_trabajo(public.trabajo_del_lote(lote_id), 'observador')
    or public.tiene_rol_para_trabajo(public.trabajo_del_lote(lote_id), 'carrero')
  );

-- ---------------------------------------------------------------------------
-- 9. Claves del historial de humedad en español. Se apagan los disparadores
--    del destino para que este cambio no quede en la bitácora ni dispare
--    validaciones de la app; las restricciones de la tabla se siguen
--    controlando.
-- ---------------------------------------------------------------------------

alter table public.destinos disable trigger user;

update public.destinos as d
set historial_humedad = (
  select jsonb_agg(
    jsonb_build_object(
      'inicial', etapa.valor -> 'opening',
      'inicial_en', etapa.valor -> 'opening_at',
      'cierre', etapa.valor -> 'closing',
      'cierre_en', etapa.valor -> 'closing_at',
      'cerrado_en', etapa.valor -> 'closed_at'
    )
    order by etapa.orden
  )
  from jsonb_array_elements(d.historial_humedad) with ordinality as etapa(valor, orden)
)
where jsonb_array_length(d.historial_humedad) > 0;

alter table public.destinos enable trigger user;

-- ---------------------------------------------------------------------------
-- 10. Controles finales: si algo no da, se cancela toda la migración.
-- ---------------------------------------------------------------------------

do $$
declare
  v_diferencias text;
  v_politicas integer;
  v_en_tiempo_real integer;
begin
  select string_agg(antes.tabla || ': ' || antes.filas || ' -> ' || despues.filas, ', ')
  into v_diferencias
  from conteo_antes as antes
  join (
    select 'perfiles' as tabla, count(*) as filas from public.perfiles
    union all select 'trabajos', count(*) from public.trabajos
    union all select 'integrantes', count(*) from public.integrantes
    union all select 'campanias', count(*) from public.campanias
    union all select 'campos', count(*) from public.campos
    union all select 'lotes', count(*) from public.lotes
    union all select 'destinos', count(*) from public.destinos
    union all select 'descargas', count(*) from public.descargas
    union all select 'bitacora_cambios', count(*) from public.bitacora_cambios
    union all select 'descargas_ajenas', count(*) from public.descargas_ajenas
  ) as despues using (tabla)
  where antes.filas <> despues.filas;

  if v_diferencias is not null then
    raise exception 'Cambió la cantidad de filas: %', v_diferencias;
  end if;

  if exists (
    select 1 from public.destinos
    where historial_humedad::text like '%"opening%'
      or historial_humedad::text like '%"closing%'
      or historial_humedad::text like '%"closed_at"%'
  ) then
    raise exception 'Quedaron claves en inglés en el historial de humedad.';
  end if;

  select count(*) into v_politicas from pg_policies where schemaname = 'public';
  if v_politicas <> 33 then
    raise exception 'Se esperaban 33 políticas y hay %.', v_politicas;
  end if;

  select count(*) into v_en_tiempo_real
  from pg_publication_tables
  where pubname = 'supabase_realtime'
    and schemaname = 'public'
    and tablename in ('trabajos', 'campos', 'lotes', 'destinos', 'descargas', 'bitacora_cambios', 'descargas_ajenas');
  if v_en_tiempo_real <> 7 then
    raise exception 'Se esperaban 7 tablas en tiempo real y hay %.', v_en_tiempo_real;
  end if;
end;
$$;

-- La API (PostgREST) vuelve a leer el esquema enseguida.
notify pgrst, 'reload schema';
