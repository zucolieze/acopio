import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { Panel } from '@/shared/ui/Panel'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import type { RolIntegrante } from '@/shared/types/dominio'
import {
  PaginaAcceso,
  PaginaModalidad,
  PaginaNombrePerfil,
  PaginaCambioClave,
  useAcceso,
} from '@/features/acceso'
import { useTrabajos, PaginaTrabajos } from '@/features/trabajos'
import { PaginaTablero, etiquetasDestino, useCargas } from '@/features/cargas'
import type { Pestana } from '@/features/cargas'
import type { AppScreen, WorkMode } from '@/shared/types/aplicacion'
import { mensajeDeError } from '@/shared/utils/errores'
import { borrarGuardados, leerGuardado, guardar } from '@/shared/utils/almacenamiento'
import { esPatenteArgentina, esPatenteValida, normalizarPatente } from '@/shared/utils/patentes'

type SavedNavigation = {
  userId: string
  screen: AppScreen
  selectedMode: WorkMode | null
  adminMode: 'observador' | 'carrero'
  activeGroupId: string
}

function roleForMode(mode: WorkMode, isDebugAdmin: boolean): RolIntegrante {
  if (isDebugAdmin || mode === 'admin') return 'admin'
  return mode === 'carrero' ? 'carrero' : 'observador'
}

