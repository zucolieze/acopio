import { useEffect, useState, type FormEvent } from 'react'
import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import type { ClienteSupabase } from '@/shared/lib/supabase'
import { useErrorVisible } from '@/shared/hooks/useErrorVisible'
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
  eliminarMiCuenta,
} from '../model/repositorioAcceso'
import type { ModoAcceso } from '../tipos'
import { clavesAcceso } from './clavesAcceso'

const SEGUNDOS_REENVIO = 60

type NombreAGuardar = {
  conexionActiva: ClienteSupabase
  usuarioId: string
  nombre: string
}

export function useAcceso() {
  const [estadoConexion] = useState(crearEstadoConexion)
  const { conexion, error: errorConfiguracion } = estadoConexion
  const [sesion, establecerSesion] = useState<Session | null>(null)
  const [iniciando, establecerIniciando] = useState(Boolean(conexion))
  const [correo, establecerCorreo] = useState('')
  const [clave, establecerClave] = useState('')
  const [nombreRegistro, establecerNombreRegistro] = useState('')
  const [modoAcceso, establecerEstadoModoAcceso] = useState<ModoAcceso>('entrar')
  const [enlaceEnviadoA, establecerEnlaceEnviadoA] = useState<string | null>(null)
  const [reenvioEn, establecerReenvioEn] = useState(0)
  const [recuperando, establecerRecuperando] = useState(false)
  const [ocupado, establecerOcupado] = useState('')
  const [aviso, establecerAviso] = useState('')
  const clienteConsultas = useQueryClient()

  // Nombre de la persona: se pide apenas hay sesión.
  const perfil = useQuery({
    queryKey: clavesAcceso.perfil(sesion?.user.id),
    queryFn: conexion && sesion ? () => obtenerNombrePerfil(conexion, sesion) : skipToken,
  })
  const nombreCompleto = perfil.data?.displayName ?? ''
  const necesitaNombre = perfil.data ? perfil.data.nombreGuardado === null : false
  // El error que trae la URL al volver de un enlace o de Google se ve al entrar.
  const { error, establecerError } = useErrorVisible(
    perfil.error,
    perfil.errorUpdatedAt,
    leerErrorAccesoDeUrl,
  )

  const guardarNombre = useMutation({
    mutationFn: ({ conexionActiva, usuarioId, nombre }: NombreAGuardar) =>
      guardarNombrePerfil(conexionActiva, usuarioId, nombre),
    onSuccess: (_, { usuarioId, nombre }) =>
      clienteConsultas.setQueryData(clavesAcceso.perfil(usuarioId), {
        nombreGuardado: nombre,
        displayName: nombre,
      }),
  })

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
        establecerRecuperando(false)
        establecerClave('')
      }
    })

    void conexion.auth
      .getSession()
      .then(({ data: datos, error: errorSesion }) => {
        if (errorSesion) throw errorSesion
        if (!montado) return
        establecerSesion(datos.session)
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
  }, [conexion, establecerError])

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
      await guardarNombre.mutateAsync({
        conexionActiva: conexion,
        usuarioId: sesion.user.id,
        nombre: nombre.trim(),
      })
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

  /** Devuelve `true` si la cuenta se borró; la sesión se cierra después. */
  async function manejarEliminarCuenta() {
    if (!conexion || !sesion) return false
    establecerOcupado('eliminar')
    establecerError('')
    try {
      await eliminarMiCuenta(conexion)
      return true
    } catch (errorEliminar) {
      establecerError(mensajeErrorAcceso(errorEliminar))
      return false
    } finally {
      establecerOcupado('')
    }
  }

  const esAdminDePrueba =sesion?.user.app_metadata.debug_admin === true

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
    // Hay sesión pero todavía no llegó el nombre.
    cargandoCuenta: perfil.isLoading,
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
    manejarEliminarCuenta,
  }
}
