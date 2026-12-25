import type { EstadoDestino, TipoDestino } from '@/shared/types/dominio'

/**
 * Una fila de `vista_pesadas`: una pesada propia o una descarga ajena.
 * Los nombres pueden faltar cuando la cuenta ve la pesada pero no el trabajo,
 * la campaña o el perfil (por ejemplo, un lote de otro trabajo cargado en un
 * destino propio).
 */
export type PesadaReporte = {
  id: string
  esAjena: boolean
  duenio: string | null
  sumaAlDestino: boolean
  /** Trabajo del lote de donde salió el grano. */
  trabajoId: string | null
  trabajo: string | null
  campaniaId: string | null
  campania: string | null
  campaniaAnio: number | null
  campoId: string | null
  campo: string | null
  loteId: string | null
  lote: string | null
  cereal: string | null
  destinoId: string | null
  destino: string | null
  tipoDestino: TipoDestino | null
  patente: string | null
  estadoDestino: EstadoDestino | null
  destinoTrabajoId: string | null
  destinoTrabajo: string | null
  kilos: number
  fecha: Date
  cargadaPorId: string | null
  cargadaPor: string | null
}

/** Una fila de `vista_destinos`, con sus totales. */
export type DestinoReporte = {
  id: string
  destino: string
  tipoDestino: TipoDestino
  estado: EstadoDestino
  patente: string | null
  trabajoId: string
  trabajo: string | null
  cereal: string | null
  /** Pesadas propias más descargas ajenas que suman al destino. */
  kilos: number
  kilosAjenos: number
  cantidadPesadas: number
  cantidadDescargasAjenas: number
  limiteKilos: number | null
  humedadInicial: number | null
  humedadCierre: number | null
  humedadPromedio: number | null
  abiertoEn: Date
  cerradoEn: Date | null
}

export type PestanaReportes = 'pesadas' | 'destinos'

export const pestanasReportes: ReadonlyArray<{ id: PestanaReportes; etiqueta: string }> = [
  { id: 'pesadas', etiqueta: 'Pesadas' },
  { id: 'destinos', etiqueta: 'Destinos' },
]

export const etiquetasTipoDestino: Record<TipoDestino, string> = {
  camion: 'Camión',
  silo: 'Silo',
  silobolsa: 'Silobolsa',
}

export const etiquetasEstadoDestino: Record<EstadoDestino, string> = {
  activo: 'Activo',
  cerrado: 'Cerrado',
}

export type FiltrosPesadas = {
  trabajoId: string
  campaniaId: string
  campoId: string
  loteId: string
  destinoId: string
  /** Fechas `aaaa-mm-dd` en hora de Argentina; vacías = sin límite. */
  desde: string
  hasta: string
}

export const FILTROS_PESADAS_VACIOS: FiltrosPesadas = {
  trabajoId: '',
  campaniaId: '',
  campoId: '',
  loteId: '',
  destinoId: '',
  desde: '',
  hasta: '',
}

export type FiltrosDestinos = {
  trabajoId: string
  tipoDestino: TipoDestino | ''
  estado: EstadoDestino | ''
}

export const FILTROS_DESTINOS_VACIOS: FiltrosDestinos = {
  trabajoId: '',
  tipoDestino: '',
  estado: '',
}

export type Orden<Columna extends string> = { columna: Columna; ascendente: boolean }
