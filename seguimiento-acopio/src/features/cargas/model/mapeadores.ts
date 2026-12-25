import type { Database } from '@/shared/lib/database.types'
import { aRol } from '@/shared/lib/mapeoRoles'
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
export type FilaCampo = Tablas['fields']['Row']
export type FilaLote = Tablas['lots']['Row']
export type FilaDestino = Tablas['destinations']['Row']
export type FilaDescarga = Tablas['loads']['Row']
export type FilaBitacora = Tablas['change_audit']['Row']
export type FilaDescargaAjena = Tablas['external_loads']['Row']
export type FilaIntegrante = Pick<Tablas['members']['Row'], 'user_id' | 'role'>

const aFecha = (valor: string) => new Date(valor)
const aFechaOpcional = (valor: string | null | undefined) =>
  valor === null || valor === undefined ? null : new Date(valor)
const aTexto = (fecha: Date | null) => (fecha === null ? null : fecha.toISOString())

export function aCampo(fila: FilaCampo): Campo {
  return {
    id: fila.id,
    trabajoId: fila.group_id,
    campaniaId: fila.season_id,
    nombre: fila.name,
    creadoEn: aFecha(fila.created_at),
  }
}

export function aLote(fila: FilaLote): Lote {
  return {
    id: fila.id,
    campoId: fila.field_id,
    nombre: fila.name,
    cereal: fila.cereal,
    hectareas: fila.hectares,
    creadoEn: aFecha(fila.created_at),
    eliminadoEn: aFechaOpcional(fila.deleted_at),
  }
}

function aEtapaHumedad(fila: Database['public']['Tables']['destinations']['Row']['humidity_history'][number]): EtapaHumedad {
  return {
    inicial: fila.opening ?? null,
    inicialEn: aFechaOpcional(fila.opening_at),
    cierre: fila.closing ?? null,
    cierreEn: aFechaOpcional(fila.closing_at),
    cerradoEn: aFechaOpcional(fila.closed_at),
  }
}

export function aDestino(fila: FilaDestino): Destino {
  return {
    id: fila.id,
    trabajoId: fila.group_id,
    fijado: fila.pinned,
    cerradoDesdeTrabajoId: fila.closed_from_group_id,
    historialHumedad: (fila.humidity_history ?? []).map(aEtapaHumedad),
    tipo: fila.destination_type,
    nombre: fila.name,
    estado: fila.status,
    creadoPor: fila.created_by,
    creadoEn: aFecha(fila.created_at),
    cerradoEn: aFechaOpcional(fila.closed_at),
    loteId: fila.lot_id,
    capacidadKilos: fila.capacity_kg,
    humedadInicial: fila.opening_humidity,
    humedadInicialEn: aFechaOpcional(fila.opening_humidity_at),
    humedadCierre: fila.closing_humidity,
    humedadCierreEn: aFechaOpcional(fila.closing_humidity_at),
    eliminadoEn: aFechaOpcional(fila.deleted_at),
  }
}

export function aDescarga(fila: FilaDescarga): Descarga {
  return {
    id: fila.id,
    destinoId: fila.destination_id,
    loteId: fila.lot_id,
    fecha: aFecha(fila.date),
    kilos: fila.kg,
    creadoPor: fila.created_by,
    creadoEn: aFecha(fila.created_at),
    eliminadoEn: aFechaOpcional(fila.deleted_at),
  }
}

export function aDescargaAjena(fila: FilaDescargaAjena): DescargaAjena {
  return {
    id: fila.id,
    trabajoId: fila.group_id,
    loteId: fila.lot_id,
    destinoId: fila.destination_id,
    sumaAlDestino: fila.counts_in_destination,
    duenio: fila.owner_name,
    kilos: fila.kg,
    fecha: aFecha(fila.date),
    creadoPor: fila.created_by,
    creadoEn: aFecha(fila.created_at),
    eliminadoEn: aFechaOpcional(fila.deleted_at),
  }
}

// El orden de los campos es el mismo que envía el hotfix de main.
export function deValoresDescargaAjena(valores: ValoresDescargaAjena) {
  return {
    lot_id: valores.loteId,
    destination_id: valores.destinoId,
    counts_in_destination: valores.sumaAlDestino,
    owner_name: valores.duenio,
    kg: valores.kilos,
    date: valores.fecha.toISOString(),
  }
}

export function aIntegrante(fila: FilaIntegrante, nombreCompleto: string): IntegranteDelTrabajo {
  return { usuarioId: fila.user_id, rol: aRol(fila.role), nombreCompleto }
}

// Nombres de las columnas tal como las guardan los disparadores de la bitácora.
const columnaACampo: Record<string, string> = {
  group_id: 'trabajoId',
  season_id: 'campaniaId',
  field_id: 'campoId',
  destination_id: 'destinoId',
  lot_id: 'loteId',
  name: 'nombre',
  cereal: 'cereal',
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
    trabajoId: fila.group_id,
    destinoId: fila.destination_id,
    tipoEntidad: fila.entity_type,
    entidadId: fila.entity_id,
    accion: fila.action,
    actorId: fila.actor_id,
    ocurrioEn: aFecha(fila.occurred_at),
    cambios: Object.fromEntries(
      Object.entries(fila.changes).map(([columna, valores]) => [columnaACampo[columna] ?? columna, valores]),
    ),
    diferenciaKilos: fila.kg_delta,
  }
}

// Del dominio a lo que se envía a la base (se respeta el orden de los campos).
const campoDestinoAColumna = {
  loteId: 'lot_id',
  tipo: 'destination_type',
  nombre: 'name',
  capacidadKilos: 'capacity_kg',
  humedadInicial: 'opening_humidity',
  humedadInicialEn: 'opening_humidity_at',
  humedadCierre: 'closing_humidity',
  humedadCierreEn: 'closing_humidity_at',
  cerradoEn: 'closed_at',
} as const

export function deCambiosDestino(cambios: CambiosDestino): Partial<FilaDestino> {
  const fila: Record<string, unknown> = {}
  for (const [campo, valor] of Object.entries(cambios)) {
    const columna = campoDestinoAColumna[campo as keyof typeof campoDestinoAColumna]
    fila[columna] = valor instanceof Date ? aTexto(valor) : valor
  }
  return fila as Partial<FilaDestino>
}

export function deCambiosLote(cambios: CambiosLote): { cereal?: string; hectares?: number | null } {
  const fila: { cereal?: string; hectares?: number | null } = {}
  if ('cereal' in cambios) fila.cereal = cambios.cereal
  if ('hectareas' in cambios) fila.hectares = cambios.hectareas
  return fila
}
