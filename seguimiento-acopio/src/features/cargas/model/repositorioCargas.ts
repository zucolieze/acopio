import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'
import type { TipoDestino } from '@/shared/types/dominio'
import type {
  ActividadDelTrabajo,
  CambiosDestino,
  CambiosLote,
  ValoresDescargaAjena,
} from '../tipos'
import {
  aCampo,
  aDescarga,
  aDescargaAjena,
  aDestino,
  aIntegrante,
  aLote,
  aRegistroBitacora,
  deCambiosDestino,
  deCambiosLote,
  deValoresDescargaAjena,
  type FilaCampo,
  type FilaDescargaAjena,
  type FilaDescarga,
  type FilaDestino,
  type FilaLote,
} from './mapeadores'

type Conexion = SupabaseClient<Database>

export async function obtenerActividadDelTrabajo(
  conexion: Conexion,
  trabajoId: string,
  idsTrabajosConFijados: string[] = [],
): Promise<ActividadDelTrabajo> {
  const otrosTrabajos = idsTrabajosConFijados.filter((id) => id !== trabajoId)
  const [
    resultadoDestinos,
    resultadoFijados,
    resultadoCampos,
    resultadoIntegrantes,
    resultadoBitacora,
    resultadoCampanias,
  ] = await Promise.all([
    conexion
      .from('destinations')
      .select('*')
      .eq('group_id', trabajoId)
      .order('created_at', { ascending: false }),
    // Destinos fijados en otros trabajos donde la persona es carrero.
    otrosTrabajos.length > 0
      ? conexion
          .from('destinations')
          .select('*')
          .eq('pinned', true)
          .eq('status', 'activo')
          .is('deleted_at', null)
          .in('group_id', otrosTrabajos)
      : Promise.resolve({ data: [] as FilaDestino[], error: null }),
    conexion.from('fields').select('*').eq('group_id', trabajoId).order('created_at'),
    conexion.from('members').select('user_id, role').eq('group_id', trabajoId),
    conexion
      .from('change_audit')
      .select('*')
      .eq('group_id', trabajoId)
      .order('occurred_at', { ascending: false })
      .limit(100),
    conexion.from('seasons').select('id').eq('group_id', trabajoId).order('created_at'),
  ])

  if (resultadoDestinos.error) throw resultadoDestinos.error
  if (resultadoFijados.error) throw resultadoFijados.error
  if (resultadoCampos.error) throw resultadoCampos.error
  if (resultadoIntegrantes.error) throw resultadoIntegrantes.error
  if (resultadoBitacora.error) throw resultadoBitacora.error
  if (resultadoCampanias.error) throw resultadoCampanias.error

  const campos: FilaCampo[] = resultadoCampos.data
  const idsCampos = campos.map((campo) => campo.id)
  let lotes: FilaLote[] = []
  if (idsCampos.length > 0) {
    const { data: datos, error } = await conexion
      .from('lots')
      .select('*')
      .in('field_id', idsCampos)
      .order('created_at', { ascending: true })
    if (error) throw error
    lotes = datos
  }

  const destinos: FilaDestino[] = [...resultadoDestinos.data, ...resultadoFijados.data]

  // Destinos de otros trabajos que recibieron descargas de lotes de este trabajo.
  if (lotes.length > 0) {
    const idsConocidos = new Set(destinos.map((destino) => destino.id))
    const { data: datos, error } = await conexion
      .from('loads')
      .select('destination_id')
      .in('lot_id', lotes.map((lote) => lote.id))
      .is('deleted_at', null)
    if (error) throw error
    const idsFaltantes = [...new Set(datos.map((fila) => fila.destination_id))].filter(
      (id) => !idsConocidos.has(id),
    )
    if (idsFaltantes.length > 0) {
      const { data: externos, error: errorExternos } = await conexion
        .from('destinations')
        .select('*')
        .in('id', idsFaltantes)
      if (errorExternos) throw errorExternos
      destinos.push(...externos)
    }
  }

  let descargas: FilaDescarga[] = []
  if (destinos.length > 0) {
    const { data: datos, error } = await conexion
      .from('loads')
      .select('*')
      .in('destination_id', destinos.map((destino) => destino.id))
      .order('date', { ascending: false })
    if (error) throw error
    descargas = datos.filter((descarga) => descarga.deleted_at === null)
  }

  // Lotes y campos de otros trabajos que aparecen en estas descargas, para poder
  // mostrar de qué campo y lote viene cada una.
  const idsLotesPropios = new Set(lotes.map((lote) => lote.id))
  const idsLotesAjenos = [
    ...new Set(
      [...descargas.map((descarga) => descarga.lot_id), ...destinos.map((destino) => destino.lot_id)],
    ),
  ].filter((id) => !idsLotesPropios.has(id))
  let lotesAjenos: FilaLote[] = []
  let camposAjenos: FilaCampo[] = []
  if (idsLotesAjenos.length > 0) {
    const { data: datos, error } = await conexion.from('lots').select('*').in('id', idsLotesAjenos)
    if (error) throw error
    lotesAjenos = datos
    const idsCamposAjenos = [...new Set(datos.map((lote) => lote.field_id))]
    if (idsCamposAjenos.length > 0) {
      const { data: filasCampos, error: errorCampos } = await conexion
        .from('fields')
        .select('*')
        .in('id', idsCamposAjenos)
      if (errorCampos) throw errorCampos
      camposAjenos = filasCampos
    }
  }

  // Si la base todavía no tiene la tabla de descargas ajenas (migración
  // pendiente), la app sigue funcionando sin ellas.
  let descargasAjenas: FilaDescargaAjena[] = []
  const resultadoAjenas = await conexion
    .from('external_loads')
    .select('*')
    .eq('group_id', trabajoId)
    .is('deleted_at', null)
    .order('date', { ascending: false })
  if (resultadoAjenas.error) {
    if (!['PGRST205', '42P01'].includes(resultadoAjenas.error.code)) throw resultadoAjenas.error
  } else {
    descargasAjenas = resultadoAjenas.data
  }

  const bitacora = resultadoBitacora.data
  const idsUsuarios = [
    ...new Set(
      [
        ...descargas.map((descarga) => descarga.created_by),
        ...destinos.map((destino) => destino.created_by),
        ...bitacora.map((registro) => registro.actor_id),
        ...resultadoIntegrantes.data.map((integrante) => integrante.user_id),
      ].filter((usuarioId): usuarioId is string => usuarioId !== null),
    ),
  ]

  let nombresPerfiles: Record<string, string> = {}
  if (idsUsuarios.length > 0) {
    const { data: perfiles, error } = await conexion
      .from('profiles')
      .select('id, full_name')
      .in('id', idsUsuarios)
    if (error) throw error
    nombresPerfiles = Object.fromEntries(
      perfiles.map((perfil) => [
        perfil.id,
        perfil.full_name?.trim() || 'Integrante del grupo',
      ]),
    )
  }

  const integrantes = resultadoIntegrantes.data.map((integrante) =>
    aIntegrante(integrante, nombresPerfiles[integrante.user_id] ?? 'Integrante del grupo'),
  )

  return {
    destinos: destinos.map(aDestino),
    descargas: descargas.map(aDescarga),
    campos: campos.map(aCampo),
    lotes: lotes.map(aLote),
    lotesAjenos: lotesAjenos.map(aLote),
    camposAjenos: camposAjenos.map(aCampo),
    campaniaId: resultadoCampanias.data[0]?.id ?? null,
    integrantes,
    bitacora: bitacora.map(aRegistroBitacora),
    nombresPerfiles,
    descargasAjenas: descargasAjenas.map(aDescargaAjena),
  }
}

