import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { PaginaAcceso, PaginaModalidad } from '@/features/acceso'
import { useContextoApp } from '../contextoApp'
import {
  guardarInvitacionPendiente,
  leerInvitacionPendiente,
  leerUltimaRuta,
} from '../navegacionGuardada'

/** `/ingresar`: entrar, crear cuenta o recuperar la clave. Con sesión, sigue. */
export function RutaIngreso() {
  const { acceso } = useContextoApp()

  if (acceso.sesion) return <Navigate to="/" replace />

  return (
    <PaginaAcceso
      modo={acceso.modoAcceso}
      correo={acceso.correo}
      clave={acceso.clave}
      nombreCompleto={acceso.fullNameInput}
      ocupado={acceso.ocupado === 'auth'}
      error={acceso.error}
      aviso={acceso.aviso}
      enlaceEnviadoA={acceso.enlaceEnviadoA}
      reenvioEn={acceso.reenvioEn}
      alCambiarModo={acceso.establecerModoAcceso}
      alCambiarCorreo={acceso.establecerCorreo}
      alCambiarClave={acceso.establecerClave}
      alCambiarNombreCompleto={acceso.establecerNombreCompleto}
      alIngresarConGoogle={() => void acceso.manejarGoogle()}
      alEnviarEnlaceIngreso={(evento) => void acceso.manejarEnlaceIngreso(evento)}
      alReenviarEnlaceIngreso={() => void acceso.manejarReenviarEnlaceIngreso()}
      alIniciarSesion={(evento) => void acceso.manejarIniciarSesion(evento)}
      alCrearCuenta={(evento) => void acceso.manejarCrearCuenta(evento)}
      alRecuperar={(evento) => void acceso.manejarRecuperar(evento)}
    />
  )
}

/**
 * `/`: lleva a donde quedó la persona la última vez en este dispositivo o, si
 * abrió un enlace de invitación, al menú para sumarse.
 */
export function RutaInicio() {
  const { acceso } = useContextoApp()
  const destino = leerInvitacionPendiente()
    ? '/trabajos'
    : leerUltimaRuta(acceso.sesion?.user.id)
  return <Navigate to={destino} replace />
}

/**
 * `/unirse/:codigo`: guarda el código y sigue al menú de trabajos. Si falta
 * ingresar o elegir la modalidad, las guardas piden eso primero.
 */
export function RutaInvitacion() {
  const { codigo = '' } = useParams()
  const navegar = useNavigate()

  useEffect(() => {
    const limpio = codigo.trim().toUpperCase()
    if (limpio) guardarInvitacionPendiente(limpio)
    void navegar('/trabajos', { replace: true })
  }, [codigo, navegar])

  return null
}

/** `/modalidad`: elegir si se entra como observador, carrero o admin de prueba. */
export function RutaModalidad() {
  const { acceso, trabajos, cargas, elegirModalidad, limpiarAvisos, cerrarSesion } = useContextoApp()
  const navegar = useNavigate()
  return (
    <PaginaModalidad
      nombreBienvenida={acceso.nombreBienvenida}
      esAdminDePrueba={acceso.esAdminDePrueba}
      ocupado={acceso.ocupado === 'signout'}
      error={acceso.error || trabajos.error}
      aviso={acceso.aviso || trabajos.aviso || cargas.aviso}
      alElegirModalidad={elegirModalidad}
      alAbrirCuenta={() => {
        limpiarAvisos()
        void navegar('/cuenta')
      }}
      alCerrarSesion={cerrarSesion}
    />
  )
}
