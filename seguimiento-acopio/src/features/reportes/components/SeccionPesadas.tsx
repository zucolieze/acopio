import { useMemo, useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { EstadoVacio } from '@/shared/ui/EstadoVacio'
import { descargarArchivo } from '@/shared/utils/descargarArchivo'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import { csvPesadas, nombreArchivo } from '../model/exportacion'
import {
  filtrarPesadas,
  opcionesPesadas,
  ordenarPesadas,
  totalesPesadas,
  type ColumnaPesadas,
} from '../model/filtros'
import {
  etiquetasEstadoDestino,
  etiquetasTipoDestino,
  FILTROS_PESADAS_VACIOS,
  type FiltrosPesadas,
  type Orden,
  type PesadaReporte,
} from '../tipos'
import { FiltroFecha, FiltroLista, PanelFiltros } from './PanelFiltros'
import { ResumenCelular } from './ResumenCelular'
import { TablaReportes, type ColumnaTabla } from './TablaReportes'
import { Totales } from './Totales'

const SIN_DATO = '—'

// Al cambiar un filtro se vacían los que dependen de él.
const dependientes: Partial<Record<keyof FiltrosPesadas, Array<keyof FiltrosPesadas>>> = {
  trabajoId: ['campaniaId', 'campoId', 'loteId', 'destinoId'],
  campaniaId: ['campoId', 'loteId', 'destinoId'],
  campoId: ['loteId', 'destinoId'],
  loteId: ['destinoId'],
}

type PropsSeccionPesadas = {
  pesadas: PesadaReporte[]
  filtros: FiltrosPesadas
  alCambiarFiltros: (filtros: FiltrosPesadas) => void
}

export function SeccionPesadas({ pesadas, filtros, alCambiarFiltros }: PropsSeccionPesadas) {
  const [orden, establecerOrden] = useState<Orden<ColumnaPesadas>>({ columna: 'fecha', ascendente: false })

  const opciones = useMemo(() => opcionesPesadas(pesadas, filtros), [pesadas, filtros])
  const filtradas = useMemo(
    () => ordenarPesadas(filtrarPesadas(pesadas, filtros), orden),
    [pesadas, filtros, orden],
  )
  const totales = totalesPesadas(filtradas)
  const hayFiltros = Object.values(filtros).some((valor) => valor !== '')

  function cambiarFiltro(clave: keyof FiltrosPesadas, valor: string) {
    const siguientes = { ...filtros, [clave]: valor }
    for (const dependiente of dependientes[clave] ?? []) siguientes[dependiente] = ''
    alCambiarFiltros(siguientes)
  }

  function exportar() {
    const trabajo = opciones.trabajos.find((opcion) => opcion.id === filtros.trabajoId)?.etiqueta ?? null
    descargarArchivo(nombreArchivo('pesadas', trabajo), csvPesadas(filtradas), 'text/csv;charset=utf-8')
  }

  const columnas: ColumnaTabla<PesadaReporte, ColumnaPesadas>[] = [
    { id: 'fecha', encabezado: 'Fecha', deMayorAMenor: true, celda: (pesada) => formatearFecha(pesada.fecha) },
    { id: 'trabajo', encabezado: 'Trabajo', celda: (pesada) => pesada.trabajo ?? SIN_DATO },
    {
      id: 'campania',
      encabezado: 'Campaña',
      celda: (pesada) => pesada.campania ?? SIN_DATO,
    },
    { id: 'campo', encabezado: 'Campo', celda: (pesada) => pesada.campo ?? SIN_DATO },
    { id: 'lote', encabezado: 'Lote', celda: (pesada) => pesada.lote ?? SIN_DATO },
    { id: 'cereal', encabezado: 'Cereal', celda: (pesada) => pesada.cereal ?? SIN_DATO },
    { id: 'destino', encabezado: 'Destino', celda: (pesada) => pesada.destino ?? 'Sin destino' },
    {
      id: 'tipoDestino',
      encabezado: 'Tipo',
      celda: (pesada) => (pesada.tipoDestino ? etiquetasTipoDestino[pesada.tipoDestino] : SIN_DATO),
    },
    {
      id: 'estadoDestino',
      encabezado: 'Estado',
      celda: (pesada) => (pesada.estadoDestino ? etiquetasEstadoDestino[pesada.estadoDestino] : SIN_DATO),
    },
    {
      id: 'origen',
      encabezado: 'Origen',
      celda: (pesada) =>
        pesada.esAjena
          ? `Ajena${pesada.destinoId && !pesada.sumaAlDestino ? ' (solo suma al lote)' : ''}`
          : 'Propia',
    },
    {
      id: 'kilos',
      encabezado: 'Kilos',
      numerica: true,
      celda: (pesada) => formatearKilos(pesada.kilos),
      total: formatearKilos(totales.kilos),
    },
    {
      id: 'cargadaPor',
      encabezado: 'Cargada por / dueño',
      celda: (pesada) => (pesada.esAjena ? pesada.duenio : pesada.cargadaPor) ?? SIN_DATO,
    },
  ]

  return (
    <>
      <PanelFiltros hayFiltros={hayFiltros} alLimpiar={() => alCambiarFiltros(FILTROS_PESADAS_VACIOS)}>
        <FiltroLista
          etiqueta="Trabajo"
          todos="Todos los trabajos"
          valor={filtros.trabajoId}
          opciones={opciones.trabajos}
          alCambiar={(valor) => cambiarFiltro('trabajoId', valor)}
        />
        <FiltroLista
          etiqueta="Campaña"
          todos="Todas las campañas"
          valor={filtros.campaniaId}
          opciones={opciones.campanias}
          alCambiar={(valor) => cambiarFiltro('campaniaId', valor)}
        />
        <FiltroLista
          etiqueta="Campo"
          todos="Todos los campos"
          valor={filtros.campoId}
          opciones={opciones.campos}
          alCambiar={(valor) => cambiarFiltro('campoId', valor)}
        />
        <FiltroLista
          etiqueta="Lote"
          todos="Todos los lotes"
          valor={filtros.loteId}
          opciones={opciones.lotes}
          alCambiar={(valor) => cambiarFiltro('loteId', valor)}
        />
        <FiltroLista
          etiqueta="Destino"
          todos="Todos los destinos"
          valor={filtros.destinoId}
          opciones={opciones.destinos}
          alCambiar={(valor) => cambiarFiltro('destinoId', valor)}
        />
        <FiltroFecha
          etiqueta="Desde"
          valor={filtros.desde}
          maximo={filtros.hasta}
          alCambiar={(valor) => cambiarFiltro('desde', valor)}
        />
        <FiltroFecha
          etiqueta="Hasta"
          valor={filtros.hasta}
          minimo={filtros.desde}
          alCambiar={(valor) => cambiarFiltro('hasta', valor)}
        />
      </PanelFiltros>

      <Totales
        datos={[
          { etiqueta: 'Kilos', valor: `${formatearKilos(totales.kilos)} kg` },
          { etiqueta: 'Pesadas', valor: formatearKilos(totales.cantidad) },
          ...(totales.ajenas > 0
            ? [
                {
                  etiqueta: 'De descargas ajenas',
                  valor: `${formatearKilos(totales.kilosAjenos)} kg (${totales.ajenas})`,
                },
              ]
            : []),
        ]}
      >
        <Boton variante="secundaria" tamano="chico" type="button" disabled={filtradas.length === 0} onClick={exportar}>
          Descargar para Excel
        </Boton>
      </Totales>

      {filtradas.length === 0 ? (
        <EstadoVacio
          titulo={pesadas.length === 0 ? 'Todavía no hay pesadas' : 'No hay pesadas con estos filtros'}
          descripcion={
            pesadas.length === 0
              ? 'Cuando se carguen kilos en tus trabajos, van a aparecer acá.'
              : 'Probá con otros filtros o limpialos.'
          }
        />
      ) : (
        <>
          <TablaReportes
            titulo="Pesadas"
            columnas={columnas}
            filas={filtradas}
            clave={(pesada) => `${pesada.esAjena ? 'ajena' : 'propia'}-${pesada.id}`}
            orden={orden}
            alOrdenar={establecerOrden}
            etiquetaTotal={`Total (${formatearKilos(totales.cantidad)})`}
          />
          <ResumenCelular
            elementos={filtradas.map((pesada) => ({
              id: `${pesada.esAjena ? 'ajena' : 'propia'}-${pesada.id}`,
              titulo: `${pesada.destino ?? 'Sin destino'}${pesada.esAjena ? ' · ajena' : ''}`,
              detalle: [formatearFecha(pesada.fecha), pesada.lote, pesada.trabajo].filter(Boolean).join(' · '),
              kilos: `${formatearKilos(pesada.kilos)} kg`,
            }))}
          />
        </>
      )}
    </>
  )
}
