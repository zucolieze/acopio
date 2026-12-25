-- Etapa 12 del refactor: vistas de lectura para la tabla de reportes, la
-- exportación a Excel y, a futuro, integraciones externas (monitores de una
-- planta de silos, tableros). Son la interfaz estable de lectura: ver
-- docs/decisiones/vistas-como-contrato.md antes de cambiar una columna.
--
-- Reglas comunes:
--   - `security_invoker = true`: cada consulta aplica las políticas RLS de
--     quien consulta, así nadie ve datos de trabajos ajenos a través de una
--     vista. Las uniones con trabajos, campañas, campos y perfiles son
--     `left join` para que la fila no desaparezca cuando quien consulta puede
--     ver la pesada pero no esos datos (por ejemplo, un lote de otro trabajo
--     cargado en un destino propio).
--   - Se excluye lo eliminado de forma lógica: pesadas, descargas ajenas,
--     lotes, destinos y trabajos.
--   - Solo lectura y solo para cuentas con sesión.
--
-- No cambia ninguna tabla ni ningún dato.

-- ---------------------------------------------------------------------------
-- vista_pesadas: una fila por pesada propia o descarga ajena.
-- ---------------------------------------------------------------------------

create view public.vista_pesadas
with (security_invoker = true)
as
with pesadas as (
  select
    descarga.id,
    false as es_ajena,
    null::text as duenio,
    true as suma_al_destino,
    descarga.lote_id,
    descarga.destino_id,
    descarga.kilos,
    descarga.fecha,
    descarga.creado_por
  from public.descargas as descarga
  where descarga.eliminado_en is null
  union all
  select
    ajena.id,
    true,
    ajena.duenio,
    ajena.suma_al_destino,
    ajena.lote_id,
    ajena.destino_id,
    ajena.kilos,
    ajena.fecha,
    ajena.creado_por
  from public.descargas_ajenas as ajena
  where ajena.eliminado_en is null
)
select
  pesada.id,
  pesada.es_ajena,
  pesada.duenio,
  pesada.suma_al_destino,
  campo.trabajo_id,
  trabajo.nombre as trabajo,
  campo.campania_id,
  campania.nombre as campania,
  campania.anio as campania_anio,
  lote.campo_id,
  campo.nombre as campo,
  pesada.lote_id,
  lote.nombre as lote,
  lote.cereal,
  pesada.destino_id,
  destino.nombre as destino,
  destino.tipo as tipo_destino,
  case when destino.tipo = 'camion' then destino.nombre end as patente,
  destino.estado as estado_destino,
  destino.trabajo_id as destino_trabajo_id,
  trabajo_destino.nombre as destino_trabajo,
  pesada.kilos,
  pesada.fecha,
  pesada.creado_por as cargada_por_id,
  perfil.nombre_completo as cargada_por
from pesadas as pesada
left join public.lotes as lote on lote.id = pesada.lote_id
left join public.campos as campo on campo.id = lote.campo_id
left join public.campanias as campania on campania.id = campo.campania_id
left join public.trabajos as trabajo on trabajo.id = campo.trabajo_id
left join public.destinos as destino on destino.id = pesada.destino_id
left join public.trabajos as trabajo_destino on trabajo_destino.id = destino.trabajo_id
left join public.perfiles as perfil on perfil.id = pesada.creado_por
where lote.eliminado_en is null
  and destino.eliminado_en is null
  and trabajo.eliminado_en is null
  and trabajo_destino.eliminado_en is null;

comment on view public.vista_pesadas is
  'Una fila por pesada propia o descarga ajena (es_ajena). Interfaz estable de lectura: ver docs/decisiones/vistas-como-contrato.md.';

-- ---------------------------------------------------------------------------
-- vista_destinos: una fila por destino con sus totales.
-- ---------------------------------------------------------------------------

create view public.vista_destinos
with (security_invoker = true)
as
select
  destino.id,
  destino.nombre as destino,
  destino.tipo as tipo_destino,
  destino.estado,
  case when destino.tipo = 'camion' then destino.nombre end as patente,
  destino.trabajo_id,
  trabajo.nombre as trabajo,
  lote.cereal,
  coalesce(propias.kilos, 0) + coalesce(ajenas.kilos, 0) as kilos,
  coalesce(ajenas.kilos, 0) as kilos_ajenos,
  propias.cantidad as cantidad_pesadas,
  ajenas.cantidad as cantidad_descargas_ajenas,
  case when destino.tipo = 'camion' then destino.capacidad_kilos end as limite_kilos,
  case when destino.tipo <> 'camion' then destino.humedad_inicial end
    as humedad_inicial_porcentaje,
  case when destino.tipo <> 'camion' then destino.humedad_cierre end
    as humedad_cierre_porcentaje,
  -- Misma regla que la tarjeta del destino: promedio de todas las lecturas
  -- (también las de etapas anteriores si se reactivó), y vacío mientras falta
  -- la humedad de cierre.
  case
    when destino.tipo <> 'camion' and destino.humedad_cierre is not null
      then round(humedad.promedio, 2)
  end as humedad_promedio_porcentaje,
  destino.creado_en as abierto_en,
  destino.cerrado_en
from public.destinos as destino
left join public.trabajos as trabajo on trabajo.id = destino.trabajo_id
left join public.lotes as lote on lote.id = destino.lote_id
cross join lateral (
  select coalesce(sum(descarga.kilos), 0) as kilos, count(*)::integer as cantidad
  from public.descargas as descarga
  where descarga.destino_id = destino.id
    and descarga.eliminado_en is null
) as propias
cross join lateral (
  select coalesce(sum(ajena.kilos), 0) as kilos, count(*)::integer as cantidad
  from public.descargas_ajenas as ajena
  where ajena.destino_id = destino.id
    and ajena.suma_al_destino
    and ajena.eliminado_en is null
) as ajenas
cross join lateral (
  select avg(lectura.valor) as promedio
  from (
    select (etapa ->> 'inicial')::numeric as valor
    from jsonb_array_elements(destino.historial_humedad) as etapa
    union all
    select (etapa ->> 'cierre')::numeric
    from jsonb_array_elements(destino.historial_humedad) as etapa
    union all
    select destino.humedad_inicial
    union all
    select destino.humedad_cierre
  ) as lectura
  where lectura.valor is not null
) as humedad
where destino.eliminado_en is null
  and trabajo.eliminado_en is null;

comment on view public.vista_destinos is
  'Una fila por destino con totales (incluye descargas ajenas que suman al destino). Interfaz estable de lectura: ver docs/decisiones/vistas-como-contrato.md.';

-- ---------------------------------------------------------------------------
-- Permisos: solo lectura y solo con sesión.
-- ---------------------------------------------------------------------------

revoke all on public.vista_pesadas, public.vista_destinos from public, anon, authenticated;
grant select on public.vista_pesadas, public.vista_destinos to authenticated;
