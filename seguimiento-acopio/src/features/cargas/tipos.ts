import type { EstadoDestino, RolIntegrante, TipoDestino } from '@/shared/types/dominio'

export type { EstadoDestino, TipoDestino }

export type Campo = {
  id: string
  trabajoId: string
  campaniaId: string
  nombre: string
  creadoEn: Date
}

export type Lote = {
  id: string
  campoId: string
  nombre: string
  cereal: string | null
  hectareas: number | null
  creadoEn: Date
  eliminadoEn: Date | null
}

/** Etapa anterior de un destino que se reactivó (sus humedades se conservan). */
export type EtapaHumedad = {
  inicial: number | null
  inicialEn: Date | null
  cierre: number | null
  cierreEn: Date | null
  cerradoEn: Date | null
}

export type Destino = {
  id: string
  trabajoId: string
  fijado: boolean
  cerradoDesdeTrabajoId: string | null
  historialHumedad: EtapaHumedad[]
  tipo: TipoDestino
  nombre: string
  estado: EstadoDestino
  creadoPor: string | null
  creadoEn: Date
  cerradoEn: Date | null
  loteId: string
  capacidadKilos: number | null
  humedadInicial: number | null
  humedadInicialEn: Date | null
  humedadCierre: number | null
  humedadCierreEn: Date | null
  eliminadoEn: Date | null
}

export type Descarga = {
  id: string
  destinoId: string
  loteId: string
  fecha: Date
  kilos: number
  creadoPor: string | null
  creadoEn: Date
  eliminadoEn: Date | null
}

export type IntegranteDelTrabajo = {
  usuarioId: string
  rol: RolIntegrante
  nombreCompleto: string
}

/** Una edición o eliminación guardada en la bitácora del trabajo. */
export type RegistroBitacora = {
  id: string
  trabajoId: string
  destinoId: string | null
  tipoEntidad: 'trabajo' | 'campo' | 'lote' | 'destino' | 'carga'
  entidadId: string
  accion: 'editar' | 'eliminar'
  actorId: string | null
  ocurrioEn: Date
  /** Campos modificados, con los nombres del dominio (por ejemplo `kilos`). */
  cambios: Record<string, { antes: unknown; despues: unknown }>
  diferenciaKilos: number | null
}

/** Cambios que se pueden guardar en un destino. */
export type CambiosDestino = Partial<
  Pick<
    Destino,
    | 'loteId'
    | 'tipo'
    | 'nombre'
    | 'capacidadKilos'
    | 'humedadInicial'
    | 'humedadInicialEn'
    | 'humedadCierre'
    | 'humedadCierreEn'
    | 'cerradoEn'
  >
>
export type CambiosLote = { cereal?: string; hectareas?: number | null }
export type Pestana = 'activos' | 'nuevo' | 'historial' | 'lotes' | 'info'

const pestanas: readonly string[] = ['activos', 'nuevo', 'historial', 'lotes', 'info'] satisfies Pestana[]

/** Pestañas que ve cada rol en el tablero, en orden. */
export function pestanasDelTablero(esCarrero: boolean): { id: Pestana; etiqueta: string }[] {
  return esCarrero
    ? [
        { id: 'activos', etiqueta: 'Activos' },
        { id: 'nuevo', etiqueta: 'Nuevo' },
        { id: 'historial', etiqueta: 'Historial' },
      ]
    : [
        { id: 'activos', etiqueta: 'Activos' },
        { id: 'historial', etiqueta: 'Destinos' },
        { id: 'lotes', etiqueta: 'Lotes' },
        { id: 'info', etiqueta: 'Info' },
      ]
}

/** Si un texto (por ejemplo, un tramo de la URL) es el nombre de una pestaña del tablero. */
export function esPestana(valor: unknown): valor is Pestana {
  return typeof valor === 'string' && pestanas.includes(valor)
}

/** Todo lo que se muestra de un trabajo, ya convertido a tipos del dominio. */
/** Kilos que cosechó gente que todavía no usa la app; los carga el observador. */
export type DescargaAjena = {
  id: string
  trabajoId: string
  loteId: string
  destinoId: string | null
  /** Si los kilos suman también al total del destino (si no, solo al lote). */
  sumaAlDestino: boolean
  /** De quién es la descarga (texto libre). */
  duenio: string | null
  kilos: number
  fecha: Date
  creadoPor: string | null
  creadoEn: Date
  eliminadoEn: Date | null
}

/** Lo que se guarda de una descarga ajena. */
export type ValoresDescargaAjena = {
  loteId: string
  destinoId: string | null
  sumaAlDestino: boolean
  duenio: string | null
  kilos: number
  fecha: Date
}

/** Lo que se completa en el formulario de una descarga ajena. */
export type DatosDescargaAjena = {
  loteId: string
  kilos: string
  /** Fecha y hora local (valor de un campo datetime-local); vacío = ahora. */
  fecha: string
  destinoId: string
  sumaAlDestino: boolean
  duenio: string
}

export type ActividadDelTrabajo = {
  destinos: Destino[]
  descargas: Descarga[]
  campos: Campo[]
  lotes: Lote[]
  /** Lotes y campos de otros trabajos que aparecen en descargas de estos destinos. */
  lotesAjenos: Lote[]
  camposAjenos: Campo[]
  campaniaId: string | null
  integrantes: IntegranteDelTrabajo[]
  bitacora: RegistroBitacora[]
  nombresPerfiles: Record<string, string>
  descargasAjenas: DescargaAjena[]
}

export const opcionesCereal = [
  'Soja',
  'Maíz',
  'Trigo',
  'Girasol',
  'Sorgo',
  'Cebada',
  'Otro',
]

export const etiquetasDestino: Record<TipoDestino, string> = {
  camion: 'Camión',
  silo: 'Silo',
  silobolsa: 'Silobolsa',
}
