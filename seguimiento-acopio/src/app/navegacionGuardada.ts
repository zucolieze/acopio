import type { PantallaApp, Modalidad } from '@/shared/types/aplicacion'
import { borrarGuardado, guardar, leerGuardado } from '@/shared/utils/almacenamiento'
import type { ModoAdmin } from './contextoApp'

// Forma en que se guarda la navegación en el navegador de cada persona. Estos
// nombres son claves ya guardadas en sus dispositivos: no se renombran.
type NavegacionGuardada = {
  userId: string
  screen: PantallaApp
  selectedMode: Modalidad | null
  adminMode: ModoAdmin
  activeGroupId: string
}

export type Eleccion = {
  usuarioId: string
  modalidad: Modalidad | null
  modoAdmin: ModoAdmin
}

function leerNavegacion(usuarioId: string | undefined) {
  const guardada = leerGuardado<NavegacionGuardada>('navegacion')
  return usuarioId && guardada?.userId === usuarioId ? guardada : null
}

/** Modalidad y modo admin que la persona eligió la última vez en este dispositivo. */
export function leerEleccionGuardada(usuarioId: string | undefined): Eleccion | null {
  const guardada = leerNavegacion(usuarioId)
  if (!usuarioId || !guardada) return null
  return {
    usuarioId,
    modalidad: guardada.selectedMode,
    modoAdmin: guardada.adminMode ?? 'observador',
  }
}

/** Dónde quedó la persona la última vez, para volver ahí al abrir la app. */
export function leerUltimaRuta(usuarioId: string | undefined) {
  const guardada = leerNavegacion(usuarioId)
  if (guardada?.screen === 'trabajo' && guardada.activeGroupId) {
    return `/trabajos/${guardada.activeGroupId}`
  }
  if (guardada?.screen === 'menu') return '/trabajos'
  return '/modalidad'
}

export function guardarNavegacion(
  usuarioId: string,
  pantalla: PantallaApp,
  eleccion: Eleccion | null,
  trabajoActivoId: string,
) {
  guardar('navegacion', {
    userId: usuarioId,
    screen: pantalla,
    selectedMode: eleccion?.modalidad ?? null,
    adminMode: eleccion?.modoAdmin ?? 'observador',
    activeGroupId: trabajoActivoId || (leerNavegacion(usuarioId)?.activeGroupId ?? ''),
  } satisfies NavegacionGuardada)
}

// Código de un enlace de invitación que todavía no se usó: sobrevive al
// ingreso (incluso si se vuelve de Google o de un enlace por correo).
const CLAVE_INVITACION = 'invitacion'

export function guardarInvitacionPendiente(codigo: string) {
  guardar(CLAVE_INVITACION, codigo)
}

export function leerInvitacionPendiente() {
  return leerGuardado<string>(CLAVE_INVITACION) ?? ''
}

export function olvidarInvitacionPendiente() {
  borrarGuardado(CLAVE_INVITACION)
}
