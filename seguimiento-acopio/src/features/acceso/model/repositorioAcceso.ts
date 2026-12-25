import {
  isAuthError,
  isAuthRetryableFetchError,
  type Session,
  type SupabaseClient,
} from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'
import { obtenerAjustesAuth, obtenerClienteSupabase } from '@/shared/lib/supabase'
import { mensajeDeError } from '@/shared/utils/errores'

type Conexion = SupabaseClient<Database>

const urlApp = () => window.location.origin

const SIN_CONEXION = 'No hay conexión con el servidor. Revisá tu internet y probá de nuevo.'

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

/**
 * Sale hacia Google. Antes se fija que haya conexión y que Google esté activo en
 * Supabase: si no, Supabase mostraría una página de error en inglés.
 */
export async function iniciarSesionConGoogle(conexion: Conexion) {
  if (!navigator.onLine) throw new Error(SIN_CONEXION)
  let ajustes: Awaited<ReturnType<typeof obtenerAjustesAuth>>
  try {
    ajustes = await obtenerAjustesAuth()
  } catch {
    throw new Error(SIN_CONEXION)
  }
  // Si no se pudieron leer los ajustes, se intenta igual.
  if (ajustes?.external?.google === false) {
    throw new Error(mensajesErrorAcceso.provider_disabled)
  }

  const { data: datos, error } = await conexion.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: urlApp(),
      queryParams: { prompt: 'select_account' },
      skipBrowserRedirect: true,
    },
  })
  if (error) throw error
  window.location.assign(datos.url)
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

/**
 * Borra la cuenta de quien tiene la sesión (ver
 * docs/decisiones/eliminacion-de-cuenta.md). Después la sesión ya no sirve:
 * hay que cerrarla en el dispositivo.
 */
export async function eliminarMiCuenta(conexion: Conexion) {
  if (!navigator.onLine) throw new Error(SIN_CONEXION)
  const { error } = await conexion.rpc('eliminar_mi_cuenta')
  if (error) throw error
}

const mensajesErrorAcceso: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no son correctos.',
  email_not_confirmed:
    'Tu correo todavía no está confirmado. Abrí el enlace que te mandamos (mirá también en Spam) y después iniciá sesión.',
  provider_email_needs_verification:
    'Falta confirmar tu correo. Te mandamos un enlace para verificarlo; abrilo y después probá de nuevo.',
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
  provider_disabled:
    'Entrar con Google todavía no está disponible. Usá el enlace por correo o tu contraseña.',
  bad_oauth_state: 'El ingreso con Google se interrumpió. Probá de nuevo.',
  bad_oauth_callback: 'El ingreso con Google se interrumpió. Probá de nuevo.',
  flow_state_expired: 'El ingreso tardó demasiado. Probá de nuevo.',
  flow_state_not_found: 'El ingreso tardó demasiado. Probá de nuevo.',
  email_address_invalid: 'Revisá que el correo esté bien escrito.',
  email_address_not_authorized:
    'Todavía no podemos mandar correos a esa dirección. Entrá con Google o con tu contraseña.',
  request_timeout: 'El servidor tardó demasiado en responder. Probá de nuevo.',
}

/** Sin código conocido, `access_denied` es que la persona canceló en Google. */
const CANCELADO = 'Cancelaste el ingreso con Google. Podés probar de nuevo o entrar con tu correo.'

export function mensajeErrorAcceso(error: unknown) {
  if (isAuthRetryableFetchError(error)) return SIN_CONEXION

  if (isAuthError(error)) {
    const conocido = error.code ? mensajesErrorAcceso[error.code] : undefined
    if (conocido) return conocido
    if (error.status === 429) return mensajesErrorAcceso.over_request_rate_limit
  }

  return error instanceof Error
    ? error.message
    : 'Ocurrió un error inesperado. Probá de nuevo.'
}

const parametrosDeError = ['error', 'error_code', 'error_description']

/**
 * Supabase vuelve a la app con el error en el hash (flujo implícito) y en la
 * consulta. Se leen los dos.
 */
function parametrosDelRegreso() {
  const delHash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const deLaConsulta = new URLSearchParams(window.location.search)
  return parametrosDeError.some((clave) => delHash.has(clave)) ? delHash : deLaConsulta
}

export function leerErrorAccesoDeUrl() {
  const parametros = parametrosDelRegreso()
  const codigo = parametros.get('error_code')
  const tipo = parametros.get('error')
  if (!codigo && !tipo && !parametros.has('error_description')) return ''

  const conocido = codigo ? mensajesErrorAcceso[codigo] : undefined
  if (conocido) return conocido
  if (tipo === 'access_denied') return CANCELADO
  return 'No pudimos completar el ingreso. Probá de nuevo.'
}

/** Saca el error de la URL, así no vuelve a aparecer al recargar. */
export function limpiarErrorAccesoDeUrl() {
  const url = new URL(window.location.href)
  const delHash = new URLSearchParams(url.hash.replace(/^#/, ''))
  const hayError = parametrosDeError.some(
    (clave) => url.searchParams.has(clave) || delHash.has(clave),
  )
  if (!hayError) return
  for (const clave of parametrosDeError) url.searchParams.delete(clave)
  window.history.replaceState(window.history.state, '', url.pathname + url.search)
}
