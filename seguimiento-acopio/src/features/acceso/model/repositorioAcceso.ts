import {
  isAuthError,
  isAuthRetryableFetchError,
  type Session,
  type SupabaseClient,
} from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'
import { obtenerClienteSupabase } from '@/shared/lib/supabase'
import { mensajeDeError } from '@/shared/utils/errores'

type Conexion = SupabaseClient<Database>

const urlApp = () => window.location.origin

/** Crea la conexión con Supabase; si falta la configuración, devuelve el mensaje de error. */
export function crearEstadoConexion(): { conexion: Conexion | null; error: string | null } {
  try {
    return { conexion: obtenerClienteSupabase(), error: null }
  } catch (error) {
    return { conexion: null, error: mensajeDeError(error) }
  }
}

export async function obtenerNombrePerfil(conexion: Conexion, sesion: Session) {
  const { data: datos, error } = await conexion
    .from('perfiles')
    .select('nombre_completo')
    .eq('id', sesion.user.id)
    .maybeSingle()

  if (error) throw error

  const nombreGuardado = datos?.nombre_completo?.trim() || null
  return {
    nombreGuardado,
    displayName:
      nombreGuardado ??
      sesion.user.user_metadata.full_name ??
      sesion.user.email?.split('@')[0] ??
      '',
  }
}

export async function guardarNombrePerfil(
  conexion: Conexion,
  usuarioId: string,
  nombreCompleto: string,
) {
  const { error } = await conexion
    .from('perfiles')
    .update({ nombre_completo: nombreCompleto })
    .eq('id', usuarioId)

  if (error) throw error
}

export async function iniciarSesion(
  conexion: Conexion,
  correo: string,
  clave: string,
) {
  const { data: datos, error } = await conexion.auth.signInWithPassword({
    email: correo,
    password: clave,
  })

  if (error) throw error
  if (!datos.session) {
    throw new Error('No se pudo iniciar la sesión. Verificá el correo y la contraseña.')
  }

  return datos.session
}

export async function crearCuenta(
  conexion: Conexion,
  correo: string,
  clave: string,
  nombreCompleto: string,
) {
  const { data: datos, error } = await conexion.auth.signUp({
    email: correo,
    password: clave,
    options: { data: { full_name: nombreCompleto }, emailRedirectTo: urlApp() },
  })

  if (error) throw error
  if (datos.user && datos.user.identities?.length === 0) {
    throw new Error('Ya existe una cuenta con ese correo. Iniciá sesión.')
  }
  if (!datos.session) return null

  await guardarNombrePerfil(conexion, datos.session.user.id, nombreCompleto)

  return datos.session
}

export async function enviarEnlaceIngreso(conexion: Conexion, correo: string) {
  const { error } = await conexion.auth.signInWithOtp({
    email: correo,
    options: { emailRedirectTo: urlApp() },
  })
  if (error) throw error
}

export async function iniciarSesionConGoogle(conexion: Conexion) {
  const { error } = await conexion.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: urlApp(),
      queryParams: { prompt: 'select_account' },
    },
  })
  if (error) throw error
}

export async function enviarRecuperacionClave(conexion: Conexion, correo: string) {
  const { error } = await conexion.auth.resetPasswordForEmail(correo, {
    redirectTo: urlApp(),
  })
  if (error) throw error
}

export async function cambiarClave(conexion: Conexion, clave: string) {
  const { error } = await conexion.auth.updateUser({ password: clave })
  if (error) throw error
}

export async function cerrarSesion(conexion: Conexion) {
  const { error } = await conexion.auth.signOut()
  if (!error) return

  const { error: errorLocal } = await conexion.auth.signOut({ scope: 'local' })
  if (errorLocal) throw errorLocal
}

const mensajesErrorAcceso: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no son correctos.',
  email_not_confirmed: 'Confirmá tu correo antes de iniciar sesión.',
  user_already_exists: 'Ya existe una cuenta con ese correo. Iniciá sesión.',
  email_exists: 'Ya existe una cuenta con ese correo. Iniciá sesión.',
  weak_password: 'La contraseña es muy débil. Usá al menos 8 caracteres.',
  same_password: 'Elegí una contraseña distinta de la anterior.',
  signup_disabled: 'El registro de cuentas nuevas está deshabilitado.',
  validation_failed: 'Revisá que el correo y la contraseña sean válidos.',
  otp_expired: 'El enlace venció o ya se usó. Pedí uno nuevo.',
  over_request_rate_limit: 'Hiciste demasiados intentos. Esperá un momento y probá de nuevo.',
  over_email_send_rate_limit: 'Ya te mandamos un correo hace instantes. Esperá un minuto antes de pedir otro.',
  user_banned: 'Esta cuenta está suspendida.',
  provider_disabled: 'Entrar con Google todavía no está disponible.',
}

export function mensajeErrorAcceso(error: unknown) {
  if (isAuthRetryableFetchError(error)) {
    return 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'
  }

  if (isAuthError(error)) {
    const conocido = error.code ? mensajesErrorAcceso[error.code] : undefined
    if (conocido) return conocido
    if (error.status === 429) return mensajesErrorAcceso.over_request_rate_limit
  }

  return error instanceof Error
    ? error.message
    : 'Ocurrió un error inesperado. Probá de nuevo.'
}

export function leerErrorAccesoDeUrl() {
  const parametros = new URLSearchParams(
    window.location.hash.replace(/^#/, '') || window.location.search,
  )
  const codigo = parametros.get('error_code')
  const hayError = parametros.has('error') || parametros.has('error_description')
  if (!codigo && !hayError) return ''

  return (
    (codigo && mensajesErrorAcceso[codigo]) ||
    'No pudimos completar el ingreso. Probá de nuevo.'
  )
}

export function limpiarErrorAccesoDeUrl() {
  const parametros = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  if (parametros.has('error') || parametros.has('error_code')) {
    window.history.replaceState(null, '', window.location.pathname)
  }
}
