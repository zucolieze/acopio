import { useState } from 'react'
import { formatDate, formatKilos } from '../../../utils/format'
import type {
  Destination,
  ExternalLoad,
  ExternalLoadInput,
  Load,
  Lot,
  LotChanges,
} from '../types'
import { destinationLabels } from '../types'

type LotSummaryProps = {
  lots: Lot[]
  destinations: Destination[]
  loadsByDestination: Map<string, Load[]>
  canEditHectares: boolean
  busy: string
  onUpdateLot: (lot: Lot, changes: LotChanges) => void
  /** Descargas ajenas del trabajo (las carga el observador). */
  externalLoads: ExternalLoad[]
  onSaveExternalLoad: (existing: ExternalLoad | null, input: ExternalLoadInput) => Promise<boolean>
  onDeleteExternalLoad: (externalLoad: ExternalLoad) => void
  /** Campo (trabajo) al que pertenecen los lotes. */
  fieldName: string
  destinationNames: Map<string, string>
  profileNames: Record<string, string>
}

type LotRow = {
  lot: Lot
  destinations: number
  loads: Load[]
  externalLoads: ExternalLoad[]
  kilos: number
}

// Agrupa las descargas por el lote del que vienen (un mismo destino puede tener
// descargas de varios lotes) y calcula el rendimiento si el lote tiene hectáreas.
// Las descargas ajenas siempre suman al lote.
export function LotSummary({
  lots,
  destinations,
  loadsByDestination,
  canEditHectares,
  busy,
  onUpdateLot,
  externalLoads,
  onSaveExternalLoad,
  onDeleteExternalLoad,
  fieldName,
  destinationNames,
  profileNames,
}: LotSummaryProps) {
  const loads = destinations.flatMap(
    (destination) => loadsByDestination.get(destination.id) ?? [],
  )
  const rows: LotRow[] = lots
    .map((lot) => {
      const lotLoads = loads.filter((load) => load.lot_id === lot.id)
      const lotExternalLoads = externalLoads.filter((externalLoad) => externalLoad.lot_id === lot.id)
      const destinationIds = new Set(lotLoads.map((load) => load.destination_id))
      for (const destination of destinations) {
        if (destination.lot_id === lot.id) destinationIds.add(destination.id)
      }
      for (const externalLoad of lotExternalLoads) {
        if (externalLoad.destination_id && externalLoad.counts_in_destination) {
          destinationIds.add(externalLoad.destination_id)
        }
      }
      return {
        lot,
        destinations: destinationIds.size,
        loads: lotLoads,
        externalLoads: lotExternalLoads,
        kilos:
          lotLoads.reduce((sum, load) => sum + load.kg, 0) +
          lotExternalLoads.reduce((sum, externalLoad) => sum + externalLoad.kg, 0),
      }
    })
    .filter(
      (row) =>
        row.lot.deleted_at === null || row.loads.length > 0 || row.externalLoads.length > 0,
    )

  if (rows.length === 0) {
    return <p className="muted small-copy">Todavía no hay lotes en este trabajo.</p>
  }

  const byCereal = new Map<string, number>()
  for (const row of rows) {
    const cereal = row.lot.cereal ?? 'Sin cereal'
    byCereal.set(cereal, (byCereal.get(cereal) ?? 0) + row.kilos)
  }

  // Destinos a los que se puede asignar una descarga ajena de cada lote: los de
  // este trabajo (activos o cerrados) con el mismo cereal.
  const lotsById = new Map(lots.map((lot) => [lot.id, lot]))
  function destinationOptions(lot: Lot) {
    return destinations.filter((destination) => {
      const destinationLot = lotsById.get(destination.lot_id)
      return (
        destinationLot !== undefined &&
        destination.deleted_at === null &&
        (destinationLot.cereal ?? '') === (lot.cereal ?? '')
      )
    })
  }

  return (
    <section className="lot-summary" aria-labelledby="lot-summary-title">
      <h2 id="lot-summary-title">Campo: {fieldName}</h2>
      <ul className="lot-summary__list">
        {rows.map((row) => (
          <LotSummaryItem
            key={row.lot.id}
            row={row}
            canEditHectares={canEditHectares}
            busy={busy}
            onUpdateLot={onUpdateLot}
            destinationOptions={destinationOptions(row.lot)}
            onSaveExternalLoad={onSaveExternalLoad}
            onDeleteExternalLoad={onDeleteExternalLoad}
            destinationNames={destinationNames}
            profileNames={profileNames}
          />
        ))}
      </ul>
      <p className="lot-summary__totals">
        Total por cereal:{' '}
        {[...byCereal.entries()]
          .map(([cereal, kilos]) => `${cereal} ${formatKilos(kilos)} kg`)
          .join(' · ')}
      </p>
    </section>
  )
}

