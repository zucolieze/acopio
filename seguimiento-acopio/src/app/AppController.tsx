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
import { DashboardPage, destinationLabels, useLoads } from '@/features/loads'
import type { Tab } from '@/features/loads'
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

  const loads = useLoads(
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
  const setTabRef = useRef(loads.setTab)
  setTabRef.current = loads.setTab
  const historyTab = screen === 'trabajo' ? loads.tab : null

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
        tab: Tab | null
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
    loads.setNotice('')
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
  const { setNotice: setLoadsNotice } = loads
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
    loads.setTab('activos')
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
    destination: Parameters<typeof loads.close>[0],
    humidity: string,
  ) {
    if (
      window.confirm(
        `¿Cerrar ${destinationLabels[destination.tipo]} ${destination.nombre}? Ya no se podrán cargar más kilos.`,
      )
    ) {
      void loads.close(destination, humidity)
    }
  }

  function handleDeleteDestination(destination: Parameters<typeof loads.deleteDestination>[0]) {
    if (
      window.confirm(
        `¿Eliminar ${destinationLabels[destination.tipo]} ${destination.nombre}? El dato se ocultará del trabajo, pero quedará guardado.`,
      )
    ) {
      void loads.deleteDestination(destination)
    }
  }

  function handleDeleteLoad(load: Parameters<typeof loads.deleteLoad>[0]) {
    if (
      window.confirm(
        `¿Eliminar la descarga de ${load.kilos.toLocaleString('es-AR')} kg? La eliminación quedará auditada.`,
      )
    ) {
      void loads.deleteLoad(load)
    }
  }

  function handleDeleteLot(lot: Parameters<typeof loads.deleteLot>[0]) {
    if (window.confirm(`¿Eliminar el lote ${lot.nombre}? Se conservarán sus destinos en el historial.`)) {
      void loads.deleteLot(lot)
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
      loads.setNotice('Código copiado. Compartilo con quien necesite sumarse.')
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
        aviso={auth.aviso || groups.aviso || loads.notice}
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
        aviso={appNotice || groups.aviso || auth.aviso || loads.notice}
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
    <DashboardPage
      membership={selectedMembership}
      memberships={groups.miembros}
      groupNames={groupNames}
      lotsById={loads.lotsById}
      fieldsById={loads.fieldsById}
      onArchiveGroup={() => void handleArchiveGroup()}
      onTogglePinned={(destination, pinned) => void loads.setPinned(destination, pinned)}
      fullName={auth.nombreCompleto}
      activeDestinations={loads.activeDestinations}
      closedDestinations={loads.closedDestinations}
      loadsByDestination={loads.loadsByDestination}
      profileNames={loads.profileNames}
      totalKilos={loads.totalKilos}
      tab={loads.tab}
      destinationType={loads.destinationType}
      destinationName={loads.destinationName}
      loadKilos={loads.loadKilos}
      expandedHistory={loads.expandedHistory}
      deletedDestinations={loads.deletedDestinations}
      fields={loads.fields}
      lots={loads.lots}
      workMembers={loads.workMembers}
      activeLotId={loads.activeLotId}
      newLotName={loads.newLotName}
      newLotCereal={loads.newLotCereal}
      audits={loads.audits}
      truckCapacity={loads.truckCapacity}
      openingHumidity={loads.openingHumidity}
      closingHumidity={loads.closingHumidity}
      busy={
        groups.ocupado
          ? 'group'
          : loads.busy || (auth.ocupado === 'signout' ? 'signout' : '')
      }
      loading={loads.loading}
      error={loads.error || groups.error || auth.error}
      notice={appNotice || loads.notice || groups.aviso || auth.aviso}
      live={loads.live}
      isProvider={Boolean(isProvider)}
      adminMode={adminMode}
      isDebugAdmin={auth.esAdminDePrueba}
      onGroupChange={(groupId) => {
        clearNotices()
        setActiveGroupId(groupId)
        loads.setTab('activos')
      }}
      onReturnToMenu={() => {
        clearNotices()
        setScreen('menu')
        setMenuAction(null)
        setAppError('')
        setAppNotice('')
      }}
      onSignOut={handleSignOut}
      onAdminModeToggle={() => {
        clearNotices()
        setAdminMode((current) =>
          current === 'observador' ? 'carrero' : 'observador',
        )
      }}
      onCopyInviteCode={() => void handleCopyInviteCode()}
      onActiveLotChange={loads.selectLot}
      onNewLotNameChange={loads.setNewLotName}
      onNewLotCerealChange={loads.setNewLotCereal}
      onCreateLot={() => void loads.createLot()}
      onRenameLot={(lot, name) => void loads.editLot(lot, name)}
      onUpdateLot={(lot, changes) => void loads.updateLotDetails(lot, changes)}
      onDeleteLot={handleDeleteLot}
      onRenameGroup={(name) => {
        if (selectedMembership) void groups.renombrar(selectedMembership.trabajoId, name)
      }}
      onDeleteGroup={() => void handleDeleteGroup()}
      onTabChange={(tab) => {
        clearNotices()
        loads.setTab(tab)
        loads.setError('')
        loads.setNotice('')
      }}
      onDestinationTypeChange={loads.setDestinationType}
      onDestinationNameChange={loads.setDestinationName}
      onTruckCapacityChange={loads.setTruckCapacity}
      onOpeningHumidityChange={loads.setOpeningHumidity}
      onCreateDestination={(type, name, capacity, humidity) => {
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
        void loads.create(type, name, capacity, humidity)
      }}
      onKilosChange={(destinationId, value) =>
        loads.setLoadKilos((values) => ({ ...values, [destinationId]: value }))
      }
      onAddLoad={(destinationId, kilos) => void loads.add(destinationId, kilos)}
      onCloseDestination={handleCloseDestination}
      onClosingHumidityChange={(destinationId, value) =>
        loads.setClosingHumidity((values) => ({ ...values, [destinationId]: value }))
      }
      onEditLoad={(load, kilos, date) => void loads.editLoad(load, kilos, date)}
      onChangeLoadAuthor={(load, userId) =>
        void loads.updateLoadOwner(load, userId)
      }
      onDeleteLoad={handleDeleteLoad}
      onEditDestination={(destination, changes) =>
        void loads.editDestination(destination, changes)
      }
      onDeleteDestination={handleDeleteDestination}
      onRestoreDestination={(destination) => void loads.restoreDestination(destination)}
      onReopenDestination={(destination, openingHumidity) =>
        void loads.reopenDestination(destination, openingHumidity)
      }
      onHistoryToggle={loads.setExpandedHistory}
    />
  )
}
