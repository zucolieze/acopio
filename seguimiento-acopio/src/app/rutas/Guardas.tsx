import { Navigate, Outlet } from 'react-router'
import { Avisos } from '@/shared/ui/Aviso'
import { Marca } from '@/shared/ui/Marca'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { PaginaCambioClave, PaginaNombrePerfil } from '@/features/acceso'
import { useContextoApp } from '../contextoApp'

/**
 * Rutas que necesitan sesión. Sin sesión, al ingreso. Antes de mostrar la
 * ruta pide lo que falte de la cuenta (cambiar la clave al volver de un enlace
 * de recuperación, o el nombre) y espera a que carguen los trabajos.
 */
export function RequiereSesion() {
  const { acceso, trabajos } = useContextoApp()

  if (!acceso.sesion) return <Navigate to="/ingresar" replace />

  if (acceso.recuperando) {
    return (
      <PaginaCambioClave
        ocupado={acceso.ocupado === 'auth'}
        error={acceso.error}
        alEnviar={(valor) => void acceso.manejarCambiarClave(valor)}
      />
    )
  }

  if (acceso.necesitaNombre && !acceso.cargandoCuenta) {
    return (
      <PaginaNombrePerfil
        ocupado={acceso.ocupado === 'auth'}
        error={acceso.error}
        alEnviar={(valor) => void acceso.manejarGuardarNombre(valor)}
      />
    )
  }

  if (
    !trabajos.listo ||
    ((acceso.cargandoCuenta || trabajos.cargando) && trabajos.miembros.length === 0)
  ) {
    return (
      <PaginaCentrada>
        <Marca soloIcono />
        <p role="status">Cargando tus trabajos…</p>
        <Avisos error={acceso.error || trabajos.error} aviso={acceso.aviso || trabajos.aviso} />
      </PaginaCentrada>
    )
  }

  return <Outlet />
}

/** Rutas que necesitan una modalidad elegida. Sin modalidad, a elegirla. */
export function RequiereModalidad() {
  const { modalidad } = useContextoApp()
  if (!modalidad) return <Navigate to="/modalidad" replace />
  return <Outlet />
}
