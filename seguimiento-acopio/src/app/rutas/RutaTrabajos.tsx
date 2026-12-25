import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { PaginaTrabajos } from '@/features/trabajos'
import type { AccionMenuTrabajos } from '@/features/trabajos'
import { useContextoApp } from '../contextoApp'
import { leerInvitacionPendiente, olvidarInvitacionPendiente } from '../navegacionGuardada'
import { rolParaModalidad } from './rolParaModalidad'

/** `/trabajos`: crear un trabajo, entrar a uno o sumarse con un código. */
export function RutaTrabajos() {
  const { acceso, trabajos, cargas, modalidad, avisoApp, establecerAvisoApp, limpiarAvisos, cerrarSesion } =
    useContextoApp()
  const navegar = useNavigate()

  // Si se llegó con un enlace de invitación, se abre "Sumarme" con el código.
  const [invitacion] = useState(leerInvitacionPendiente)
  useEffect(() => {
    if (invitacion) olvidarInvitacionPendiente()
  }, [invitacion])

  const [accion, establecerAccion] = useState<AccionMenuTrabajos>(invitacion ? 'sumarme' : null)
  const [trabajoMenuId, establecerTrabajoMenuId] = useState('')
  const [nombreTrabajo, establecerNombreTrabajo] = useState('')
  const [codigoInvitacion, establecerCodigoInvitacion] = useState(invitacion)
  const [errorApp, establecerErrorApp] = useState('')

  // El trabajo elegido en "Entrar a un trabajo" siempre es uno activo.
  const miembrosActivos = trabajos.miembros.filter((miembro) => !miembro.archivado)
  const trabajoElegidoId = miembrosActivos.some((miembro) => miembro.trabajoId === trabajoMenuId)
    ? trabajoMenuId
    : (miembrosActivos[0]?.trabajoId ?? '')

  function manejarEntrarATrabajo() {
    if (!trabajos.miembros.some((miembro) => miembro.trabajoId === trabajoElegidoId)) {
      establecerErrorApp('Elegí un trabajo en el que ya participás.')
      return
    }
    limpiarAvisos()
    establecerErrorApp('')
    void navegar(`/trabajos/${trabajoElegidoId}/activos`)
  }

  async function manejarCrearTrabajo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!modalidad || modalidad === 'observador' || !acceso.sesion) return
    limpiarAvisos()
    const trabajoId = await trabajos.crear(
      nombreTrabajo.trim(),
      rolParaModalidad(modalidad, acceso.esAdminDePrueba),
    )
    if (!trabajoId) return
    trabajos.establecerAviso('')
    establecerAvisoApp('Trabajo creado. Ya podés compartir el código de invitación.')
    establecerNombreTrabajo('')
    void navegar(`/trabajos/${trabajoId}/nuevo`)
  }

  async function manejarUnirseATrabajo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!modalidad) return
    limpiarAvisos()
    const trabajoId = await trabajos.unirse(
      codigoInvitacion.trim().toUpperCase(),
      rolParaModalidad(modalidad, acceso.esAdminDePrueba),
    )
    if (!trabajoId) return
    trabajos.establecerAviso('')
    establecerAvisoApp('Te sumaste al trabajo.')
    establecerCodigoInvitacion('')
    void navegar(`/trabajos/${trabajoId}`)
  }

  return (
    <PaginaTrabajos
      modalidad={modalidad}
      accion={accion}
      miembros={trabajos.miembros}
      trabajoElegidoId={trabajoElegidoId}
      nombreTrabajo={nombreTrabajo}
      codigoInvitacion={codigoInvitacion}
      ocupado={trabajos.ocupado || acceso.ocupado === 'signout'}
      error={errorApp || trabajos.error || acceso.error}
      aviso={avisoApp || trabajos.aviso || acceso.aviso || cargas.aviso}
      alCambiarAccion={(siguiente) => {
        limpiarAvisos()
        establecerAccion(siguiente)
        establecerErrorApp('')
      }}
      alCambiarTrabajoElegido={(trabajoId) => {
        limpiarAvisos()
        establecerTrabajoMenuId(trabajoId)
      }}
      alCambiarNombreTrabajo={establecerNombreTrabajo}
      alCambiarCodigoInvitacion={establecerCodigoInvitacion}
      alCrear={(evento) => void manejarCrearTrabajo(evento)}
      alUnirse={(evento) => void manejarUnirseATrabajo(evento)}
      alEntrar={manejarEntrarATrabajo}
      alDesarchivar={(trabajoId) => {
        limpiarAvisos()
        void trabajos.archivar(trabajoId, false).then((correcto) => {
          if (correcto) establecerTrabajoMenuId(trabajoId)
        })
      }}
      alCambiarModalidad={() => {
        limpiarAvisos()
        void navegar('/modalidad')
      }}
      alAbrirReportes={() => {
        limpiarAvisos()
        void navegar('/reportes')
      }}
      alAbrirCuenta={() => {
        limpiarAvisos()
        void navegar('/cuenta')
      }}
      alCerrarSesion={cerrarSesion}
    />
  )
}
