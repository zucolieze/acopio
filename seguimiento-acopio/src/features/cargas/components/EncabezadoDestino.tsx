import type { ReactNode } from 'react'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import { etiquetasDestino } from '../tipos'
import type { Destino, Descarga } from '../tipos'
import { EtiquetaEstado } from '@/shared/ui/EtiquetaEstado'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './EncabezadoDestino.module.css'

type PropsEncabezadoDestino = {
  destino: Destino
  registros: Descarga[]
  cerrado?: boolean
  eliminado?: boolean
  /** Vista simple para el carrero en Activos: sin la cantidad de descargas. */
  compacto?: boolean
  /** Acción en la esquina superior (por ejemplo, el pin). */
  accion?: ReactNode
  /** Kilos de descargas ajenas que suman a este destino. */
  kilosExtra?: number
}

export function EncabezadoDestino({
  destino,
  registros,
  cerrado = false,
  eliminado = false,
  compacto = false,
  accion,
  kilosExtra = 0,
}: PropsEncabezadoDestino) {
  const total = registros.reduce((suma, registro) => suma + registro.kilos, 0) + kilosExtra

  return (
    <div className={estilos.cabecera}>
      <div className={estilos.linea}>
        <EtiquetaEstado estado={eliminado ? 'eliminado' : cerrado ? 'cerrado' : 'activo'} />
        <span className={estilos.tipo}>
          {etiquetasDestino[destino.tipo]}
        </span>
        {destino.fijado && !cerrado && !eliminado && !accion && (
          <EtiquetaEstado estado="fijado" />
        )}
        {accion && <span className={estilos.accion}>{accion}</span>}
      </div>
      <div className={estilos.cuerpo}>
        <div>
          <h2>{destino.nombre}</h2>
          {!compacto && (
          <TextoSuave className={estilos.cantidadDescargas}>
            {registros.length} {registros.length === 1 ? 'descarga' : 'descargas'}
            {cerrado && destino.cerradoEn
              ? ` · Cerrado ${formatearFecha(destino.cerradoEn)}`
              : ''}
          </TextoSuave>
          )}
        </div>
        <strong className={estilos.total}>{formatearKilos(total)} kg</strong>
      </div>
    </div>
  )
}
