import { Boton } from '@/shared/ui/Boton'
import { Pestanas } from '@/shared/ui/Pestanas'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { EstadoVacio } from '@/shared/ui/EstadoVacio'
import { Panel } from '@/shared/ui/Panel'
import type { TipoDestino } from '@/shared/types/dominio'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import { etiquetaTrabajo, type Miembro } from '@/features/trabajos'
import type {
  RegistroBitacora,
  Destino,
  CambiosDestino,
  Campo,
  Descarga,
  Lote,
  CambiosLote,
  Tab,
  IntegranteDelTrabajo,
} from '../types'
import { AuditList } from './AuditList'
import {
  CapacitySummary,
  DestinationCard,
  HumiditySummary,
} from './DestinationCard'
import { DestinationHeading } from './DestinationHeading'
import { DestinationManagement } from './DestinationManagement'
import { LoadList } from './LoadList'
import { LotSummary } from './LotSummary'
import { DestinationBrowser } from './DestinationBrowser'
import { NewDestinationForm } from './NewDestinationForm'
import { ReopenDestination } from './ReopenDestination'
import { WorkSettings } from './WorkSettings'
import { WorkStructureManagement } from './WorkStructureManagement'
import { TarjetaDestino } from './TarjetaDestino'
import { unirClases } from '@/shared/utils/unirClases'
import { ListaDestinos } from './ListaDestinos'
import { PieDePagina } from '@/shared/ui/PieDePagina'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './DashboardPage.module.css'

type DashboardPageProps = {
  membership: Miembro
  memberships: Miembro[]
  /** Nombre de cada trabajo de la persona, para los destinos fijados de otros trabajos. */
  groupNames: Record<string, string>
  fullName: string
  activeDestinations: Destino[]
  closedDestinations: Destino[]
  deletedDestinations: Destino[]
  loadsByDestination: Map<string, Descarga[]>
  fields: Campo[]
  lots: Lote[]
  lotsById: Map<string, Lote>
  fieldsById: Map<string, Campo>
  workMembers: IntegranteDelTrabajo[]
  activeLotId: string
  newLotName: string
  newLotCereal: string
  audits: RegistroBitacora[]
  profileNames: Record<string, string>
  totalKilos: number
  tab: Tab
  destinationType: TipoDestino
  destinationName: string
  truckCapacity: string
  openingHumidity: string
  closingHumidity: Record<string, string>
  loadKilos: Record<string, string>
  expandedHistory: string | null
  busy: string
  loading: boolean
  error: string
  notice: string
  live: boolean
  isProvider: boolean
  adminMode: 'observador' | 'carrero'
  isDebugAdmin: boolean
  onGroupChange: (groupId: string) => void
  onReturnToMenu: () => void
  onSignOut: () => void
  onAdminModeToggle: () => void
  onCopyInviteCode: () => void
  onTabChange: (tab: Tab) => void
  onActiveLotChange: (lotId: string) => void
  onNewLotNameChange: (value: string) => void
  onNewLotCerealChange: (value: string) => void
  onCreateLot: () => void
  onRenameLot: (lot: Lote, name: string) => void
  onDeleteLot: (lot: Lote) => void
  onUpdateLot: (lot: Lote, changes: CambiosLote) => void
  onRenameGroup: (name: string) => void
  onArchiveGroup: () => void
  onDeleteGroup: () => void
  onDestinationTypeChange: (type: TipoDestino) => void
  onDestinationNameChange: (name: string) => void
  onTruckCapacityChange: (value: string) => void
  onOpeningHumidityChange: (value: string) => void
  onCreateDestination: (
    type: TipoDestino,
    name: string,
    capacity: string,
    humidity: string,
  ) => void
  onKilosChange: (destinationId: string, value: string) => void
  onClosingHumidityChange: (destinationId: string, value: string) => void
  onAddLoad: (destinationId: string, kilos: string) => void
  onCloseDestination: (destination: Destino, humidity: string) => void
  onTogglePinned: (destination: Destino, pinned: boolean) => void
  onEditLoad: (load: Descarga, kilos: string, date: string) => void
  onChangeLoadAuthor: (load: Descarga, userId: string | null) => void
  onDeleteLoad: (load: Descarga) => void
  onEditDestination: (destination: Destino, changes: CambiosDestino) => void
  onDeleteDestination: (destination: Destino) => void
  onRestoreDestination: (destination: Destino) => void
  onReopenDestination: (destination: Destino, openingHumidity: number | null) => void
  onHistoryToggle: (destinationId: string | null) => void
}

