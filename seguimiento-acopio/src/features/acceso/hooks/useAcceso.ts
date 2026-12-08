import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { mensajeDeError } from '@/shared/utils/errores'
import {
  mensajeErrorAcceso,
  limpiarErrorAccesoDeUrl,
  crearEstadoConexion,
  obtenerNombrePerfil,
  leerErrorAccesoDeUrl,
  guardarNombrePerfil,
  enviarEnlaceIngreso,
  enviarRecuperacionClave,
  iniciarSesion as iniciarSesionDeCuenta,
  iniciarSesionConGoogle,
  cerrarSesion as cerrarSesionDeCuenta,
  crearCuenta as crearCuentaNueva,
  cambiarClave as cambiarClaveDeCuenta,
} from '../model/repositorioAcceso'
import type { ModoAcceso } from '../tipos'

const SEGUNDOS_REENVIO = 60

export function useAcceso() {
  const [estadoConexion] = useState(crearEstadoConexion)
  const { conexion, error: errorConfiguracion } = estadoConexion
  const [sesion, establecerSesion] = useState<Session | null>(null)
  const [iniciando, establecerIniciando] = useState(Boolean(conexion))
  const [cargandoCuenta, establecerCargandoCuenta] = useState(false)
  const [correo, establecerCorreo] = useState('')
  const [clave, establecerClave] = useState('')
  const [nombreCompleto, establecerNombreCompleto] = useState('')
  const [necesitaNombre, establecerNecesitaNombre] = useState(false)
  const [nombreRegistro, establecerNombreRegistro] = useState('')
  const [modoAcceso, establecerEstadoModoAcceso] = useState<ModoAcceso>('entrar')
  const [enlaceEnviadoA, establecerEnlaceEnviadoA] = useState<string | null>(null)
  const [reenvioEn, establecerReenvioEn] = useState(0)
  const [recuperando, establecerRecuperando] = useState(false)
  const [ocupado, establecerOcupado] = useState('')
  const [error, establecerError] = useState(leerErrorAccesoDeUrl)
  const [aviso, establecerAviso] = useState('')
  const usuarioCargadoId = useRef<string | null>(null)

  const cargarCuenta = useCallback(
    async (sesionActual: Session) => {
      if (!conexion) return
      if (usuarioCargadoId.current === sesionActual.user.id) return
      usuarioCargadoId.current = sesionActual.user.id
      establecerCargandoCuenta(true)

      try {
        const perfil = await obtenerNombrePerfil(conexion, sesionActual)
        establecerNombreCompleto(perfil.displayName)
        establecerNecesitaNombre(perfil.nombreGuardado === null)
      } catch (errorCargar) {
        usuarioCargadoId.current = null
        establecerError(mensajeDeError(errorCargar))
        throw errorCargar
      } finally {
        establecerCargandoCuenta(false)
      }
    },
    [conexion],
  )

  useEffect(() => {
    limpiarErrorAccesoDeUrl()
  }, [])

  useEffect(() => {
    if (reenvioEn <= 0) return
    const temporizador = window.setTimeout(() => establecerReenvioEn((valor) => valor - 1), 1000)
    return () => window.clearTimeout(temporizador)
  }, [reenvioEn])

  useEffect(() => {
    if (!conexion) return
    let montado = true

    const {
      data: { subscription: suscripcion },
    } = conexion.auth.onAuthStateChange((evento, sesionSiguiente) => {
      if (!montado) return
      establecerSesion(sesionSiguiente)

      if (evento === 'PASSWORD_RECOVERY') establecerRecuperando(true)

      if (!sesionSiguiente) {
        usuarioCargadoId.current = null
        establecerNombreCompleto('')
        establecerNecesitaNombre(false)
        establecerRecuperando(false)
        establecerClave('')
        return
      }

      if (
        evento === 'SIGNED_IN' ||
        evento === 'INITIAL_SESSION' ||
        evento === 'PASSWORD_RECOVERY'
      ) {
        window.setTimeout(() => {
          if (montado) void cargarCuenta(sesionSiguiente).catch(() => undefined)
        }, 0)
      }
    })

    void conexion.auth
      .getSession()
      .then(async ({ data: datos, error: errorSesion }) => {
        if (errorSesion) throw errorSesion
        if (!montado) return
        establecerSesion(datos.session)
        if (datos.session) await cargarCuenta(datos.session)
      })
      .catch((errorCargar: unknown) => {
        if (montado) establecerError(mensajeErrorAcceso(errorCargar))
      })
      .finally(() => {
        if (montado) establecerIniciando(false)
      })

    return () => {
      montado = false
      suscripcion.unsubscribe()
    }
  }, [conexion, cargarCuenta])

  function establecerModoAcceso(modo: ModoAcceso) {
    establecerEstadoModoAcceso(modo)
    establecerError('')
    establecerAviso('')
    establecerEnlaceEnviadoA(null)
    establecerClave('')
  }

  function comenzar() {
    establecerOcupado('auth')
    establecerError('')
    establecerAviso('')
  }

  async function solicitarEnlaceIngreso(direccion: string) {
    if (!conexion) return
    comenzar()

    try {
      await enviarEnlaceIngreso(conexion, direccion)
      establecerEnlaceEnviadoA(direccion)
      establecerReenvioEn(SEGUNDOS_REENVIO)
    } catch (errorAcceso) {
      establecerError(mensajeErrorAcceso(errorAcceso))
    } finally {
      establecerOcupado('')
    }
  }

  function manejarEnlaceIngreso(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    return solicitarEnlaceIngreso(correo.trim())
  }

  function manejarReenviarEnlaceIngreso() {
    if (!enlaceEnviadoA || reenvioEn > 0) return Promise.resolve()
    return solicitarEnlaceIngreso(enlaceEnviadoA)
  }

  async function manejarGoogle() {
    if (!conexion) return
    comenzar()

    try {
      await iniciarSesionConGoogle(conexion)
    } catch (errorAcceso) {
      establecerError(mensajeErrorAcceso(errorAcceso))
    } finally {
      establecerOcupado('')
    }
  }

  async function manejarIniciarSesion(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!conexion) return
    comenzar()

    try {
      const sesionSiguiente = await iniciarSesionDeCuenta(conexion, correo.trim(), clave)
      establecerSesion(sesionSiguiente)
      establecerClave('')
      await cargarCuenta(sesionSiguiente)
    } catch (errorAcceso) {
      establecerError(mensajeErrorAcceso(errorAcceso))
    } finally {
      establecerOcupado('')
    }
  }

  async function manejarCrearCuenta(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!conexion) return
    comenzar()

    try {
      const sesionSiguiente = await crearCuentaNueva(
        conexion,
        correo.trim(),
        clave,
        nombreRegistro.trim(),
      )
      establecerClave('')
      establecerNombreRegistro('')

      if (sesionSiguiente) {
        establecerSesion(sesionSiguiente)
        await cargarCuenta(sesionSiguiente)
        establecerAviso('Cuenta creada.')
      } else {
        establecerEstadoModoAcceso('clave')
        establecerAviso(
          'Cuenta creada. Te mandamos un correo: tocá el enlace para confirmarla y después iniciá sesión.',
        )
      }
    } catch (errorAcceso) {
      establecerError(mensajeErrorAcceso(errorAcceso))
    } finally {
      establecerOcupado('')
    }
  }

  async function manejarRecuperar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!conexion) return
    comenzar()

    try {
      await enviarRecuperacionClave(conexion, correo.trim())
      establecerAviso(
        'Listo. Si ese correo tiene una cuenta, te mandamos un enlace para elegir una contraseña nueva. Mirá también en Spam.',
      )
    } catch (errorAcceso) {
      establecerError(mensajeErrorAcceso(errorAcceso))
    } finally {
      establecerOcupado('')
    }
  }

  async function manejarCambiarClave(claveNueva: string) {
    if (!conexion) return
    comenzar()

    try {
      await cambiarClaveDeCuenta(conexion, claveNueva)
      establecerRecuperando(false)
      establecerAviso('Contraseña actualizada.')
    } catch (errorAcceso) {
      establecerError(mensajeErrorAcceso(errorAcceso))
    } finally {
      establecerOcupado('')
    }
  }

  async function manejarGuardarNombre(nombre: string) {
    if (!conexion || !sesion) return
    comenzar()

    try {
      const recortado = nombre.trim()
      await guardarNombrePerfil(conexion, sesion.user.id, recortado)
      establecerNombreCompleto(recortado)
      establecerNecesitaNombre(false)
    } catch (errorGuardar) {
      establecerError(mensajeDeError(errorGuardar))
    } finally {
      establecerOcupado('')
    }
  }

  async function manejarCerrarSesion() {
    if (!conexion) return
    establecerOcupado('signout')
    establecerError('')
    try {
      await cerrarSesionDeCuenta(conexion)
    } catch (errorAcceso) {
      establecerError(mensajeErrorAcceso(errorAcceso))
    } finally {
      establecerOcupado('')
    }
  }

  const esAdminDePrueba = sesion?.user.app_metadata.debug_admin === true

  return {
    conexion,
    errorConfiguracion,
    sesion,
    nombreCompleto,
    necesitaNombre,
    recuperando,
    nombreBienvenida:
      nombreCompleto.trim().split(' ')[0] ||
      sesion?.user.email?.split('@')[0] ||
      'ahí',
    iniciando,
    cargandoCuenta,
    correo,
    establecerCorreo,
    clave,
    establecerClave,
    fullNameInput: nombreRegistro,
    establecerNombreCompleto: establecerNombreRegistro,
    modoAcceso,
    establecerModoAcceso,
    enlaceEnviadoA,
    reenvioEn,
    ocupado,
    error,
    establecerError,
    aviso,
    establecerAviso,
    esAdminDePrueba,
    manejarIniciarSesion,
    manejarCrearCuenta,
    manejarEnlaceIngreso,
    manejarReenviarEnlaceIngreso,
    manejarGoogle,
    manejarRecuperar,
    manejarCambiarClave,
    manejarGuardarNombre,
    manejarCerrarSesion,
  }
}
