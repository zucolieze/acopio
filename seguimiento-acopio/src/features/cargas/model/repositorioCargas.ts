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
// `trabajo_id` lo completa el disparador `validar_descarga_ajena` a partir del lote.
type NuevaDescargaAjena = Database['public']['Tables']['descargas_ajenas']['Insert']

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
      .from('destinos')
      .select('*')
      .eq('trabajo_id', trabajoId)
      .order('creado_en', { ascending: false }),
    // Destinos fijados en otros trabajos donde la persona es carrero.
    otrosTrabajos.length > 0
      ? conexion
          .from('destinos')
          .select('*')
          .eq('fijado', true)
          .eq('estado', 'activo')
          .is('eliminado_en', null)
          .in('trabajo_id', otrosTrabajos)
      : Promise.resolve({ data: [] as FilaDestino[], error: null }),
    conexion.from('campos').select('*').eq('trabajo_id', trabajoId).order('creado_en'),
    conexion.from('integrantes').select('usuario_id, rol').eq('trabajo_id', trabajoId),
    conexion
      .from('bitacora_cambios')
      .select('*')
      .eq('trabajo_id', trabajoId)
      .order('ocurrio_en', { ascending: false })
      .limit(100),
    conexion.from('campanias').select('id').eq('trabajo_id', trabajoId).order('creado_en'),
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
      .from('lotes')
      .select('*')
      .in('campo_id', idsCampos)
      .order('creado_en', { ascending: true })
    if (error) throw error
    lotes = datos
  }

  const destinos: FilaDestino[] = [...resultadoDestinos.data, ...resultadoFijados.data]

  // Destinos de otros trabajos que recibieron descargas de lotes de este trabajo.
  if (lotes.length > 0) {
    const idsConocidos = new Set(destinos.map((destino) => destino.id))
    const { data: datos, error } = await conexion
      .from('descargas')
      .select('destino_id')
      .in('lote_id', lotes.map((lote) => lote.id))
      .is('eliminado_en', null)
    if (error) throw error
    const idsFaltantes = [...new Set(datos.map((fila) => fila.destino_id))].filter(
      (id) => !idsConocidos.has(id),
    )
    if (idsFaltantes.length > 0) {
      const { data: externos, error: errorExternos } = await conexion
        .from('destinos')
        .select('*')
        .in('id', idsFaltantes)
      if (errorExternos) throw errorExternos
      destinos.push(...externos)
    }
  }

  let descargas: FilaDescarga[] = []
  if (destinos.length > 0) {
    const { data: datos, error } = await conexion
      .from('descargas')
      .select('*')
      .in('destino_id', destinos.map((destino) => destino.id))
      .order('fecha', { ascending: false })
    if (error) throw error
    descargas = datos.filter((descarga) => descarga.eliminado_en === null)
  }

  // Lotes y campos de otros trabajos que aparecen en estas descargas, para poder
  // mostrar de qué campo y lote viene cada una.
  const idsLotesPropios = new Set(lotes.map((lote) => lote.id))
  const idsLotesAjenos = [
    ...new Set(
      [...descargas.map((descarga) => descarga.lote_id), ...destinos.map((destino) => destino.lote_id)],
    ),
  ].filter((id) => !idsLotesPropios.has(id))
  let lotesAjenos: FilaLote[] = []
  let camposAjenos: FilaCampo[] = []
  if (idsLotesAjenos.length > 0) {
    const { data: datos, error } = await conexion.from('lotes').select('*').in('id', idsLotesAjenos)
    if (error) throw error
    lotesAjenos = datos
    const idsCamposAjenos = [...new Set(datos.map((lote) => lote.campo_id))]
    if (idsCamposAjenos.length > 0) {
      const { data: filasCampos, error: errorCampos } = await conexion
        .from('campos')
        .select('*')
        .in('id', idsCamposAjenos)
      if (errorCampos) throw errorCampos
      camposAjenos = filasCampos
    }
  }

  const resultadoAjenas = await conexion
    .from('descargas_ajenas')
    .select('*')
    .eq('trabajo_id', trabajoId)
    .is('eliminado_en', null)
    .order('fecha', { ascending: false })
  if (resultadoAjenas.error) throw resultadoAjenas.error
  const descargasAjenas: FilaDescargaAjena[] = resultadoAjenas.data

  const bitacora = resultadoBitacora.data
  const idsUsuarios = [
    ...new Set(
      [
        ...descargas.map((descarga) => descarga.creado_por),
        ...destinos.map((destino) => destino.creado_por),
        ...bitacora.map((registro) => registro.actor_id),
        ...resultadoIntegrantes.data.map((integrante) => integrante.usuario_id),
      ].filter((usuarioId): usuarioId is string => usuarioId !== null),
    ),
  ]

  let nombresPerfiles: Record<string, string> = {}
  if (idsUsuarios.length > 0) {
    const { data: perfiles, error } = await conexion
      .from('perfiles')
      .select('id, nombre_completo')
      .in('id', idsUsuarios)
    if (error) throw error
    nombresPerfiles = Object.fromEntries(
      perfiles.map((perfil) => [
        perfil.id,
        perfil.nombre_completo?.trim() || 'Integrante del grupo',
      ]),
    )
  }

  const integrantes = resultadoIntegrantes.data.map((integrante) =>
    aIntegrante(integrante, nombresPerfiles[integrante.usuario_id] ?? 'Integrante del grupo'),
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
  const { error } = await conexion
    .from('descargas_ajenas')
    .insert(deValoresDescargaAjena(valores) as NuevaDescargaAjena)
  if (error) throw error
}

