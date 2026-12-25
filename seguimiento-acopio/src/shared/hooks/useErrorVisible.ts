import { useCallback, useState } from 'react'
import { mensajeDeError } from '@/shared/utils/errores'

/**
 * Un solo mensaje de error por feature, como antes de TanStack Query: el de la
 * última acción o, si no hay, el de la consulta.
 *
 * `establecerError('')` también oculta el error que la consulta tenga en ese
 * momento. Un error nuevo de la consulta (un reintento que vuelve a fallar) se
 * muestra otra vez, y uno que se resuelve solo desaparece.
 */
export function useErrorVisible(
  errorConsulta: unknown,
  errorConsultaEn: number,
  /** Error para mostrar desde el principio (o la función que lo lee). */
  errorInicial: string | (() => string) = '',
) {
  const [errorAccion, establecerErrorAccion] = useState(errorInicial)
  const [descartadoEn, establecerDescartadoEn] = useState(0)

  const establecerError = useCallback((mensaje: string) => {
    establecerErrorAccion(mensaje)
    if (!mensaje) establecerDescartadoEn(Date.now())
  }, [])

  const errorDeConsulta =
    errorConsulta && errorConsultaEn > descartadoEn ? mensajeDeError(errorConsulta) : ''

  return { error: errorAccion || errorDeConsulta, establecerError }
}
