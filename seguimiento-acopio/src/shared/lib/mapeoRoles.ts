import type { MemberRole } from './database.types'
import type { RolIntegrante } from '@/shared/types/dominio'

// Mientras la base siga con `proveedor` y `cliente` (hasta la Etapa 8), estas
// dos funciones traducen entre esos valores y los roles del dominio.
export function aRol(rolEnBase: MemberRole): RolIntegrante {
  if (rolEnBase === 'proveedor') return 'carrero'
  if (rolEnBase === 'cliente') return 'observador'
  return 'admin'
}

export function aRolEnBase(rol: RolIntegrante): MemberRole {
  if (rol === 'carrero') return 'proveedor'
  if (rol === 'observador') return 'cliente'
  return 'admin'
}