export async function actualizarDescargaAjena(
  conexion: Conexion,
  descargaAjenaId: string,
  valores: ValoresDescargaAjena,
) {
  const { data: datos, error } = await conexion
    .from('descargas_ajenas')
    .update(deValoresDescargaAjena(valores))
    .eq('id', descargaAjenaId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró la descarga ajena o no tenés permiso para editarla.')
}

export async function eliminarDescargaAjena(conexion: Conexion, descargaAjenaId: string) {
  const { data: datos, error } = await conexion
    .from('descargas_ajenas')
    .update({ eliminado_en: new Date().toISOString() })
    .eq('id', descargaAjenaId)
    .is('eliminado_en', null)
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
    .from('campos')
    .insert({ trabajo_id: trabajoId, campania_id: campaniaId, nombre })
    .select('*')
    .single()
  if (error) throw error
  return datos
}

export async function updateField(conexion: Conexion, campoId: string, nombre: string) {
  const { data: datos, error } = await conexion
    .from('campos')
    .update({ nombre })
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
    .from('lotes')
    .insert({ campo_id: campoId, nombre, cereal })
    .select('id')
    .single()
  if (error) throw error
  return datos.id
}

export async function actualizarLote(conexion: Conexion, loteId: string, nombre: string) {
  const { data: datos, error } = await conexion
    .from('lotes')
    .update({ nombre })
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
    .from('lotes')
    .update(deCambiosLote(cambios))
    .eq('id', loteId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el lote o no tenés permiso para editarlo.')
}

export async function eliminarLote(conexion: Conexion, loteId: string) {
  const { data: datos, error } = await conexion
    .from('lotes')
    .update({ eliminado_en: new Date().toISOString() })
    .eq('id', loteId)
    .is('eliminado_en', null)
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
  const { error } = await conexion.from('destinos').insert({
    trabajo_id: trabajoId,
    creado_por: usuarioId,
    lote_id: loteId,
    tipo: tipoDestino,
    nombre,
    capacidad_kilos: capacidadKilos,
    humedad_inicial: humedadInicial,
    humedad_inicial_en: humedadInicial === null ? null : new Date().toISOString(),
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
  const { error } = await conexion.from('descargas').insert({
    destino_id: destinoId,
    lote_id: loteId,
    creado_por: usuarioId,
    kilos,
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
    .from('destinos')
    .update({
      estado: 'cerrado',
      cerrado_en: new Date().toISOString(),
      humedad_cierre: humedadCierre,
      humedad_cierre_en: humedadCierreEn,
      cerrado_desde_trabajo_id: cerradoDesdeTrabajoId,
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
    .from('destinos')
    .update(deCambiosDestino(cambios))
    .eq('id', destinoId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el destino o no tenés permiso para editarlo.')
}

export async function eliminarDestino(conexion: Conexion, destinoId: string) {
  const { data: datos, error } = await conexion
    .from('destinos')
    .update({ eliminado_en: new Date().toISOString() })
    .eq('id', destinoId)
    .is('eliminado_en', null)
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
    .from('descargas')
    .update({ kilos, fecha: fecha.toISOString() })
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
  const { error } = await conexion.rpc('asignar_responsable_descarga', {
    p_descarga_id: descargaId,
    // La función acepta null para quitar el responsable; los tipos generados no lo marcan.
    p_creado_por: usuarioId as string,
  })
  if (error) throw error
}

export async function fijarDestino(
  conexion: Conexion,
  destinoId: string,
  fijado: boolean,
) {
  const { data: datos, error } = await conexion
    .from('destinos')
    .update({ fijado })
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
  const { error } = await conexion.rpc('reactivar_destino', {
    p_destino_id: destinoId,
    // Los camiones se reactivan sin humedad (null); los tipos generados no lo marcan.
    p_humedad_inicial: humedadInicial as number,
  })
  if (error) throw error
}

export async function restaurarDestino(conexion: Conexion, destinoId: string) {
  const { error } = await conexion.rpc('restaurar_destino', {
    p_destino_id: destinoId,
  })
  if (error) throw error
}

export async function eliminarDescarga(conexion: Conexion, descargaId: string) {
  const { data: datos, error } = await conexion
    .from('descargas')
    .update({ eliminado_en: new Date().toISOString() })
    .eq('id', descargaId)
    .is('eliminado_en', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró la descarga o ya fue eliminada.')
}

