import { createContext, useContext } from 'react'
import type { useAcceso } from '@/features/acceso'
import type { useTrabajos } from '@/features/trabajos'
import type { useCargas } from '@/features/cargas'
import type { Modalidad } from '@/shared/types/aplicacion'

export type ModoAdmin = 'observador' | 'carrero'

/**
 * Lo que comparten todas las rutas: la sesión, los trabajos, la actividad del
 * trabajo abierto y la modalidad elegida. Lo arma `RaizApp`.
 */
export type ValorContextoApp = {
  acceso: ReturnType<typeof useAcceso>
  trabajos: ReturnType<typeof useTrabajos>
  cargas: ReturnType<typeof useCargas>
  modalidad: Modalidad | null
  modoAdmin: ModoAdmin
  elegirModalidad: (modalidad: Modalidad) => void
  alternarModoAdmin: () => void
  /** Trabajo de la URL, solo si la persona participa de él; si no, vacío. */
  trabajoActivoId: string
  nombresTrabajos: Record<string, string>
  avisoApp: string
  establecerAvisoApp: (aviso: string) => void
  limpiarAvisos: () => void
  cerrarSesion: () => void
  /** Borra la cuenta y, si se pudo, cierra la sesión y lleva a `/eliminar-cuenta`. */
  eliminarCuenta: () => void
}

export const ContextoApp = createContext<ValorContextoApp | null>(null)

export function useContextoApp() {
  const valor = useContext(ContextoApp)
  if (!valor) throw new Error('useContextoApp se usa solo dentro de RaizApp.')
  return valor
}