export default function AppController() {
  const auth = useAcceso()
  const groups = useTrabajos(auth.cliente, auth.sesion?.user.id)
  const [screen, setScreen] = useState<AppScreen>('login')
  const [selectedMode, setSelectedMode] = useState<WorkMode | null>(null)
  const [adminMode, setAdminMode] = useState<'observador' | 'carrero'>('observador')
  const [activeGroupId, setActiveGroupId] = useState('')
  const [menuAction, setMenuAction] = useState<'crear' | 'elegir' | 'sumarme' | null>(null)
  const [menuGroupId, setMenuGroupId] = useState('')
  const [groupName, setGroupName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [appError, setAppError] = useState('')
  const [appNotice, setAppNotice] = useState('')

  // Trabajos donde la persona es carrero: de ahí salen los destinos fijados.
  const pinnedFromGroupKey = groups.miembros
    .filter(
      (membership) =>
        !membership.archivado &&
        (membership.rol === 'carrero' ||
          (membership.rol === 'admin' && auth.esAdminDePrueba)),
    )
    .map((membership) => membership.trabajoId)
    .sort()
    .join(',')
  const groupNames = useMemo(
    () =>
      Object.fromEntries(
        groups.miembros.map((membership) => [membership.trabajoId, membership.nombreTrabajo]),
      ),
    [groups.miembros],
  )

  const loads = useCargas(
    auth.cliente,
    screen === 'trabajo' ? activeGroupId : '',
    auth.sesion?.user.id,
    pinnedFromGroupKey,
  )
  const selectedMembership = groups.miembros.find(
    (membership) => membership.trabajoId === activeGroupId,
  )
  const isAdminWork =
    auth.esAdminDePrueba && selectedMembership?.rol === 'admin'
  const isProvider =
    (selectedMembership?.rol === 'carrero' && selectedMode !== 'observador') ||
    (isAdminWork && adminMode === 'carrero')

  // El botón "atrás" del celular vuelve a la vista anterior (pantalla y
  // pestaña) en lugar de cerrar la app.
  const navigatingBack = useRef(false)
  const setTabRef = useRef(loads.establecerPestana)
  setTabRef.current = loads.establecerPestana
  const historyTab = screen === 'trabajo' ? loads.pestana : null

  useEffect(() => {
    if (screen === 'login') return
    const state = { acopio: true, screen, activeGroupId, tab: historyTab }
    if (navigatingBack.current) {
      navigatingBack.current = false
      window.history.replaceState(state, '')
      return
    }
    const current = window.history.state as typeof state | null
    if (!current?.acopio) {
      window.history.replaceState(state, '')
    } else if (
      current.screen !== screen ||
      current.activeGroupId !== activeGroupId ||
      current.tab !== historyTab
    ) {
      window.history.pushState(state, '')
    }
  }, [activeGroupId, historyTab, screen])

  useEffect(() => {
    function handleBack(event: PopStateEvent) {
      const state = event.state as {
        acopio?: boolean
        screen: AppScreen
        activeGroupId: string
        tab: Pestana | null
      } | null
      if (!state?.acopio || state.screen === 'login') return
      navigatingBack.current = true
      setScreen(state.screen)
      setActiveGroupId(state.activeGroupId)
      setMenuAction(null)
      if (state.tab) setTabRef.current(state.tab)
    }
    window.addEventListener('popstate', handleBack)
    return () => window.removeEventListener('popstate', handleBack)
  }, [])

  function clearNotices() {
    setAppNotice('')
    auth.establecerAviso('')
    groups.establecerAviso('')
    loads.establecerAviso('')
  }

  useEffect(() => {
    if (auth.sesion) {
      if (screen === 'login') {
        const saved = leerGuardado<SavedNavigation>('navegacion')
        const restore =
          saved?.userId === auth.sesion.user.id && saved.screen !== 'login'
            ? saved
            : null
        setScreen(restore?.screen ?? 'modalidad')
        setSelectedMode(restore?.selectedMode ?? null)
        setAdminMode(restore?.adminMode ?? 'observador')
        setActiveGroupId(restore?.activeGroupId ?? '')
        setAppError('')
        setAppNotice('')
      }
    } else {
      setScreen('login')
      setSelectedMode(null)
      setActiveGroupId('')
      setMenuAction(null)
      setAppNotice('')
    }
  }, [auth.sesion, screen])

  const { establecerAviso: setAuthNotice } = auth
  const { establecerAviso: setGroupsNotice } = groups
  const { establecerAviso: setLoadsNotice } = loads
  const sessionUserId = auth.sesion?.user.id

  useEffect(() => {
    setAppError('')
    setAppNotice('')
    setAuthNotice('')
    setGroupsNotice('')
    setLoadsNotice('')
  }, [sessionUserId, setAuthNotice, setGroupsNotice, setLoadsNotice])

  useEffect(() => {
    const userId = auth.sesion?.user.id
    if (!userId || screen === 'login') return
    guardar('navegacion', {
      userId,
      screen,
      selectedMode,
      adminMode,
      activeGroupId,
    } satisfies SavedNavigation)
  }, [activeGroupId, adminMode, auth.sesion?.user.id, screen, selectedMode])

  useEffect(() => {
    if (groups.miembros.length === 0) return
    const activeMemberships = groups.miembros.filter((membership) => !membership.archivado)
    setMenuGroupId((current) =>
      activeMemberships.some((membership) => membership.trabajoId === current)
        ? current
        : (activeMemberships[0]?.trabajoId ?? ''),
    )
    setActiveGroupId((current) =>
      groups.miembros.some((membership) => membership.trabajoId === current)
        ? current
        : (groups.miembros[0]?.trabajoId ?? ''),
    )
  }, [groups.miembros])

  function handleChooseMode(mode: WorkMode) {
    clearNotices()
    setSelectedMode(mode)
    setAdminMode(mode === 'carrero' ? 'carrero' : 'observador')
    setMenuAction(null)
    setMenuGroupId(groups.miembros.find((membership) => !membership.archivado)?.trabajoId ?? '')
    setScreen('menu')
    setAppError('')
    setAppNotice('')
  }

  function handleEnterGroup() {
    if (!groups.miembros.some((membership) => membership.trabajoId === menuGroupId)) {
      setAppError('Elegí un trabajo en el que ya participás.')
      return
    }
    clearNotices()
    setActiveGroupId(menuGroupId)
    setScreen('trabajo')
    setMenuAction(null)
    loads.establecerPestana('activos')
    setAppError('')
    setAppNotice('')
  }

  async function handleCreateGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedMode || selectedMode === 'observador' || !auth.sesion) return
    clearNotices()
    const groupId = await groups.crear(
      groupName.trim(),
      roleForMode(selectedMode, auth.esAdminDePrueba),
    )
    if (!groupId) return
    groups.establecerAviso('')
    setAppNotice('Trabajo creado. Ya podés compartir el código de invitación.')
    setGroupName('')
    setActiveGroupId(groupId)
    setMenuAction(null)
    setScreen('trabajo')
    guardar(`tab:${groupId}`, 'nuevo')
  }

  async function handleJoinGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedMode) return
    clearNotices()
    const groupId = await groups.unirse(
      inviteCode.trim().toUpperCase(),
      roleForMode(selectedMode, auth.esAdminDePrueba),
    )
    if (!groupId) return
    groups.establecerAviso('')
    setAppNotice('Te sumaste al trabajo.')
    setInviteCode('')
    setActiveGroupId(groupId)
    setMenuAction(null)
    setScreen('trabajo')
  }

  function handleCloseDestination(
    destination: Parameters<typeof loads.cerrar>[0],
    humidity: string,
  ) {
    if (
      window.confirm(
        `¿Cerrar ${etiquetasDestino[destination.tipo]} ${destination.nombre}? Ya no se podrán cargar más kilos.`,
      )
    ) {
      void loads.cerrar(destination, humidity)
    }
  }

  function handleDeleteDestination(destination: Parameters<typeof loads.eliminarDestino>[0]) {
    if (
      window.confirm(
        `¿Eliminar ${etiquetasDestino[destination.tipo]} ${destination.nombre}? El dato se ocultará del trabajo, pero quedará guardado.`,
      )
    ) {
      void loads.eliminarDestino(destination)
    }
  }

  function handleDeleteLoad(load: Parameters<typeof loads.eliminarDescarga>[0]) {
    if (
      window.confirm(
        `¿Eliminar la descarga de ${load.kilos.toLocaleString('es-AR')} kg? La eliminación quedará auditada.`,
      )
    ) {
      void loads.eliminarDescarga(load)
    }
  }

  function handleDeleteLot(lot: Parameters<typeof loads.eliminarLote>[0]) {
    if (window.confirm(`¿Eliminar el lote ${lot.nombre}? Se conservarán sus destinos en el historial.`)) {
      void loads.eliminarLote(lot)
    }
  }

  async function handleDeleteGroup() {
    if (!selectedMembership) return
    if (
      !window.confirm(
        `¿Eliminar el trabajo ${selectedMembership.nombreTrabajo}? Ya no aparecerá en el menú, pero se conservará el historial.`,
      )
    ) {
      return
    }
    const removed = await groups.eliminar(selectedMembership.trabajoId)
    if (removed) {
      setScreen('menu')
      setActiveGroupId('')
      setAppNotice('')
    }
  }

  async function handleArchiveGroup() {
    if (!selectedMembership) return
    if (
      !window.confirm(
        `¿Archivar el trabajo ${selectedMembership.nombreTrabajo}? Deja de aparecer en la lista, pero lo podés recuperar desde "Entrar a un trabajo".`,
      )
    ) {
      return
    }
    const archived = await groups.archivar(selectedMembership.trabajoId, true)
    if (archived) {
      setScreen('menu')
      setActiveGroupId('')
      setAppNotice('')
    }
  }

  async function handleCopyInviteCode() {
    if (!selectedMembership) return
    try {
      await navigator.clipboard.writeText(selectedMembership.codigoInvitacion)
      loads.establecerAviso('Código copiado. Compartilo con quien necesite sumarse.')
      loads.setError('')
    } catch (copyError) {
      loads.setError(mensajeDeError(copyError))
    }
  }

  function handleSignOut() {
    clearNotices()
    borrarGuardados()
    void auth.manejarCerrarSesion()
  }

  if (auth.errorConfiguracion) {
    return (
      <PaginaCentrada>
        <Marca soloIcono />
        <Panel>
          <h1>Falta conectar la base</h1>
          <p>{auth.errorConfiguracion}</p>
          <TextoSuave>
            Revisá el archivo <code>.env.local</code> dentro de
            <code> seguimiento-acopio/</code>.
          </TextoSuave>
        </Panel>
      </PaginaCentrada>
    )
  }

  if (auth.iniciando || !auth.cliente) {
    return (
      <PaginaCentrada>
        <Marca soloIcono />
        <p role="status">Cargando Acopio…</p>
      </PaginaCentrada>
    )
  }

  if (!auth.sesion) {
    return (
      <PaginaAcceso
        modo={auth.modoAcceso}
        correo={auth.correo}
        clave={auth.clave}
        nombreCompleto={auth.fullNameInput}
        ocupado={auth.ocupado === 'auth'}
        error={auth.error}
        aviso={auth.aviso}
        enlaceEnviadoA={auth.enlaceEnviadoA}
        reenvioEn={auth.reenvioEn}
        alCambiarModo={auth.establecerModoAcceso}
        alCambiarCorreo={auth.establecerCorreo}
        alCambiarClave={auth.establecerClave}
        alCambiarNombreCompleto={auth.establecerNombreCompleto}
        alIngresarConGoogle={() => void auth.manejarGoogle()}
        alEnviarEnlaceIngreso={(event) => void auth.manejarEnlaceIngreso(event)}
        alReenviarEnlaceIngreso={() => void auth.manejarReenviarEnlaceIngreso()}
        alIniciarSesion={(event) => void auth.manejarIniciarSesion(event)}
        alCrearCuenta={(event) => void auth.manejarCrearCuenta(event)}
        alRecuperar={(event) => void auth.manejarRecuperar(event)}
      />
    )
  }

  if (auth.recuperando) {
    return (
      <PaginaCambioClave
        ocupado={auth.ocupado === 'auth'}
        error={auth.error}
        alEnviar={(value) => void auth.manejarCambiarClave(value)}
      />
    )
  }

  if (auth.necesitaNombre && !auth.cargandoCuenta) {
    return (
      <PaginaNombrePerfil
        ocupado={auth.ocupado === 'auth'}
        error={auth.error}
        alEnviar={(value) => void auth.manejarGuardarNombre(value)}
      />
    )
  }

  if (
    (auth.cargandoCuenta || groups.cargando) &&
    groups.miembros.length === 0
  ) {
    return (
      <PaginaCentrada>
        <Marca soloIcono />
        <p role="status">Cargando tus trabajos…</p>
        <Avisos error={auth.error || groups.error} aviso={auth.aviso || groups.aviso} />
      </PaginaCentrada>
    )
  }

  if (screen === 'modalidad') {
    return (
      <PaginaModalidad
        nombreBienvenida={auth.nombreBienvenida}
        esAdminDePrueba={auth.esAdminDePrueba}
        ocupado={auth.ocupado === 'signout'}
        error={auth.error || groups.error}
        aviso={auth.aviso || groups.aviso || loads.aviso}
        alElegirModalidad={handleChooseMode}
        alCerrarSesion={handleSignOut}
      />
    )
  }

  if (screen === 'menu' || !selectedMembership) {
    return (
      <PaginaTrabajos
        modalidad={selectedMode}
        accion={menuAction}
        miembros={groups.miembros}
        trabajoElegidoId={menuGroupId}
        nombreTrabajo={groupName}
        codigoInvitacion={inviteCode}
        ocupado={groups.ocupado || auth.ocupado === 'signout'}
        error={appError || groups.error || auth.error}
        aviso={appNotice || groups.aviso || auth.aviso || loads.aviso}
        alCambiarAccion={(action) => {
          clearNotices()
          setMenuAction(action)
          setAppError('')
        }}
        alCambiarTrabajoElegido={(groupId) => {
          clearNotices()
          setMenuGroupId(groupId)
        }}
        alCambiarNombreTrabajo={setGroupName}
        alCambiarCodigoInvitacion={setInviteCode}
        alCrear={(event) => void handleCreateGroup(event)}
        alUnirse={(event) => void handleJoinGroup(event)}
        alEntrar={handleEnterGroup}
        alDesarchivar={(groupId) => {
          clearNotices()
          void groups.archivar(groupId, false).then((ok) => {
            if (ok) setMenuGroupId(groupId)
          })
        }}
        alCambiarModalidad={() => {
          clearNotices()
          setScreen('modalidad')
        }}
        alCerrarSesion={handleSignOut}
      />
    )
  }

  return (
    <PaginaTablero
      miembro={selectedMembership}
      miembros={groups.miembros}
      nombresTrabajos={groupNames}
      lotesPorId={loads.lotesPorId}
      camposPorId={loads.camposPorId}
      alArchivarTrabajo={() => void handleArchiveGroup()}
      alAlternarFijado={(destination, pinned) => void loads.establecerFijado(destination, pinned)}
      nombreCompleto={auth.nombreCompleto}
      destinosActivos={loads.destinosActivos}
      destinosCerrados={loads.destinosCerrados}
      descargasPorDestino={loads.descargasPorDestino}
      nombresPerfiles={loads.nombresPerfiles}
      kilosTotales={loads.kilosTotales}
      pestana={loads.pestana}
      tipoDestino={loads.tipoDestino}
      nombreDestino={loads.nombreDestino}
      kilosDescarga={loads.kilosDescarga}
      historialExpandido={loads.historialExpandido}
      destinosEliminados={loads.destinosEliminados}
      campos={loads.campos}
      lotes={loads.lotes}
      integrantesTrabajo={loads.integrantesTrabajo}
      loteActivoId={loads.loteActivoId}
      nombreLoteNuevo={loads.nombreLoteNuevo}
      cerealLoteNuevo={loads.cerealLoteNuevo}
      bitacora={loads.bitacora}
      capacidadCamion={loads.capacidadCamion}
      humedadInicial={loads.humedadInicial}
      humedadCierre={loads.humedadCierre}
      ocupado={
        groups.ocupado
          ? 'group'
          : loads.ocupado || (auth.ocupado === 'signout' ? 'signout' : '')
      }
      cargando={loads.cargando}
      error={loads.error || groups.error || auth.error}
      aviso={appNotice || loads.aviso || groups.aviso || auth.aviso}
      enVivo={loads.enVivo}
      esCarrero={Boolean(isProvider)}
      modoAdmin={adminMode}
      esAdminDePrueba={auth.esAdminDePrueba}
      alCambiarTrabajo={(groupId) => {
        clearNotices()
        setActiveGroupId(groupId)
        loads.establecerPestana('activos')
      }}
      alVolverAlMenu={() => {
        clearNotices()
        setScreen('menu')
        setMenuAction(null)
        setAppError('')
        setAppNotice('')
      }}
      alCerrarSesion={handleSignOut}
      alAlternarModoAdmin={() => {
        clearNotices()
        setAdminMode((current) =>
          current === 'observador' ? 'carrero' : 'observador',
        )
      }}
      alCopiarCodigoInvitacion={() => void handleCopyInviteCode()}
      alCambiarLoteActivo={loads.elegirLote}
      alCambiarNombreLoteNuevo={loads.establecerNombreLoteNuevo}
      alCambiarCerealLoteNuevo={loads.establecerCerealLoteNuevo}
      alCrearLote={() => void loads.crearLote()}
      alRenombrarLote={(lot, name) => void loads.editarLote(lot, name)}
      alActualizarLote={(lot, changes) => void loads.actualizarDatosLote(lot, changes)}
      alEliminarLote={handleDeleteLot}
      alRenombrarTrabajo={(name) => {
        if (selectedMembership) void groups.renombrar(selectedMembership.trabajoId, name)
      }}
      alEliminarTrabajo={() => void handleDeleteGroup()}
      alCambiarPestana={(tab) => {
        clearNotices()
        loads.establecerPestana(tab)
        loads.setError('')
        loads.establecerAviso('')
      }}
      alCambiarTipoDestino={loads.establecerTipoDestino}
      alCambiarNombreDestino={loads.establecerNombreDestino}
      alCambiarCapacidadCamion={loads.establecerCapacidadCamion}
      alCambiarHumedadInicial={loads.establecerHumedadInicial}
      alCrearDestino={(type, name, capacity, humidity) => {
        const plate = normalizarPatente(name)
        if (
          type === 'camion' &&
          esPatenteValida(plate) &&
          !esPatenteArgentina(plate) &&
          !window.confirm(
            `La patente ${plate} no tiene el formato argentino (ABC123 o AA123BB). ¿Es de otro país y la querés guardar así?`,
          )
        ) {
          return
        }
        void loads.crear(type, name, capacity, humidity)
      }}
      alCambiarKilos={(destinationId, value) =>
        loads.establecerKilosDescarga((values) => ({ ...values, [destinationId]: value }))
      }
      alAgregarDescarga={(destinationId, kilos) => void loads.agregar(destinationId, kilos)}
      alCerrarDestino={handleCloseDestination}
      alCambiarHumedadCierre={(destinationId, value) =>
        loads.establecerHumedadCierre((values) => ({ ...values, [destinationId]: value }))
      }
      alEditarDescarga={(load, kilos, date) => void loads.editarDescarga(load, kilos, date)}
      alCambiarResponsableDescarga={(load, userId) =>
        void loads.actualizarResponsableDescarga(load, userId)
      }
      alEliminarDescarga={handleDeleteLoad}
      alEditarDestino={(destination, changes) =>
        void loads.editarDestino(destination, changes)
      }
      alEliminarDestino={handleDeleteDestination}
      alRestaurarDestino={(destination) => void loads.restaurarDestino(destination)}
      alReactivarDestino={(destination, openingHumidity) =>
        void loads.reactivarDestino(destination, openingHumidity)
      }
      alAlternarHistorial={loads.establecerHistorialExpandido}
    />
  )
}