function LotSummaryItem({
  row,
  canEditHectares,
  busy,
  onUpdateLot,
  destinationOptions,
  onSaveExternalLoad,
  onDeleteExternalLoad,
  destinationNames,
  profileNames,
}: {
  row: LotRow
  canEditHectares: boolean
  busy: string
  onUpdateLot: LotSummaryProps['onUpdateLot']
  destinationOptions: Destination[]
  onSaveExternalLoad: LotSummaryProps['onSaveExternalLoad']
  onDeleteExternalLoad: LotSummaryProps['onDeleteExternalLoad']
  destinationNames: Map<string, string>
  profileNames: Record<string, string>
}) {
  const [editing, setEditing] = useState(false)
  const [hectares, setHectares] = useState(
    row.lot.hectares === null ? '' : String(row.lot.hectares),
  )
  // null: cerrado; 'nueva': cargando una descarga ajena; id: corrigiendo esa descarga ajena
  const [externalForm, setExternalForm] = useState<string | null>(null)
  const lotBusy = busy === row.lot.id
  const kgPerHa = row.lot.hectares ? row.kilos / row.lot.hectares : null
  const loadCount = row.loads.length + row.externalLoads.length

  return (
    <li className="lot-summary__item">
      <div className="lot-summary__heading">
        <span>
          Lote: <strong>{row.lot.name}</strong>
          {row.lot.deleted_at ? ' (eliminado)' : ''}
        </span>
        <span className="lot-summary__cereal">{row.lot.cereal ?? 'Sin cereal'}</span>
      </div>
      <dl className="lot-summary__stats">
        <div>
          <dt>Kilos</dt>
          <dd>{formatKilos(row.kilos)} kg</dd>
        </div>
        <div>
          <dt>Destinos</dt>
          <dd>{row.destinations}</dd>
        </div>
        <div>
          <dt>Descargas</dt>
          <dd>{loadCount}</dd>
        </div>
        <div>
          <dt>Rendimiento</dt>
          <dd>
            {kgPerHa === null
              ? 'Faltan las hectáreas'
              : `${formatKilos(kgPerHa)} kg/ha · ${(kgPerHa / 100).toFixed(1)} qq/ha`}
          </dd>
        </div>
      </dl>
      {loadCount > 0 && (
        <details className="lot-summary__loads">
          <summary>Ver descargas ({loadCount})</summary>
          <ul>
            {row.loads.map((load) => (
              <li key={load.id}>
                <span>
                  {formatDate(load.date)} · {destinationNames.get(load.destination_id) ?? 'Destino'}
                  {load.created_by ? ` · ${profileNames[load.created_by] ?? 'Sin nombre'}` : ''}
                </span>
                <strong>{formatKilos(load.kg)} kg</strong>
              </li>
            ))}
            {row.externalLoads.map((externalLoad) =>
              externalForm === externalLoad.id ? (
                <li key={externalLoad.id}>
                  <ExternalLoadForm
                    lot={row.lot}
                    existing={externalLoad}
                    destinationOptions={destinationOptions}
                    busy={busy === externalLoad.id}
                    onSave={onSaveExternalLoad}
                    onClose={() => setExternalForm(null)}
                  />
                </li>
              ) : (
                <li key={externalLoad.id}>
                  <span>
                    <span className="external-load__tag">Ajena</span>
                    {' · '}
                    {formatDate(externalLoad.date)}
                    {externalLoad.owner_name ? ` · ${externalLoad.owner_name}` : ''}
                    {externalLoad.destination_id
                      ? ` · ${destinationNames.get(externalLoad.destination_id) ?? 'Destino'}${
                          externalLoad.counts_in_destination ? '' : ' (solo suma al lote)'
                        }`
                      : ' · Sin destino'}
                    {canEditHectares && (
                      <span className="external-load__actions">
                        <button
                          className="link-button"
                          type="button"
                          disabled={busy === externalLoad.id}
                          onClick={() => setExternalForm(externalLoad.id)}
                        >
                          Editar
                        </button>
                        <button
                          className="link-button link-button--danger"
                          type="button"
                          disabled={busy === externalLoad.id}
                          onClick={() => onDeleteExternalLoad(externalLoad)}
                        >
                          Eliminar
                        </button>
                      </span>
                    )}
                  </span>
                  <strong>{formatKilos(externalLoad.kg)} kg</strong>
                </li>
              ),
            )}
          </ul>
        </details>
      )}
      {canEditHectares && !editing && externalForm !== 'nueva' && (
        <div className="lot-summary__actions">
          <button
            className="link-button lot-summary__edit"
            type="button"
            disabled={lotBusy}
            onClick={() => {
              setHectares(row.lot.hectares === null ? '' : String(row.lot.hectares))
              setEditing(true)
            }}
          >
            {row.lot.hectares ? `Hectáreas: ${row.lot.hectares} · Cambiar` : 'Cargar hectáreas'}
          </button>
          <button
            className="link-button lot-summary__edit"
            type="button"
            disabled={lotBusy}
            onClick={() => setExternalForm('nueva')}
          >
            Sumar descargas ajenas
          </button>
        </div>
      )}
      {canEditHectares && externalForm === 'nueva' && (
        <ExternalLoadForm
          lot={row.lot}
          existing={null}
          destinationOptions={destinationOptions}
          busy={lotBusy}
          onSave={onSaveExternalLoad}
          onClose={() => setExternalForm(null)}
        />
      )}
      {canEditHectares && editing && (
        <form
          className="lot-summary__form"
          onSubmit={(event) => {
            event.preventDefault()
            const value = hectares.trim() ? Number(hectares.replace(',', '.')) : null
            onUpdateLot(row.lot, { hectares: value })
            setEditing(false)
          }}
        >
          <label>
            Hectáreas del lote
            <input
              inputMode="decimal"
              min="0.01"
              placeholder="Ej.: 45"
              step="0.01"
              type="number"
              value={hectares}
              onChange={(event) => setHectares(event.target.value)}
            />
          </label>
          <button className="button button--secondary button--small" type="submit" disabled={lotBusy}>
            Guardar
          </button>
          <button className="link-button" type="button" onClick={() => setEditing(false)}>
            Cancelar
          </button>
        </form>
      )}
    </li>
  )
}

