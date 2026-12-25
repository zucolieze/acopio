import { useMemo, useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { EstadoVacio } from '@/shared/ui/EstadoVacio'
import type { EstadoDestino, TipoDestino } from '@/shared/types/dominio'
import { descargarArchivo } from '@/shared/utils/descargarArchivo'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import { formatearHumedad } from '@/shared/utils/humedad'
import { csvDestinos, nombreArchivo } from '../model/exportacion'
import {
  filtrarDestinos,
  opcionesTrabajosDestinos,
  ordenarDestinos,
  totalesDestinos,
  type ColumnaDestinos,
} from '../model/filtros'
import {
  etiquetasEstadoDestino,
  etiquetasTipoDestino,
  FILTROS_DESTINOS_VACIOS,
  type DestinoReporte,
  type FiltrosDestinos,
  type Orden,
} from '../tipos'
import { FiltroLista, PanelFiltros } from './PanelFiltros'
import { ResumenCelular } from './ResumenCelular'
import { TablaReportes, type ColumnaTabla } from './TablaReportes'
import { Totales } from './Totales'

const SIN_DATO = '—'

const opcionesTipo = (Object.keys(etiquetasTipoDestino) as TipoDestino[]).map((id) => ({
  id,
  etiqueta: etiquetasTipoDestino[id],
}))
const opcionesEstado = (Object.keys(etiquetasEstadoDestino) as EstadoDestino[]).map((id) => ({
  id,
  etiqueta: etiquetasEstadoDestino[id],
}))

const humedad = (valor: number | null) => (valor === null ? SIN_DATO : formatearHumedad(valor))

type PropsSeccionDestinos = {
  destinos: DestinoReporte[]
  filtros: FiltrosDestinos
  alCambiarFiltros: (filtros: FiltrosDestinos) => void
}

export function SeccionDestinos({ destinos, filtros, alCambiarFiltros }: PropsSeccionDestinos) {
  const [orden, establecerOrden] = useState<Orden<ColumnaDestinos>>({
    columna: 'abiertoEn',
    ascendente: false,
  })

  const trabajos = useMemo(() => opcionesTrabajosDestinos(destinos), [destinos])
  const filtrados = useMemo(
    () => ordenarDestinos(filtrarDestinos(destinos, filtros), orden),
    [destinos, filtros, orden],
  )
  const totales = totalesDestinos(filtrados)
  const hayFiltros = Object.values(filtros).some((valor) => valor !== '')

  function exportar() {
    const trabajo = trabajos.find((opcion) => opcion.id === filtros.trabajoId)?.etiqueta ?? null
    descargarArchivo(nombreArchivo('destinos', trabajo), csvDestinos(filtrados), 'text/csv;charset=utf-8')
  }

  const columnas: ColumnaTabla<DestinoReporte, ColumnaDestinos>[] = [
    { id: 'destino', encabezado: 'Destino', celda: (destino) => destino.destino },
    { id: 'tipoDestino', encabezado: 'Tipo', celda: (destino) => etiquetasTipoDestino[destino.tipoDestino] },
    { id: 'estado', encabezado: 'Estado', celda: (destino) => etiquetasEstadoDestino[destino.estado] },
    { id: 'trabajo', encabezado: 'Trabajo', celda: (destino) => destino.trabajo ?? SIN_DATO },
    { id: 'cereal', encabezado: 'Cereal', celda: (destino) => destino.cereal ?? SIN_DATO },
    {
      id: 'kilos',
      encabezado: 'Kilos',
      numerica: true,
      celda: (destino) => formatearKilos(destino.kilos),
      total: formatearKilos(totales.kilos),
    },
    {
      id: 'kilosAjenos',
      encabezado: 'Ajenos',
      numerica: true,
      celda: (destino) => (destino.kilosAjenos > 0 ? formatearKilos(destino.kilosAjenos) : SIN_DATO),
      total: totales.kilosAjenos > 0 ? formatearKilos(totales.kilosAjenos) : undefined,
    },
    {
      id: 'cantidadPesadas',
      encabezado: 'Pesadas',
      numerica: true,
      celda: (destino) => formatearKilos(destino.cantidadPesadas),
      total: formatearKilos(totales.pesadas),
    },
    {
      id: 'limiteKilos',
      encabezado: 'Límite',
      numerica: true,
      celda: (destino) => (destino.limiteKilos === null ? SIN_DATO : formatearKilos(destino.limiteKilos)),
    },
    {
      id: 'humedadInicial',
      encabezado: 'Hum. inicial',
      numerica: true,
      celda: (destino) => humedad(destino.humedadInicial),
    },
    {
      id: 'humedadCierre',
      encabezado: 'Hum. cierre',
      numerica: true,
      celda: (destino) => humedad(destino.humedadCierre),
    },
    {
      id: 'humedadPromedio',
      encabezado: 'Hum. promedio',
      numerica: true,
      celda: (destino) => humedad(destino.humedadPromedio),
    },
    {
      id: 'abiertoEn',
      encabezado: 'Abierto',
      deMayorAMenor: true,
      celda: (destino) => formatearFecha(destino.abiertoEn),
    },
    {
      id: 'cerradoEn',
      encabezado: 'Cerrado',
      deMayorAMenor: true,
      celda: (destino) => (destino.cerradoEn ? formatearFecha(destino.cerradoEn) : SIN_DATO),
    },
  ]

  return (
    <>
      <PanelFiltros hayFiltros={hayFiltros} alLimpiar={() => alCambiarFiltros(FILTROS_DESTINOS_VACIOS)}>
        <FiltroLista
          etiqueta="Trabajo"
          todos="Todos los trabajos"
          valor={filtros.trabajoId}
          opciones={trabajos}
          alCambiar={(valor) => alCambiarFiltros({ ...filtros, trabajoId: valor })}
        />
        <FiltroLista
          etiqueta="Tipo"
          todos="Todos los tipos"
          valor={filtros.tipoDestino}
          opciones={opcionesTipo}
          alCambiar={(valor) => alCambiarFiltros({ ...filtros, tipoDestino: valor as TipoDestino | '' })}
        />
        <FiltroLista
          etiqueta="Estado"
          todos="Activos y cerrados"
          valor={filtros.estado}
          opciones={opcionesEstado}
          alCambiar={(valor) => alCambiarFiltros({ ...filtros, estado: valor as EstadoDestino | '' })}
        />
      </PanelFiltros>

      <Totales
        datos={[
          { etiqueta: 'Kilos', valor: `${formatearKilos(totales.kilos)} kg` },
          { etiqueta: 'Destinos', valor: formatearKilos(totales.cantidad) },
          { etiqueta: 'Pesadas', valor: formatearKilos(totales.pesadas) },
        ]}
      >
        <Boton variante="secundaria" tamano="chico" type="button" disabled={filtrados.length === 0} onClick={exportar}>
          Descargar para Excel
        </Boton>
      </Totales>

      {filtrados.length === 0 ? (
        <EstadoVacio
          titulo={destinos.length === 0 ? 'Todavía no hay destinos' : 'No hay destinos con estos filtros'}
          descripcion={
            destinos.length === 0
              ? 'Cuando se abran camiones, silos o silobolsas en tus trabajos, van a aparecer acá.'
              : 'Probá con otros filtros o limpialos.'
          }
        />
      ) : (
        <>
          <TablaReportes
            titulo="Destinos"
            columnas={columnas}
            filas={filtrados}
            clave={(destino) => destino.id}
            orden={orden}
            alOrdenar={establecerOrden}
            etiquetaTotal={`Total (${formatearKilos(totales.cantidad)})`}
          />
          <ResumenCelular
            elementos={filtrados.map((destino) => ({
              id: destino.id,
              titulo: `${destino.destino} · ${etiquetasTipoDestino[destino.tipoDestino]}`,
              detalle: [etiquetasEstadoDestino[destino.estado], destino.trabajo, destino.cereal]
                .filter(Boolean)
                .join(' · '),
              kilos: `${formatearKilos(destino.kilos)} kg`,
            }))}
          />
        </>
      )}
    </>
  )
}