export function DashboardPage(props: DashboardPageProps) {
  const groupId = props.membership.trabajoId
  const tabs: { id: Tab; etiqueta: string }[] = props.isProvider
    ? [
        { id: 'activos', etiqueta: 'Activos' },
        { id: 'nuevo', etiqueta: 'Nuevo' },
        { id: 'historial', etiqueta: 'Historial' },
      ]
    : [
        { id: 'activos', etiqueta: 'Activos' },
        { id: 'historial', etiqueta: 'Destinos' },
        { id: 'lotes', etiqueta: 'Lotes' },
        { id: 'info', etiqueta: 'Info' },
      ]
  const tab: Tab = tabs.some((item) => item.id === props.tab) ? props.tab : 'activos'

  const availableLots = props.lots.filter((lot) => lot.eliminadoEn === null)
  const fieldName = props.fields[0]?.nombre ?? props.membership.nombreTrabajo
  const ownActiveDestinations = props.activeDestinations.filter(
    (destination) => destination.trabajoId === groupId,
  )
  const historyDestinations = [...props.activeDestinations, ...props.closedDestinations]
  const destinationNames = new Map(
    [...historyDestinations, ...props.deletedDestinations].map((destination) => [
      destination.id,
      destination.nombre,
    ]),
  )
  const workAudits = props.audits.filter((entry) => entry.destinoId === null)

  // "Lote 1 · Soja"
  function lotLabel(lotId: string) {
    const lot = props.lotsById.get(lotId)
    if (!lot) return 'Lote sin datos'
    return lot.cereal ? `${lot.nombre} · ${lot.cereal}` : lot.nombre
  }

  // "El Molino · Lote 1 · Soja": distintos campos pueden tener lotes con el mismo nombre.
  function lotWithField(lotId: string) {
    const lot = props.lotsById.get(lotId)
    if (!lot) return 'Lote sin datos'
    const field = props.fieldsById.get(lot.campoId)?.nombre
    return field ? `${field} · ${lotLabel(lotId)}` : lotLabel(lotId)
  }

  const lotLabels = new Map(
    [...props.lotsById.keys()].map((lotId) => [lotId, lotWithField(lotId)]),
  )

  function destinationLotIds(destination: Destino, entries: Descarga[]) {
    const lotIds = [...new Set(entries.map((entry) => entry.loteId))]
    return lotIds.length > 0 ? lotIds : [destination.loteId]
  }

  // En Activos solo se muestran lote y cereal; si hay lotes de otro campo, se aclara el campo.
  function activeLotsLabel(destination: Destino, entries: Descarga[]) {
    const lotIds = destinationLotIds(destination, entries)
    const mixedFields =
      new Set(lotIds.map((id) => props.lotsById.get(id)?.campoId)).size > 1 ||
      destination.trabajoId !== groupId
    return lotIds.map((id) => (mixedFields ? lotWithField(id) : lotLabel(id))).join(' / ')
  }

  // Un destino tiene un solo cereal: el del lote con el que se abrió.
  function cerealMismatch(destination: Destino) {
    const destinationCereal = props.lotsById.get(destination.loteId)?.cereal ?? null
    const activeCereal = props.lotsById.get(props.activeLotId)?.cereal ?? null
    if (!props.activeLotId || destinationCereal === activeCereal) return ''
    return `Este destino es de ${destinationCereal ?? 'otro cereal'} y el lote elegido arriba es de ${activeCereal ?? 'otro cereal'}. No se pueden mezclar cereales: cambiá el lote arriba o usá otro destino.`
  }

  function originLabel(destination: Destino) {
    if (destination.trabajoId === groupId) return undefined
    const name = props.groupNames[destination.trabajoId]
    return name ? `Destino fijado desde el trabajo ${name}` : 'Destino de otro trabajo'
  }

  // Mientras no haya ningún lote, crearlo es lo primero que se ve en "Nuevo".
  const firstLotFirst = !props.loading && availableLots.length === 0
  const structurePanel = props.loading ? (
    <TextoSuave rol="status">Cargando lotes…</TextoSuave>
  ) : (
    <WorkStructureManagement
      lots={props.lots}
      destinations={ownActiveDestinations}
      activeLotId={props.activeLotId}
      newLotName={props.newLotName}
      newLotCereal={props.newLotCereal}
      busy={props.busy}
      onNewLotNameChange={props.onNewLotNameChange}
      onNewLotCerealChange={props.onNewLotCerealChange}
      onCreateLot={props.onCreateLot}
      onRenameLot={props.onRenameLot}
      onUpdateLot={props.onUpdateLot}
      onDeleteLot={props.onDeleteLot}
    />
  )

  function renderHistoryDestination(destination: Destino, deleted: boolean) {
    const entries = props.loadsByDestination.get(destination.id) ?? []
    const audits = props.audits.filter((entry) => entry.destinoId === destination.id)
    const expanded = !props.isProvider || props.expandedHistory === destination.id
    const total = entries.reduce((sum, entry) => sum + entry.kilos, 0)
    const ownDestination = destination.trabajoId === groupId
    const closed = destination.estado === 'cerrado'
    const heading = (
      <DestinationHeading
        destination={destination}
        entries={entries}
        closed={closed}
        deleted={deleted}
      />
    )
    return (
      <TarjetaDestino eliminado={deleted} key={destination.id}>
        {props.isProvider ? (
          <button
            className={estilos.alternar}
            type="button"
            aria-expanded={expanded}
            onClick={() => props.onHistoryToggle(expanded ? null : destination.id)}
          >
            {heading}
            <span className={estilos.signo} aria-hidden="true">
              {expanded ? '−' : '+'}
            </span>
          </button>
        ) : (
          heading
        )}
        {expanded && (
          <div className={estilos.detalle}>
            <dl className={estilos.datos}>
              <div>
                <dt>Lotes</dt>
                <dd>
                  {destinationLotIds(destination, entries)
                    .map((id) => lotWithField(id))
                    .join(' / ')}
                </dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>
                  {formatearKilos(total)} kg en {entries.length}{' '}
                  {entries.length === 1 ? 'descarga' : 'descargas'}
                </dd>
              </div>
              <div>
                <dt>Abierto</dt>
                <dd>{formatearFecha(destination.creadoEn)}</dd>
              </div>
              {destination.cerradoEn && (
                <div>
                  <dt>Cerrado</dt>
                  <dd>{formatearFecha(destination.cerradoEn)}</dd>
                </div>
              )}
              {!ownDestination && (
                <div>
                  <dt>Trabajo</dt>
                  <dd>{originLabel(destination)}</dd>
                </div>
              )}
              {destination.cerradoDesdeTrabajoId &&
                destination.cerradoDesdeTrabajoId !== destination.trabajoId && (
                  <div>
                    <dt>Cerrado desde</dt>
                    <dd>
                      {destination.cerradoDesdeTrabajoId === groupId
                        ? 'Este trabajo'
                        : (props.groupNames[destination.cerradoDesdeTrabajoId] ?? 'Otro trabajo')}
                    </dd>
                  </div>
                )}
            </dl>
            {destination.tipo === 'camion' ? (
              <CapacitySummary destination={destination} total={total} />
            ) : (
              <HumiditySummary destination={destination} />
            )}
            {ownDestination && !deleted && (
              <DestinationManagement
                destination={destination}
                lots={props.lots}
                busy={props.busy === destination.id}
                onSave={(changes) => props.onEditDestination(destination, changes)}
                onChangeLotCereal={(lot, cereal) => props.onUpdateLot(lot, { cereal })}
                onDelete={() => props.onDeleteDestination(destination)}
              />
            )}
            <LoadList
              entries={entries}
              lotNames={lotLabels}
              profileNames={props.profileNames}
              canEdit={props.isProvider && !deleted}
              canChangeAuthor={!props.isProvider && !deleted && ownDestination}
              workMembers={props.workMembers}
              busyId={props.busy}
              onEdit={props.onEditLoad}
              onChangeAuthor={props.onChangeLoadAuthor}
              onDelete={props.onDeleteLoad}
            />
            <AuditList
              entries={audits}
              profileNames={props.profileNames}
              lots={props.lots}
              destinationName={destination.nombre}
            />
            {!deleted && closed && (
              <ReopenDestination
                destination={destination}
                busy={props.busy === destination.id}
                onReopen={props.onReopenDestination}
              />
            )}
          </div>
        )}
      </TarjetaDestino>
    )
  }

  const visibleMemberships = props.memberships.filter(
    (membership) => !membership.archivado || membership.trabajoId === groupId,
  )

  return (
    <main className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <Marca soloIcono />
        <div className={estilos.accionesEncabezado}>
          <Boton variante="silenciosa" tamano="chico" type="button" onClick={props.onReturnToMenu}>
            Trabajos
          </Boton>
          {props.isDebugAdmin && props.membership.rol === 'admin' && (
            <Boton variante="silenciosa" tamano="chico" type="button" onClick={props.onAdminModeToggle}>
              Ver como {props.adminMode === 'observador' ? 'carrero' : 'observador'}
            </Boton>
          )}
        </div>
      </header>

      <div className={estilos.contexto} aria-label="Campo y lote de trabajo">
        {props.isProvider ? (
          <p className={estilos.dato}>
            <span>Campo:</span> <strong>{fieldName}</strong>
          </p>
        ) : (
          <label className={estilos.dato}>
            <span>Campo:</span>
            <select
              aria-label="Campo"
              value={groupId}
              onChange={(event) => props.onGroupChange(event.target.value)}
            >
              {visibleMemberships.map((membership) => (
                <option key={membership.trabajoId} value={membership.trabajoId}>
                  {etiquetaTrabajo(membership)}
                </option>
              ))}
            </select>
          </label>
        )}
        {props.isProvider && (
          <label className={estilos.dato}>
            <span>Lote:</span>
            <select
              aria-label="Lote"
              value={props.activeLotId}
              disabled={availableLots.length === 0}
              onChange={(event) => props.onActiveLotChange(event.target.value)}
            >
              {availableLots.length === 0 && <option value="">Creá un lote en “Nuevo”</option>}
              {availableLots.map((lot) => (
                <option key={lot.id} value={lot.id}>
                  {lotLabel(lot.id)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <section className={estilos.tablero}>
        <h1 className="sr-only">{etiquetaTrabajo(props.membership)}</h1>

        <Avisos error={props.error} aviso={props.notice} />
        <Pestanas etiqueta="Secciones" opciones={tabs} activa={tab} alElegir={props.onTabChange} />

        {tab === 'nuevo' && props.isProvider && (
          <>
            {firstLotFirst && structurePanel}
            <NewDestinationForm
              destinationType={props.destinationType}
              destinationName={props.destinationName}
              truckCapacity={props.truckCapacity}
              openingHumidity={props.openingHumidity}
              busy={props.busy === 'destination'}
              loading={props.loading}
              canOpen={Boolean(props.activeLotId)}
              lotLabel={props.activeLotId ? lotLabel(props.activeLotId) : ''}
              onDestinationTypeChange={props.onDestinationTypeChange}
              onDestinationNameChange={props.onDestinationNameChange}
              onTruckCapacityChange={props.onTruckCapacityChange}
              onOpeningHumidityChange={props.onOpeningHumidityChange}
              onSubmit={props.onCreateDestination}
            />
            {!firstLotFirst && structurePanel}
          </>
        )}

        {tab === 'activos' && (
          <ListaDestinos como="section" aria-live="polite">
            {props.activeDestinations.length === 0 ? (
              <EstadoVacio
                titulo="Todavía no hay destinos activos"
                descripcion={props.isProvider ? 'Tocá “Nuevo” para abrir un camión, silo o silobolsa.' : 'Cuando el carrero abra un destino, va a aparecer acá.'}
              />
            ) : (
              props.activeDestinations.map((destination) => {
                const entries = props.loadsByDestination.get(destination.id) ?? []
                return (
                  <DestinationCard
                    key={destination.id}
                    destination={destination}
                    location={`Lote: ${activeLotsLabel(destination, entries)}`}
                    origin={originLabel(destination)}
                    pin={
                      props.isProvider && destination.trabajoId === groupId
                        ? {
                            pinned: destination.fijado,
                            onToggle: () => props.onTogglePinned(destination, !destination.fijado),
                          }
                        : undefined
                    }
                    loadingLot={props.activeLotId ? lotLabel(props.activeLotId) : ''}
                    cerealMismatch={cerealMismatch(destination)}
                    entries={entries}
                    isProvider={props.isProvider}
                    busy={props.busy === destination.id}
                    kilos={props.loadKilos[destination.id] ?? ''}
                    closingHumidity={props.closingHumidity[destination.id] ?? ''}
                    onKilosChange={(value) => props.onKilosChange(destination.id, value)}
                    onClosingHumidityChange={(value) => props.onClosingHumidityChange(destination.id, value)}
                    onAddLoad={(kilos) => props.onAddLoad(destination.id, kilos)}
                    onClose={(humidity) => props.onCloseDestination(destination, humidity)}
                    onDelete={() => props.onDeleteDestination(destination)}
                  />
                )
              })
            )}
          </ListaDestinos>
        )}

        {tab === 'historial' && (
          <section aria-live="polite">
            {historyDestinations.length === 0 ? (
              <EstadoVacio
                titulo="Todavía no hay destinos"
                descripcion="Acá vas a ver cada destino, activo o cerrado, con sus descargas."
              />
            ) : (
              <DestinationBrowser
                destinations={historyDestinations}
                lots={props.lots}
                lotIdsOf={(destination) =>
                  destinationLotIds(destination, props.loadsByDestination.get(destination.id) ?? [])
                }
                lotLabel={lotLabel}
                render={(destination) => renderHistoryDestination(destination, false)}
              />
            )}
          </section>
        )}

        {tab === 'historial' && props.deletedDestinations.length > 0 && (
          <details className={estilos.eliminados}>
            <summary>Destinos eliminados ({props.deletedDestinations.length})</summary>
            <ListaDestinos className={estilos.listaEliminados}>
              {props.deletedDestinations.map((destination) => (
                <div className={estilos.eliminado} key={destination.id}>
                  {renderHistoryDestination(destination, true)}
                  <Boton
                    variante="secundaria"
                    type="button"
                    disabled={props.busy === destination.id}
                    onClick={() => props.onRestoreDestination(destination)}
                  >
                    {props.busy === destination.id ? 'Restaurando…' : 'Restaurar destino'}
                  </Boton>
                </div>
              ))}
            </ListaDestinos>
          </details>
        )}

        {tab === 'historial' && props.isProvider && (
          <details className={estilos.opciones}>
            <summary>Opciones del trabajo</summary>
            <div className={estilos.opcionesContenido}>
              <WorkSettings
                key={groupId}
                membership={props.membership}
                busy={props.busy === 'group'}
                canEdit
                codigoAcotado
                hasActiveDestinations={ownActiveDestinations.length > 0}
                onCopyInviteCode={props.onCopyInviteCode}
                onRename={props.onRenameGroup}
                onArchive={props.onArchiveGroup}
                onDelete={props.onDeleteGroup}
              />
            </div>
          </details>
        )}

        {tab === 'lotes' && !props.isProvider && (
          <Panel como="div">
            <LotSummary
              lots={props.lots}
              destinations={historyDestinations}
              loadsByDestination={props.loadsByDestination}
              canEditHectares
              busy={props.busy}
              onUpdateLot={props.onUpdateLot}
              fieldName={fieldName}
              destinationNames={destinationNames}
              profileNames={props.profileNames}
            />
          </Panel>
        )}

        {tab === 'info' && !props.isProvider && (
          <Panel className={estilos.informacion}>
            <h2>Información del trabajo</h2>
            <div className={estilos.resumen}>
              <div className={estilos.indicador}>
                <span>Kilos de este campo</span>
                <strong>{formatearKilos(props.totalKilos)} kg</strong>
              </div>
              <div className={estilos.indicador}>
                <span>Destinos activos</span>
                <strong>{ownActiveDestinations.length}</strong>
              </div>
              <div className={estilos.conexion} role="status">
                <span className={unirClases(estilos.punto, props.live && estilos.enLinea)} />
                {props.live ? 'En línea' : 'Conectando'}
              </div>
            </div>
            <WorkSettings
              key={groupId}
              membership={props.membership}
              busy={props.busy === 'group'}
              canEdit={false}
              hasActiveDestinations={ownActiveDestinations.length > 0}
              onCopyInviteCode={props.onCopyInviteCode}
              onRename={props.onRenameGroup}
              onArchive={props.onArchiveGroup}
              onDelete={props.onDeleteGroup}
            />
            {workAudits.length > 0 && (
              <AuditList entries={workAudits} profileNames={props.profileNames} lots={props.lots} />
            )}
          </Panel>
        )}
      </section>
      <PieDePagina>
        <span>
          {props.fullName
            ? `Ingresaste como ${props.fullName}.`
            : 'Seguimiento de cosecha'}
        </span>
        <Boton
          variante="silenciosa" tamano="chico"
          type="button"
          disabled={props.busy === 'signout'}
          onClick={props.onSignOut}
        >
          Cerrar sesión
        </Boton>
      </PieDePagina>
    </main>
  )
}