// Formulario para sumar o corregir una descarga ajena de un lote.
function ExternalLoadForm({
  lot,
  existing,
  destinationOptions,
  busy,
  onSave,
  onClose,
}: {
  lot: Lot
  existing: ExternalLoad | null
  destinationOptions: Destination[]
  busy: boolean
  onSave: LotSummaryProps['onSaveExternalLoad']
  onClose: () => void
}) {
  const [kilos, setKilos] = useState(existing ? String(existing.kg) : '')
  const [date, setDate] = useState(toLocalInputValue(existing?.date ?? new Date().toISOString()))
  const [destinationId, setDestinationId] = useState(existing?.destination_id ?? '')
  const [countsInDestination, setCountsInDestination] = useState(
    existing ? existing.counts_in_destination : true,
  )
  const [ownerName, setOwnerName] = useState(existing?.owner_name ?? '')

  return (
    <form
      className="external-load-form"
      onSubmit={(event) => {
        event.preventDefault()
        void onSave(existing, {
          lotId: lot.id,
          kilos,
          date,
          destinationId,
          countsInDestination,
          ownerName,
        }).then((saved) => {
          if (saved) onClose()
        })
      }}
    >
      <label>
        Kilos (el total de las descargas ajenas)
        <input
          inputMode="decimal"
          min="0.01"
          placeholder="Ej.: 30000"
          required
          step="0.01"
          type="number"
          value={kilos}
          onChange={(event) => setKilos(event.target.value)}
        />
      </label>
      <label>
        Fecha y hora
        <input type="datetime-local" value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      <label>
        Destino (opcional)
        <select value={destinationId} onChange={(event) => setDestinationId(event.target.value)}>
          <option value="">Sin destino</option>
          {destinationOptions.map((destination) => (
            <option key={destination.id} value={destination.id}>
              {destinationLabels[destination.destination_type]} {destination.name}
              {destination.status === 'cerrado' ? ' (cerrado)' : ''}
            </option>
          ))}
        </select>
      </label>
      {destinationId && (
        <label className="external-load-form__check">
          <input
            type="checkbox"
            checked={countsInDestination}
            onChange={(event) => setCountsInDestination(event.target.checked)}
          />
          Sumar también al total del destino (si no, solo suma al lote)
        </label>
      )}
      <label>
        De quién es (opcional)
        <input
          maxLength={120}
          placeholder="Ej.: Juan"
          value={ownerName}
          onChange={(event) => setOwnerName(event.target.value)}
        />
      </label>
      <div className="external-load-form__actions">
        <button className="button button--secondary button--small" type="submit" disabled={busy}>
          {busy ? 'Guardando…' : existing ? 'Guardar cambios' : 'Sumar al lote'}
        </button>
        <button className="link-button" type="button" onClick={onClose}>
          Cancelar
        </button>
      </div>
    </form>
  )
}

function toLocalInputValue(value: string) {
  const date = new Date(value)
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}
