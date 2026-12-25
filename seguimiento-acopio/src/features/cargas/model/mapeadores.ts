import type { Database } from '@/shared/lib/database.types'
import type {
  CambiosDestino,
  CambiosLote,
  Campo,
  Descarga,
  DescargaAjena,
  Destino,
  EtapaHumedad,
  IntegranteDelTrabajo,
  Lote,
  RegistroBitacora,
  ValoresDescargaAjena,
} from '../tipos'

// Filas de la base: no salen de model/.
type Tablas = Database['public']['Tables']
export type FilaCampo = Tablas['campos']['Row']
export type FilaLote = Tablas['lotes']['Row']
export type FilaDestino = Tablas['destinos']['Row']
export type FilaDescarga = Tablas['descargas']['Row']
export type FilaBitacora = Tablas['bitacora_cambios']['Row']
export type FilaDescargaAjena = Tablas['descargas_ajenas']['Row']
export type FilaIntegrante = Pick<Tablas['integrantes']['Row'], 'usuario_id' | 'rol'>

// Columnas JSON: cada etapa de `destinos.historial_humedad` y los cambios de
// `bitacora_cambios.cambios`.
type FilaEtapaHumedad = {
  inicial?: number | null
  inicial_en?: string | null
  cierre?: number | null
  cierre_en?: string | null
  cerrado_en?: string | null
}
type CambiosBitacora = Record<string, { antes: unknown; despues: unknown }>

const aFecha = (valor: string) => new Date(valor)
const aFechaOpcional = (valor: string | null | undefined) =>
  valor === null || valor === undefined ? null : new Date(valor)
const aTexto = (fecha: Date | null) => (fecha === null ? null : fecha.toISOString())

export function aCampo(fila: FilaCampo): Campo {
  return {
    id: fila.id,
    trabajoId: fila.trabajo_id,
    campaniaId: fila.campania_id,
    nombre: fila.nombre,
    creadoEn: aFecha(fila.creado_en),
  }
}

export function aLote(fila: FilaLote): Lote {
  return {
    id: fila.id,
    campoId: fila.campo_id,
    nombre: fila.nombre,
    cereal: fila.cereal,
    hectareas: fila.hectareas,
    creadoEn: aFecha(fila.creado_en),
    eliminadoEn: aFechaOpcional(fila.eliminado_en),
  }
}

function aEtapaHumedad(fila: FilaEtapaHumedad): EtapaHumedad {
  return {
    inicial: fila.inicial ?? null,
    inicialEn: aFechaOpcional(fila.inicial_en),
    cierre: fila.cierre ?? null,
    cierreEn: aFechaOpcional(fila.cierre_en),
    cerradoEn: aFechaOpcional(fila.cerrado_en),
  }
}

export function aDestino(fila: FilaDestino): Destino {
  return {
    id: fila.id,
    trabajoId: fila.trabajo_id,
    fijado: fila.fijado,
    cerradoDesdeTrabajoId: fila.cerrado_desde_trabajo_id,
    historialHumedad: ((fila.historial_humedad ?? []) as FilaEtapaHumedad[]).map(aEtapaHumedad),
    tipo: fila.tipo,
    nombre: fila.nombre,
    estado: fila.estado,
    creadoPor: fila.creado_por,
    creadoEn: aFecha(fila.creado_en),
    cerradoEn: aFechaOpcional(fila.cerrado_en),
    loteId: fila.lote_id,
    capacidadKilos: fila.capacidad_kilos,
    humedadInicial: fila.humedad_inicial,
    humedadInicialEn: aFechaOpcional(fila.humedad_inicial_en),
    humedadCierre: fila.humedad_cierre,
    humedadCierreEn: aFechaOpcional(fila.humedad_cierre_en),
    eliminadoEn: aFechaOpcional(fila.eliminado_en),
  }
}

export function aDescarga(fila: FilaDescarga): Descarga {
  return {
    id: fila.id,
    destinoId: fila.destino_id,
    loteId: fila.lote_id,
    fecha: aFecha(fila.fecha),
    kilos: fila.kilos,
    creadoPor: fila.creado_por,
    creadoEn: aFecha(fila.creado_en),
    eliminadoEn: aFechaOpcional(fila.eliminado_en),
  }
}

export function aDescargaAjena(fila: FilaDescargaAjena): DescargaAjena {
  return {
    id: fila.id,
    trabajoId: fila.trabajo_id,
    loteId: fila.lote_id,
    destinoId: fila.destino_id,
    sumaAlDestino: fila.suma_al_destino,
    duenio: fila.duenio,
    kilos: fila.kilos,
    fecha: aFecha(fila.fecha),
    creadoPor: fila.creado_por,
    creadoEn: aFecha(fila.creado_en),
    eliminadoEn: aFechaOpcional(fila.eliminado_en),
  }
}

