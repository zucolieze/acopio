import type { RolIntegrante } from '@/shared/types/dominio'
import type { Modalidad } from '@/shared/types/aplicacion'

/** Rol con el que se crea un trabajo o se entra a uno según la modalidad elegida. */
export function rolParaModalidad(modalidad: Modalidad, esAdminDePrueba: boolean): RolIntegrante {
  if (esAdminDePrueba || modalidad === 'admin') return 'admin'
  return modalidad === 'carrero' ? 'carrero' : 'observador'
}
