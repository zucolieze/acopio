import type { ReactNode } from 'react'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import { destinationLabels } from '../types'
import type { Destino, Descarga } from '../types'
import { EtiquetaEstado } from '@/shared/ui/EtiquetaEstado'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './DestinationHeading.module.css'

type DestinationHeadingProps = {
  destination: Destino
  entries: Descarga[]
  closed?: boolean
  deleted?: boolean
  /** Vista simple para el carrero en Activos: sin la cantidad de descargas. */
  compact?: boolean
  /** Acción en la esquina superior (por ejemplo, el pin). */
  action?: ReactNode
}

export function DestinationHeading({
  destination,
  entries,
  closed = false,
  deleted = false,
  compact = false,
  action,
}: DestinationHeadingProps) {
  const total = entries.reduce((sum, entry) => sum + entry.kilos, 0)

  return (
    <div className={estilos.cabecera}>
      <div className={estilos.linea}>
        <EtiquetaEstado estado={deleted ? 'eliminado' : closed ? 'cerrado' : 'activo'} />
        <span className={estilos.tipo}>
          {destinationLabels[destination.tipo]}
        </span>
        {destination.fijado && !closed && !deleted && !action && (
          <EtiquetaEstado estado="fijado" />
        )}
        {action && <span className={estilos.accion}>{action}</span>}
      </div>
      <div className={estilos.cuerpo}>
        <div>
          <h2>{destination.nombre}</h2>
          {!compact && (
          <TextoSuave className={estilos.cantidadDescargas}>
            {entries.length} {entries.length === 1 ? 'descarga' : 'descargas'}
            {closed && destination.cerradoEn
              ? ` · Cerrado ${formatearFecha(destination.cerradoEn)}`
              : ''}
          </TextoSuave>
          )}
        </div>
        <strong className={estilos.total}>{formatearKilos(total)} kg</strong>
      </div>
    </div>
  )
}