export function deValoresDescargaAjena(valores: ValoresDescargaAjena) {
  return {
    lote_id: valores.loteId,
    destino_id: valores.destinoId,
    suma_al_destino: valores.sumaAlDestino,
    duenio: valores.duenio,
    kilos: valores.kilos,
    fecha: valores.fecha.toISOString(),
  }
}

export function aIntegrante(fila: FilaIntegrante, nombreCompleto: string): IntegranteDelTrabajo {
  return { usuarioId: fila.usuario_id, rol: fila.rol, nombreCompleto }
}

// Nombres de las columnas tal como las guardan los disparadores de la bitácora:
// los registros anteriores a la Etapa 8 tienen los nombres en inglés y los
// nuevos, en español.
const columnaACampo: Record<string, string> = {
  trabajo_id: 'trabajoId',
  campania_id: 'campaniaId',
  campo_id: 'campoId',
  destino_id: 'destinoId',
  lote_id: 'loteId',
  nombre: 'nombre',
  cereal: 'cereal',
  hectareas: 'hectareas',
  tipo: 'tipo',
  estado: 'estado',
  fijado: 'fijado',
  cerrado_desde_trabajo_id: 'cerradoDesdeTrabajoId',
  capacidad_kilos: 'capacidadKilos',
  humedad_inicial: 'humedadInicial',
  humedad_inicial_en: 'humedadInicialEn',
  humedad_cierre: 'humedadCierre',
  humedad_cierre_en: 'humedadCierreEn',
  historial_humedad: 'historialHumedad',
  creado_por: 'creadoPor',
  creado_en: 'creadoEn',
  cerrado_en: 'cerradoEn',
  eliminado_en: 'eliminadoEn',
  archivado_en: 'archivadoEn',
  codigo_invitacion: 'codigoInvitacion',
  fecha: 'fecha',
  kilos: 'kilos',
  // Registros anteriores a la Etapa 8.
  group_id: 'trabajoId',
  season_id: 'campaniaId',
  field_id: 'campoId',
  destination_id: 'destinoId',
  lot_id: 'loteId',
  name: 'nombre',
  hectares: 'hectareas',
  destination_type: 'tipo',
  status: 'estado',
  pinned: 'fijado',
  closed_from_group_id: 'cerradoDesdeTrabajoId',
  capacity_kg: 'capacidadKilos',
  opening_humidity: 'humedadInicial',
  opening_humidity_at: 'humedadInicialEn',
  closing_humidity: 'humedadCierre',
  closing_humidity_at: 'humedadCierreEn',
  humidity_history: 'historialHumedad',
  created_by: 'creadoPor',
  created_at: 'creadoEn',
  closed_at: 'cerradoEn',
  deleted_at: 'eliminadoEn',
  archived_at: 'archivadoEn',
  invite_code: 'codigoInvitacion',
  date: 'fecha',
  kg: 'kilos',
}

export function aRegistroBitacora(fila: FilaBitacora): RegistroBitacora {
  return {
    id: fila.id,
    trabajoId: fila.trabajo_id,
    destinoId: fila.destino_id,
    tipoEntidad: fila.tipo_entidad as RegistroBitacora['tipoEntidad'],
    entidadId: fila.entidad_id,
    accion: fila.accion as RegistroBitacora['accion'],
    actorId: fila.actor_id,
    ocurrioEn: aFecha(fila.ocurrio_en),
    cambios: Object.fromEntries(
      Object.entries(fila.cambios as CambiosBitacora).map(([columna, valores]) => [
        columnaACampo[columna] ?? columna,
        valores,
      ]),
    ),
    diferenciaKilos: fila.diferencia_kilos,
  }
}

// Del dominio a lo que se envía a la base (se respeta el orden de los campos).
const campoDestinoAColumna = {
  loteId: 'lote_id',
  tipo: 'tipo',
  nombre: 'nombre',
  capacidadKilos: 'capacidad_kilos',
  humedadInicial: 'humedad_inicial',
  humedadInicialEn: 'humedad_inicial_en',
  humedadCierre: 'humedad_cierre',
  humedadCierreEn: 'humedad_cierre_en',
  cerradoEn: 'cerrado_en',
} as const

export function deCambiosDestino(cambios: CambiosDestino): Partial<FilaDestino> {
  const fila: Record<string, unknown> = {}
  for (const [campo, valor] of Object.entries(cambios)) {
    const columna = campoDestinoAColumna[campo as keyof typeof campoDestinoAColumna]
    fila[columna] = valor instanceof Date ? aTexto(valor) : valor
  }
  return fila as Partial<FilaDestino>
}

export function deCambiosLote(cambios: CambiosLote): { cereal?: string; hectareas?: number | null } {
  const fila: { cereal?: string; hectareas?: number | null } = {}
  if ('cereal' in cambios) fila.cereal = cambios.cereal
  if ('hectareas' in cambios) fila.hectareas = cambios.hectareas
  return fila
}
