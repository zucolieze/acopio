import {
  armarCsvExcel,
  diaEnArgentina,
  textoParaNombreDeArchivo,
  type ValorCsv,
} from '@/shared/utils/csvExcel'
import {
  etiquetasEstadoDestino,
  etiquetasTipoDestino,
  type DestinoReporte,
  type PesadaReporte,
} from '../tipos'

type Columna<Fila> = { encabezado: string; valor: (fila: Fila) => ValorCsv }

const columnasPesadas: Columna<PesadaReporte>[] = [
  { encabezado: 'Fecha y hora', valor: (pesada) => pesada.fecha },
  { encabezado: 'Trabajo', valor: (pesada) => pesada.trabajo },
  { encabezado: 'Campaña', valor: (pesada) => pesada.campania },
  { encabezado: 'Año de campaña', valor: (pesada) => pesada.campaniaAnio },
  { encabezado: 'Campo', valor: (pesada) => pesada.campo },
  { encabezado: 'Lote', valor: (pesada) => pesada.lote },
  { encabezado: 'Cereal', valor: (pesada) => pesada.cereal },
  { encabezado: 'Destino', valor: (pesada) => pesada.destino },
  {
    encabezado: 'Tipo de destino',
    valor: (pesada) => pesada.tipoDestino && etiquetasTipoDestino[pesada.tipoDestino],
  },
  { encabezado: 'Patente', valor: (pesada) => pesada.patente },
  {
    encabezado: 'Estado del destino',
    valor: (pesada) => pesada.estadoDestino && etiquetasEstadoDestino[pesada.estadoDestino],
  },
  { encabezado: 'Trabajo del destino', valor: (pesada) => pesada.destinoTrabajo },
  { encabezado: 'Kilos', valor: (pesada) => pesada.kilos },
  { encabezado: 'Origen', valor: (pesada) => (pesada.esAjena ? 'Descarga ajena' : 'Propia') },
  { encabezado: 'Dueño', valor: (pesada) => pesada.duenio },
  { encabezado: 'Suma al destino', valor: (pesada) => pesada.destinoId !== null && pesada.sumaAlDestino },
  { encabezado: 'Cargada por', valor: (pesada) => pesada.cargadaPor },
]

const columnasDestinos: Columna<DestinoReporte>[] = [
  { encabezado: 'Destino', valor: (destino) => destino.destino },
  { encabezado: 'Tipo', valor: (destino) => etiquetasTipoDestino[destino.tipoDestino] },
  { encabezado: 'Patente', valor: (destino) => destino.patente },
  { encabezado: 'Estado', valor: (destino) => etiquetasEstadoDestino[destino.estado] },
  { encabezado: 'Trabajo', valor: (destino) => destino.trabajo },
  { encabezado: 'Cereal', valor: (destino) => destino.cereal },
  { encabezado: 'Kilos', valor: (destino) => destino.kilos },
  { encabezado: 'Kilos de descargas ajenas', valor: (destino) => destino.kilosAjenos },
  { encabezado: 'Pesadas', valor: (destino) => destino.cantidadPesadas },
  { encabezado: 'Descargas ajenas', valor: (destino) => destino.cantidadDescargasAjenas },
  { encabezado: 'Límite (kg)', valor: (destino) => destino.limiteKilos },
  { encabezado: 'Humedad inicial (%)', valor: (destino) => destino.humedadInicial },
  { encabezado: 'Humedad de cierre (%)', valor: (destino) => destino.humedadCierre },
  { encabezado: 'Humedad promedio (%)', valor: (destino) => destino.humedadPromedio },
  { encabezado: 'Abierto', valor: (destino) => destino.abiertoEn },
  { encabezado: 'Cerrado', valor: (destino) => destino.cerradoEn },
]

function armar<Fila>(columnas: Columna<Fila>[], filas: Fila[]) {
  return armarCsvExcel(
    columnas.map((columna) => columna.encabezado),
    filas.map((fila) => columnas.map((columna) => columna.valor(fila))),
  )
}

export const csvPesadas = (pesadas: PesadaReporte[]) => armar(columnasPesadas, pesadas)
export const csvDestinos = (destinos: DestinoReporte[]) => armar(columnasDestinos, destinos)

/** Por ejemplo `acopio-pesadas-el-molino-2026-12-25.csv`. */
export function nombreArchivo(tipo: 'pesadas' | 'destinos', trabajo: string | null, hoy = new Date()) {
  const parteTrabajo = trabajo ? textoParaNombreDeArchivo(trabajo) : 'todos-los-trabajos'
  return `acopio-${tipo}-${parteTrabajo}-${diaEnArgentina(hoy)}.csv`
}
