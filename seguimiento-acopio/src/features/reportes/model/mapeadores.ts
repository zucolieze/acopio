import type { Database } from '@/shared/lib/database.types'
import type { DestinoReporte, PesadaReporte } from '../tipos'

type Vistas = Database['public']['Views']
export type FilaVistaPesadas = Vistas['vista_pesadas']['Row']
export type FilaVistaDestinos = Vistas['vista_destinos']['Row']

// Postgres no puede asegurar que las columnas de una vista con `union` no sean
// nulas, así que los tipos generados las marcan como opcionales. Las que la
// vista siempre completa se leen con un valor de respaldo.
const aNumero = (valor: number | null) => (valor === null ? 0 : Number(valor))
const aNumeroOpcional = (valor: number | null) => (valor === null ? null : Number(valor))
const aFechaOpcional = (valor: string | null) => (valor === null ? null : new Date(valor))

export function aPesadaReporte(fila: FilaVistaPesadas): PesadaReporte {
  return {
    id: fila.id ?? '',
    esAjena: fila.es_ajena ?? false,
    duenio: fila.duenio,
    sumaAlDestino: fila.suma_al_destino ?? false,
    trabajoId: fila.trabajo_id,
    trabajo: fila.trabajo,
    campaniaId: fila.campania_id,
    campania: fila.campania,
    campaniaAnio: fila.campania_anio,
    campoId: fila.campo_id,
    campo: fila.campo,
    loteId: fila.lote_id,
    lote: fila.lote,
    cereal: fila.cereal,
    destinoId: fila.destino_id,
    destino: fila.destino,
    tipoDestino: fila.tipo_destino,
    patente: fila.patente,
    estadoDestino: fila.estado_destino,
    destinoTrabajoId: fila.destino_trabajo_id,
    destinoTrabajo: fila.destino_trabajo,
    kilos: aNumero(fila.kilos),
    fecha: new Date(fila.fecha ?? 0),
    cargadaPorId: fila.cargada_por_id,
    cargadaPor: fila.cargada_por,
  }
}

export function aDestinoReporte(fila: FilaVistaDestinos): DestinoReporte {
  return {
    id: fila.id,
    destino: fila.destino,
    tipoDestino: fila.tipo_destino,
    estado: fila.estado,
    patente: fila.patente,
    trabajoId: fila.trabajo_id,
    trabajo: fila.trabajo,
    cereal: fila.cereal,
    kilos: aNumero(fila.kilos),
    kilosAjenos: aNumero(fila.kilos_ajenos),
    cantidadPesadas: fila.cantidad_pesadas,
    cantidadDescargasAjenas: fila.cantidad_descargas_ajenas,
    limiteKilos: aNumeroOpcional(fila.limite_kilos),
    humedadInicial: aNumeroOpcional(fila.humedad_inicial_porcentaje),
    humedadCierre: aNumeroOpcional(fila.humedad_cierre_porcentaje),
    humedadPromedio: aNumeroOpcional(fila.humedad_promedio_porcentaje),
    abiertoEn: new Date(fila.abierto_en),
    cerradoEn: aFechaOpcional(fila.cerrado_en),
  }
}