export async function agregarDescargaAjena(conexion: Conexion, valores: ValoresDescargaAjena) {
  const { error } = await conexion.from('external_loads').insert(deValoresDescargaAjena(valores))
  if (error) throw error
}

export async function actualizarDescargaAjena(
  conexion: Conexion,
  descargaAjenaId: string,
  valores: ValoresDescargaAjena,
) {
  const { data: datos, error } = await conexion
    .from('external_loads')
    .update(deValoresDescargaAjena(valores))
    .eq('id', descargaAjenaId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró la descarga ajena o no tenés permiso para editarla.')
}

export async function eliminarDescargaAjena(conexion: Conexion, descargaAjenaId: string) {
  const { data: datos, error } = await conexion
    .from('external_loads')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', descargaAjenaId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró la descarga ajena o ya fue eliminada.')
}

export async function createField(
  conexion: Conexion,
  trabajoId: string,
  campaniaId: string,
  nombre: string,
) {
  const { data: datos, error } = await conexion
    .from('fields')
    .insert({ group_id: trabajoId, season_id: campaniaId, name: nombre })
    .select('*')
    .single()
  if (error) throw error
  return datos
}

export async function updateField(conexion: Conexion, campoId: string, nombre: string) {
  const { data: datos, error } = await conexion
    .from('fields')
    .update({ name: nombre })
    .eq('id', campoId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el campo o no tenés permiso para editarlo.')
}

export async function crearLote(
  conexion: Conexion,
  campoId: string,
  nombre: string,
  cereal: string,
) {
  const { data: datos, error } = await conexion
    .from('lots')
    .insert({ field_id: campoId, name: nombre, cereal })
    .select('id')
    .single()
  if (error) throw error
  return datos.id
}

export async function actualizarLote(conexion: Conexion, loteId: string, nombre: string) {
  const { data: datos, error } = await conexion
    .from('lots')
    .update({ name: nombre })
    .eq('id', loteId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el lote o no tenés permiso para editarlo.')
}

export async function actualizarDatosLote(
  conexion: Conexion,
  loteId: string,
  cambios: CambiosLote,
) {
  const { data: datos, error } = await conexion
    .from('lots')
    .update(deCambiosLote(cambios))
    .eq('id', loteId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el lote o no tenés permiso para editarlo.')
}

export async function eliminarLote(conexion: Conexion, loteId: string) {
  const { data: datos, error } = await conexion
    .from('lots')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', loteId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el lote o ya fue eliminado.')
}

export async function crearDestino(
  conexion: Conexion,
  trabajoId: string,
  usuarioId: string,
  loteId: string,
  tipoDestino: TipoDestino,
  nombre: string,
  capacidadKilos: number | null,
  humedadInicial: number | null,
) {
  const { error } = await conexion.from('destinations').insert({
    group_id: trabajoId,
    created_by: usuarioId,
    lot_id: loteId,
    destination_type: tipoDestino,
    name: nombre,
    capacity_kg: capacidadKilos,
    opening_humidity: humedadInicial,
    opening_humidity_at: humedadInicial === null ? null : new Date().toISOString(),
  })
  if (error) throw error
}

export async function agregarDescarga(
  conexion: Conexion,
  destinoId: string,
  usuarioId: string,
  kilos: number,
  loteId: string,
) {
  const { error } = await conexion.from('loads').insert({
    destination_id: destinoId,
    lot_id: loteId,
    created_by: usuarioId,
    kg: kilos,
  })
  if (error) throw error
}

export async function cerrarDestino(
  conexion: Conexion,
  destinoId: string,
  humedadCierre: number | null,
  cerradoDesdeTrabajoId: string,
) {
  const humedadCierreEn = humedadCierre === null ? null : new Date().toISOString()
  const { data: datos, error } = await conexion
    .from('destinations')
    .update({
      status: 'cerrado',
      closed_at: new Date().toISOString(),
      closing_humidity: humedadCierre,
      closing_humidity_at: humedadCierreEn,
      closed_from_group_id: cerradoDesdeTrabajoId,
    })
    .eq('id', destinoId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el destino o ya fue cerrado.')
}

export async function actualizarDestino(
  conexion: Conexion,
  destinoId: string,
  cambios: CambiosDestino,
) {
  const { data: datos, error } = await conexion
    .from('destinations')
    .update(deCambiosDestino(cambios))
    .eq('id', destinoId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el destino o no tenés permiso para editarlo.')
}

export async function eliminarDestino(conexion: Conexion, destinoId: string) {
  const { data: datos, error } = await conexion
    .from('destinations')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', destinoId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el destino o ya fue eliminado.')
}

export async function actualizarDescarga(
  conexion: Conexion,
  descargaId: string,
  kilos: number,
  fecha: Date,
) {
  const { data: datos, error } = await conexion
    .from('loads')
    .update({ kg: kilos, date: fecha.toISOString() })
    .eq('id', descargaId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró la descarga o no tenés permiso para editarla.')
}

export async function asignarResponsableDescarga(
  conexion: Conexion,
  descargaId: string,
  usuarioId: string | null,
) {
  const { error } = await conexion.rpc('set_load_attribution', {
    p_load_id: descargaId,
    p_created_by: usuarioId,
  })
  if (error) throw error
}

export async function fijarDestino(
  conexion: Conexion,
  destinoId: string,
  fijado: boolean,
) {
  const { data: datos, error } = await conexion
    .from('destinations')
    .update({ pinned: fijado })
    .eq('id', destinoId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el destino o no tenés permiso para cambiarlo.')
}

export async function reactivarDestino(
  conexion: Conexion,
  destinoId: string,
  humedadInicial: number | null,
) {
  const { error } = await conexion.rpc('reopen_destination', {
    p_destination_id: destinoId,
    p_opening_humidity: humedadInicial,
  })
  if (error) throw error
}

export async function restaurarDestino(conexion: Conexion, destinoId: string) {
  const { error } = await conexion.rpc('restore_destination', {
    p_destination_id: destinoId,
  })
  if (error) throw error
}

export async function eliminarDescarga(conexion: Conexion, descargaId: string) {
  const { data: datos, error } = await conexion
    .from('loads')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', descargaId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró la descarga o ya fue eliminada.')
}

