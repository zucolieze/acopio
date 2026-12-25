import { diaEnArgentina } from '@/shared/utils/csvExcel'
import {
  etiquetasEstadoDestino,
  etiquetasTipoDestino,
  type DestinoReporte,
  type FiltrosDestinos,
  type FiltrosPesadas,
  type Orden,
  type PesadaReporte,
} from '../tipos'

export type Opcion = { id: string; etiqueta: string }

function opcionesUnicas(opciones: Array<Opcion | null>) {
  const porId = new Map<string, Opcion>()
  for (const opcion of opciones) if (opcion && !porId.has(opcion.id)) porId.set(opcion.id, opcion)
  return [...porId.values()].sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, 'es'))
}

const opcion = (id: string | null, etiqueta: string | null): Opcion | null =>
  id && etiqueta ? { id, etiqueta } : null

// ---------------------------------------------------------------------------
// Pesadas
// ---------------------------------------------------------------------------

/**
 * Una pesada es del trabajo de su lote y también aparece en el trabajo de su
 * destino, si es otro (como en el historial del destino).
 */
const esDelTrabajo = (pesada: PesadaReporte, trabajoId: string) =>
  pesada.trabajoId === trabajoId || pesada.destinoTrabajoId === trabajoId

type ClaveFiltro = keyof FiltrosPesadas

const cumple: Record<ClaveFiltro, (pesada: PesadaReporte, valor: string) => boolean> = {
  trabajoId: esDelTrabajo,
  campaniaId: (pesada, valor) => pesada.campaniaId === valor,
  campoId: (pesada, valor) => pesada.campoId === valor,
  loteId: (pesada, valor) => pesada.loteId === valor,
  destinoId: (pesada, valor) => pesada.destinoId === valor,
  desde: (pesada, valor) => diaEnArgentina(pesada.fecha) >= valor,
  hasta: (pesada, valor) => diaEnArgentina(pesada.fecha) <= valor,
}

function filtrarPor(pesadas: PesadaReporte[], filtros: FiltrosPesadas, claves: ClaveFiltro[]) {
  const activos = claves.filter((clave) => filtros[clave] !== '')
  return activos.length === 0
    ? pesadas
    : pesadas.filter((pesada) => activos.every((clave) => cumple[clave](pesada, filtros[clave])))
}

export function filtrarPesadas(pesadas: PesadaReporte[], filtros: FiltrosPesadas) {
  return filtrarPor(pesadas, filtros, Object.keys(cumple) as ClaveFiltro[])
}

/**
 * Opciones de cada filtro. Van en cascada: cada lista muestra solo lo que queda
 * con los filtros anteriores (trabajo → campaña → campo → lote → destino).
 */
export function opcionesPesadas(pesadas: PesadaReporte[], filtros: FiltrosPesadas) {
  const delTrabajo = filtrarPor(pesadas, filtros, ['trabajoId'])
  const deLaCampania = filtrarPor(delTrabajo, filtros, ['campaniaId'])
  const delCampo = filtrarPor(deLaCampania, filtros, ['campoId'])
  const delLote = filtrarPor(delCampo, filtros, ['loteId'])
  return {
    trabajos: opcionesUnicas(
      pesadas.flatMap((pesada) => [
        opcion(pesada.trabajoId, pesada.trabajo),
        opcion(pesada.destinoTrabajoId, pesada.destinoTrabajo),
      ]),
    ),
    // Sin trabajo elegido se suma su nombre: todas arrancan como "Campaña inicial".
    campanias: opcionesUnicas(
      delTrabajo.map((pesada) =>
        opcion(
          pesada.campaniaId,
          pesada.campania &&
            [
              pesada.campaniaAnio ? `${pesada.campania} (${pesada.campaniaAnio})` : pesada.campania,
              !filtros.trabajoId && pesada.trabajo,
            ]
              .filter(Boolean)
              .join(' · '),
        ),
      ),
    ),
    campos: opcionesUnicas(deLaCampania.map((pesada) => opcion(pesada.campoId, pesada.campo))),
    lotes: opcionesUnicas(
      delCampo.map((pesada) =>
        opcion(
          pesada.loteId,
          pesada.lote && (filtros.campoId || !pesada.campo ? pesada.lote : `${pesada.lote} · ${pesada.campo}`),
        ),
      ),
    ),
    destinos: opcionesUnicas(
      delLote.map((pesada) =>
        opcion(
          pesada.destinoId,
          pesada.destino &&
            [
              pesada.destino,
              pesada.tipoDestino && etiquetasTipoDestino[pesada.tipoDestino],
              !filtros.trabajoId && pesada.destinoTrabajo,
            ]
              .filter(Boolean)
              .join(' · '),
        ),
      ),
    ),
  }
}

export type ColumnaPesadas =
  | 'fecha'
  | 'trabajo'
  | 'campania'
  | 'campo'
  | 'lote'
  | 'cereal'
  | 'destino'
  | 'tipoDestino'
  | 'estadoDestino'
  | 'origen'
  | 'kilos'
  | 'cargadaPor'

type Comparable = string | number | null

