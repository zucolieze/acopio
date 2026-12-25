import { useCallback } from 'react'
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query'

type VariablesAccion = {
  /** Qué se está guardando (por ejemplo el id del destino), para marcarlo como ocupado. */
  clave: string
  ejecutar: () => Promise<unknown>
}

/**
 * Mutación compartida por las acciones de una feature. Cada acción le pasa la
 * función de `model/` que guarda el cambio. Cuando sale bien, se invalidan las
 * consultas de `invalidar` y la promesa termina recién cuando llegaron los
 * datos nuevos, así el aviso aparece junto con el cambio.
 */
export function useAccionServidor(invalidar: QueryKey) {
  const clienteConsultas = useQueryClient()
  const mutacion = useMutation({
    mutationFn: ({ ejecutar }: VariablesAccion) => ejecutar(),
    onSuccess: () => clienteConsultas.invalidateQueries({ queryKey: invalidar }),
  })
  const { mutateAsync } = mutacion

  const ejecutarAccion = useCallback(
    async <T>(clave: string, accion: () => Promise<T>) =>
      (await mutateAsync({ clave, ejecutar: accion })) as T,
    [mutateAsync],
  )

  return {
    ejecutarAccion,
    /** Clave de la acción en curso, o '' si no hay ninguna. */
    ocupado: mutacion.isPending ? mutacion.variables.clave : '',
  }
}
