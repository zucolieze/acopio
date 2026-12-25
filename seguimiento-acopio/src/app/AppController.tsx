import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { MemberRole } from '../lib/database.types'
import { Brand } from '../components/ui/Brand'
import { Feedback } from '../components/ui/Feedback'
import {
  AuthPage,
  ModeSelectionPage,
  ProfileNamePage,
  ResetPasswordPage,
  useAuth,
} from '../features/auth'
import { useGroups, WorkMenuPage } from '../features/groups'
import { DashboardPage, destinationLabels, useLoads } from '../features/loads'
import type { Tab } from '../features/loads'
import type { AppScreen, WorkMode } from '../types/app'
import { messageFromError } from '../utils/errors'
import { clearStored, readStored, writeStored } from '../utils/storage'
import { isArgentinePlate, isValidPlate, normalizePlate } from '../utils/plates'

type SavedNavigation = {
  userId: string
  screen: AppScreen
  selectedMode: WorkMode | null
  adminMode: 'observador' | 'carrero'
  activeGroupId: string
}

function roleForMode(mode: WorkMode, isDebugAdmin: boolean): MemberRole {
  if (isDebugAdmin || mode === 'admin') return 'admin'
  return mode === 'carrero' ? 'proveedor' : 'cliente'
}

export default function AppController() {
  const auth = useAuth()
  const groups = useGroups(auth.client, auth.session?.user.id)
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
  const pinnedFromGroupKey = groups.memberships
    .filter(
      (membership) =>
        !membership.archived &&
        (membership.role === 'proveedor' ||
          (membership.role === 'admin' && auth.isDebugAdmin)),
    )
    .map((membership) => membership.groupId)
    .sort()
    .join(',')
  const groupNames = useMemo(
    () =>
      Object.fromEntries(
        groups.memberships.map((membership) => [membership.groupId, membership.groupName]),
      ),
    [groups.memberships],
  )

  const loads = useLoads(
    auth.client,
    screen === 'trabajo' ? activeGroupId : '',
    auth.session?.user.id,
    pinnedFromGroupKey,
  )
  const selectedMembership = groups.memberships.find(
    (membership) => membership.groupId === activeGroupId,
  )
  const isAdminWork =
    auth.isDebugAdmin && selectedMembership?.role === 'admin'
  const isProvider =
    (selectedMembership?.role === 'proveedor' && selectedMode !== 'observador') ||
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
    auth.setNotice('')
    groups.setNotice('')
    loads.setNotice('')
  }

  useEffect(() => {
    if (auth.session) {
      if (screen === 'login') {
        const saved = readStored<SavedNavigation>('navegacion')
        const restore =
          saved?.userId === auth.session.user.id && saved.screen !== 'login'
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
  }, [auth.session, screen])

  useEffect(() => {
    setAppError('')
    setAppNotice('')
    auth.setNotice('')
    groups.setNotice('')
    loads.setNotice('')
  }, [auth.session?.user.id])

  useEffect(() => {
    const userId = auth.session?.user.id
    if (!userId || screen === 'login') return
    writeStored('navegacion', {
      userId,
      screen,
      selectedMode,
      adminMode,
      activeGroupId,
    } satisfies SavedNavigation)
  }, [activeGroupId, adminMode, auth.session?.user.id, screen, selectedMode])

  useEffect(() => {
    if (groups.memberships.length === 0) return
    const activeMemberships = groups.memberships.filter((membership) => !membership.archived)
    setMenuGroupId((current) =>
      activeMemberships.some((membership) => membership.groupId === current)
        ? current
        : (activeMemberships[0]?.groupId ?? ''),
    )
    setActiveGroupId((current) =>
      groups.memberships.some((membership) => membership.groupId === current)
        ? current
        : (groups.memberships[0]?.groupId ?? ''),
    )
  }, [groups.memberships])

  function handleChooseMode(mode: WorkMode) {
    clearNotices()
    setSelectedMode(mode)
    setAdminMode(mode === 'carrero' ? 'carrero' : 'observador')
    setMenuAction(null)
    setMenuGroupId(groups.memberships.find((membership) => !membership.archived)?.groupId ?? '')
    setScreen('menu')
    setAppError('')
    setAppNotice('')
  }

  function handleEnterGroup() {
    if (!groups.memberships.some((membership) => membership.groupId === menuGroupId)) {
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
    if (!selectedMode || selectedMode === 'observador' || !auth.session) return
    clearNotices()
    const groupId = await groups.create(
      groupName.trim(),
      roleForMode(selectedMode, auth.isDebugAdmin),
    )
    if (!groupId) return
    groups.setNotice('')
    setAppNotice('Trabajo creado. Ya podés compartir el código de invitación.')
    setGroupName('')
    setActiveGroupId(groupId)
    setMenuAction(null)
    setScreen('trabajo')
    writeStored(`tab:${groupId}`, 'nuevo')
  }

  async function handleJoinGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedMode) return
    clearNotices()
    const groupId = await groups.join(
      inviteCode.trim().toUpperCase(),
      roleForMode(selectedMode, auth.isDebugAdmin),
    )
    if (!groupId) return
    groups.setNotice('')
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
        `¿Cerrar ${destinationLabels[destination.destination_type]} ${destination.name}? Ya no se podrán cargar más kilos.`,
      )
    ) {
      void loads.close(destination, humidity)
    }
  }

  function handleDeleteDestination(destination: Parameters<typeof loads.deleteDestination>[0]) {
    if (
      window.confirm(
        `¿Eliminar ${destinationLabels[destination.destination_type]} ${destination.name}? El dato se ocultará del trabajo, pero quedará guardado.`,
      )
    ) {
      void loads.deleteDestination(destination)
    }
  }

  function handleDeleteLoad(load: Parameters<typeof loads.deleteLoad>[0]) {
    if (
      window.confirm(
        `¿Eliminar la pesada de ${load.kg.toLocaleString('es-AR')} kg? La eliminación quedará auditada.`,
      )
    ) {
      void loads.deleteLoad(load)
    }
  }

  function handleDeleteLot(lot: Parameters<typeof loads.deleteLot>[0]) {
    if (window.confirm(`¿Eliminar el lote ${lot.name}? Se conservarán sus destinos en el historial.`)) {
      void loads.deleteLot(lot)
    }
  }

  async function handleDeleteGroup() {
    if (!selectedMembership) return
    if (
      !window.confirm(
        `¿Eliminar el trabajo ${selectedMembership.groupName}? Ya no aparecerá en el menú, pero se conservará el historial.`,
      )
    ) {
      return
    }
    const removed = await groups.remove(selectedMembership.groupId)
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
        `¿Archivar el trabajo ${selectedMembership.groupName}? Deja de aparecer en la lista, pero lo podés recuperar desde "Entrar a un trabajo".`,
      )
    ) {
      return
    }
    const archived = await groups.archive(selectedMembership.groupId, true)
    if (archived) {
      setScreen('menu')
      setActiveGroupId('')
      setAppNotice('')
    }
  }

  async function handleCopyInviteCode() {
    if (!selectedMembership) return
    try {
      await navigator.clipboard.writeText(selectedMembership.inviteCode)
      loads.setNotice('Código copiado. Compartilo con quien necesite sumarse.')
      loads.setError('')
    } catch (copyError) {
      loads.setError(messageFromError(copyError))
    }
  }

  function handleSignOut() {
    clearNotices()
    clearStored()
    void auth.handleSignOut()
  }

  if (auth.configurationError) {
    return (
      <main className="center-page">
        <Brand iconOnly />
        <section className="panel">
          <h1>Falta conectar la base</h1>
          <p>{auth.configurationError}</p>
          <p className="muted">
            Revisá el archivo <code>.env.local</code> dentro de
            <code> seguimiento-acopio/</code>.
          </p>
        </section>
      </main>
    )
  }

  if (auth.starting || !auth.client) {
    return (
      <main className="center-page">
        <Brand iconOnly />
        <p role="status">Cargando Acopio…</p>
      </main>
    )
  }

  if (!auth.session) {
    return (
      <AuthPage
        mode={auth.authMode}
        email={auth.email}
        password={auth.password}
        fullName={auth.fullNameInput}
        busy={auth.busy === 'auth'}
        error={auth.error}
        notice={auth.notice}
        linkSentTo={auth.linkSentTo}
        resendIn={auth.resendIn}
        onModeChange={auth.setAuthMode}
        onEmailChange={auth.setEmail}
        onPasswordChange={auth.setPassword}
        onFullNameChange={auth.setFullName}
        onGoogle={() => void auth.handleGoogle()}
        onMagicLink={(event) => void auth.handleMagicLink(event)}
        onResendMagicLink={() => void auth.handleResendMagicLink()}
        onSignIn={(event) => void auth.handleSignIn(event)}
        onSignUp={(event) => void auth.handleSignUp(event)}
        onRecover={(event) => void auth.handleRecover(event)}
      />
    )
  }

  if (auth.recovering) {
    return (
      <ResetPasswordPage
        busy={auth.busy === 'auth'}
        error={auth.error}
        onSubmit={(value) => void auth.handleUpdatePassword(value)}
      />
    )
  }

  if (auth.needsName && !auth.accountLoading) {
    return (
      <ProfileNamePage
        busy={auth.busy === 'auth'}
        error={auth.error}
        onSubmit={(value) => void auth.handleSaveName(value)}
      />
    )
  }

  if (
    (auth.accountLoading || groups.loading) &&
    groups.memberships.length === 0
  ) {
    return (
      <main className="center-page">
        <Brand iconOnly />
        <p role="status">Cargando tus trabajos…</p>
        <Feedback error={auth.error || groups.error} notice={auth.notice || groups.notice} />
      </main>
    )
  }

  if (screen === 'modalidad') {
    return (
      <ModeSelectionPage
        welcomeName={auth.welcomeName}
        isDebugAdmin={auth.isDebugAdmin}
        busy={auth.busy === 'signout'}
        error={auth.error || groups.error}
        notice={auth.notice || groups.notice || loads.notice}
        onChooseMode={handleChooseMode}
        onSignOut={handleSignOut}
      />
    )
  }

  if (screen === 'menu' || !selectedMembership) {
    return (
      <WorkMenuPage
        mode={selectedMode}
        action={menuAction}
        memberships={groups.memberships}
        selectedGroupId={menuGroupId}
        groupName={groupName}
        inviteCode={inviteCode}
        busy={groups.busy || auth.busy === 'signout'}
        error={appError || groups.error || auth.error}
        notice={appNotice || groups.notice || auth.notice || loads.notice}
        onActionChange={(action) => {
          clearNotices()
          setMenuAction(action)
          setAppError('')
        }}
        onSelectedGroupChange={(groupId) => {
          clearNotices()
          setMenuGroupId(groupId)
        }}
        onGroupNameChange={setGroupName}
        onInviteCodeChange={setInviteCode}
        onCreate={(event) => void handleCreateGroup(event)}
        onJoin={(event) => void handleJoinGroup(event)}
        onEnter={handleEnterGroup}
        onUnarchive={(groupId) => {
          clearNotices()
          void groups.archive(groupId, false).then((ok) => {
            if (ok) setMenuGroupId(groupId)
          })
        }}
        onChangeMode={() => {
          clearNotices()
          setScreen('modalidad')
        }}
        onSignOut={handleSignOut}
      />
    )
  }

  return (
    <DashboardPage
      membership={selectedMembership}
      memberships={groups.memberships}
      groupNames={groupNames}
      lotsById={loads.lotsById}
      fieldsById={loads.fieldsById}
      onArchiveGroup={() => void handleArchiveGroup()}
      onTogglePinned={(destination, pinned) => void loads.setPinned(destination, pinned)}
      fullName={auth.fullName}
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
        groups.busy
          ? 'group'
          : loads.busy || (auth.busy === 'signout' ? 'signout' : '')
      }
      loading={loads.loading}
      error={loads.error || groups.error || auth.error}
      notice={appNotice || loads.notice || groups.notice || auth.notice}
      live={loads.live}
      isProvider={Boolean(isProvider)}
      adminMode={adminMode}
      isDebugAdmin={auth.isDebugAdmin}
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
      externalLoads={loads.externalLoads}
      externalKgByDestination={loads.externalKgByDestination}
      onSaveExternalLoad={(existing, input) => {
        clearNotices()
        return loads.saveExternalLoad(existing, input)
      }}
      onDeleteExternalLoad={(externalLoad) => {
        if (window.confirm(`¿Eliminar la descarga ajena de ${externalLoad.kg.toLocaleString('es-AR')} kg?`)) {
          clearNotices()
          void loads.deleteExternalLoad(externalLoad)
        }
      }}
      onDeleteLot={handleDeleteLot}
      onRenameGroup={(name) => {
        if (selectedMembership) void groups.rename(selectedMembership.groupId, name)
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
        const plate = normalizePlate(name)
        if (
          type === 'camion' &&
          isValidPlate(plate) &&
          !isArgentinePlate(plate) &&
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