const valorPesada: Record<ColumnaPesadas, (pesada: PesadaReporte) => Comparable> = {
  fecha: (pesada) => pesada.fecha.getTime(),
  trabajo: (pesada) => pesada.trabajo,
  campania: (pesada) => pesada.campania,
  campo: (pesada) => pesada.campo,
  lote: (pesada) => pesada.lote,
  cereal: (pesada) => pesada.cereal,
  destino: (pesada) => pesada.destino,
  tipoDestino: (pesada) => pesada.tipoDestino && etiquetasTipoDestino[pesada.tipoDestino],
  estadoDestino: (pesada) => pesada.estadoDestino && etiquetasEstadoDestino[pesada.estadoDestino],
  origen: (pesada) => (pesada.esAjena ? 'Ajena' : 'Propia'),
  kilos: (pesada) => pesada.kilos,
  cargadaPor: (pesada) => (pesada.esAjena ? pesada.duenio : pesada.cargadaPor),
}

// Los vacíos van siempre al final, en los dos sentidos.
function comparar(a: Comparable, b: Comparable, ascendente: boolean) {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  const resultado =
    typeof a === 'number' && typeof b === 'number'
      ? a - b
      : String(a).localeCompare(String(b), 'es', { numeric: true, sensitivity: 'base' })
  return ascendente ? resultado : -resultado
}

function ordenar<Fila, Columna extends string>(
  filas: Fila[],
  orden: Orden<Columna>,
  valor: Record<Columna, (fila: Fila) => Comparable>,
  desempate: (fila: Fila) => number,
) {
  const leer = valor[orden.columna]
  return [...filas].sort(
    (a, b) => comparar(leer(a), leer(b), orden.ascendente) || desempate(b) - desempate(a),
  )
}

export function ordenarPesadas(pesadas: PesadaReporte[], orden: Orden<ColumnaPesadas>) {
  return ordenar(pesadas, orden, valorPesada, (pesada) => pesada.fecha.getTime())
}

export function totalesPesadas(pesadas: PesadaReporte[]) {
  let kilos = 0
  let kilosAjenos = 0
  let ajenas = 0
  for (const pesada of pesadas) {
    kilos += pesada.kilos
    if (pesada.esAjena) {
      kilosAjenos += pesada.kilos
      ajenas += 1
    }
  }
  return { cantidad: pesadas.length, kilos, kilosAjenos, ajenas }
}

// ---------------------------------------------------------------------------
// Destinos
// ---------------------------------------------------------------------------

export function filtrarDestinos(destinos: DestinoReporte[], filtros: FiltrosDestinos) {
  return destinos.filter(
    (destino) =>
      (!filtros.trabajoId || destino.trabajoId === filtros.trabajoId) &&
      (!filtros.tipoDestino || destino.tipoDestino === filtros.tipoDestino) &&
      (!filtros.estado || destino.estado === filtros.estado),
  )
}

export function opcionesTrabajosDestinos(destinos: DestinoReporte[]) {
  return opcionesUnicas(destinos.map((destino) => opcion(destino.trabajoId, destino.trabajo)))
}

export type ColumnaDestinos =
  | 'destino'
  | 'tipoDestino'
  | 'estado'
  | 'trabajo'
  | 'cereal'
  | 'kilos'
  | 'kilosAjenos'
  | 'cantidadPesadas'
  | 'limiteKilos'
  | 'humedadInicial'
  | 'humedadCierre'
  | 'humedadPromedio'
  | 'abiertoEn'
  | 'cerradoEn'

const valorDestino: Record<ColumnaDestinos, (destino: DestinoReporte) => Comparable> = {
  destino: (destino) => destino.destino,
  tipoDestino: (destino) => etiquetasTipoDestino[destino.tipoDestino],
  estado: (destino) => etiquetasEstadoDestino[destino.estado],
  trabajo: (destino) => destino.trabajo,
  cereal: (destino) => destino.cereal,
  kilos: (destino) => destino.kilos,
  kilosAjenos: (destino) => destino.kilosAjenos,
  cantidadPesadas: (destino) => destino.cantidadPesadas,
  limiteKilos: (destino) => destino.limiteKilos,
  humedadInicial: (destino) => destino.humedadInicial,
  humedadCierre: (destino) => destino.humedadCierre,
  humedadPromedio: (destino) => destino.humedadPromedio,
  abiertoEn: (destino) => destino.abiertoEn.getTime(),
  cerradoEn: (destino) => destino.cerradoEn?.getTime() ?? null,
}

export function ordenarDestinos(destinos: DestinoReporte[], orden: Orden<ColumnaDestinos>) {
  return ordenar(destinos, orden, valorDestino, (destino) => destino.abiertoEn.getTime())
}

export function totalesDestinos(destinos: DestinoReporte[]) {
  let kilos = 0
  let kilosAjenos = 0
  let pesadas = 0
  for (const destino of destinos) {
    kilos += destino.kilos
    kilosAjenos += destino.kilosAjenos
    pesadas += destino.cantidadPesadas
  }
  return { cantidad: destinos.length, kilos, kilosAjenos, pesadas }
}
