import { useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import type { Destino, Descarga, Lote, CambiosLote } from '../types'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './LotSummary.module.css'

type LotSummaryProps = {
  lots: Lote[]
  destinations: Destino[]
  loadsByDestination: Map<string, Descarga[]>
  canEditHectares: boolean
  busy: string
  onUpdateLot: (lot: Lote, changes: CambiosLote) => void
  /** Campo (trabajo) al que pertenecen los lotes. */
  fieldName: string
  destinationNames: Map<string, string>
  profileNames: Record<string, string>
}

type LotRow = {
  lot: Lote
  destinations: number
  loads: Descarga[]
  kilos: number
}

// Agrupa las descargas por el lote del que vienen (un mismo destino puede tener
// descargas de varios lotes) y calcula el rendimiento si el lote tiene hectáreas.
export function LotSummary({
  lots,
  destinations,
  loadsByDestination,
  canEditHectares,
  busy,
  onUpdateLot,
  fieldName,
  destinationNames,
  profileNames,
}: LotSummaryProps) {
  const loads = destinations.flatMap(
    (destination) => loadsByDestination.get(destination.id) ?? [],
  )
  const rows: LotRow[] = lots
    .map((lot) => {
      const lotLoads = loads.filter((load) => load.loteId === lot.id)
      const destinationIds = new Set(lotLoads.map((load) => load.destinoId))
      for (const destination of destinations) {
        if (destination.loteId === lot.id) destinationIds.add(destination.id)
      }
      return {
        lot,
        destinations: destinationIds.size,
        loads: lotLoads,
        kilos: lotLoads.reduce((sum, load) => sum + load.kilos, 0),
      }
    })
    .filter((row) => row.lot.eliminadoEn === null || row.loads.length > 0)

  if (rows.length === 0) {
    return <TextoSuave chico>Todavía no hay lotes en este trabajo.</TextoSuave>
  }

  const byCereal = new Map<string, number>()
  for (const row of rows) {
    const cereal = row.lot.cereal ?? 'Sin cereal'
    byCereal.set(cereal, (byCereal.get(cereal) ?? 0) + row.kilos)
  }

  return (
    <section className={estilos.resumen} aria-labelledby="lot-summary-title">
      <h2 id="lot-summary-title">Campo: {fieldName}</h2>
      <ul className={estilos.lista}>
        {rows.map((row) => (
          <LotSummaryItem
            key={row.lot.id}
            row={row}
            canEditHectares={canEditHectares}
            busy={busy === row.lot.id}
            onUpdateLot={onUpdateLot}
            destinationNames={destinationNames}
            profileNames={profileNames}
          />
        ))}
      </ul>
      <p className={estilos.totales}>
        Total por cereal:{' '}
        {[...byCereal.entries()]
          .map(([cereal, kilos]) => `${cereal} ${formatearKilos(kilos)} kg`)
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
  destinationNames,
  profileNames,
}: {
  row: LotRow
  canEditHectares: boolean
  busy: boolean
  onUpdateLot: LotSummaryProps['onUpdateLot']
  destinationNames: Map<string, string>
  profileNames: Record<string, string>
}) {
  const [editing, setEditing] = useState(false)
  const [hectares, setHectares] = useState(
    row.lot.hectareas === null ? '' : String(row.lot.hectareas),
  )
  const kgPerHa = row.lot.hectareas ? row.kilos / row.lot.hectareas : null

  return (
    <li className={estilos.item}>
      <div className={estilos.encabezado}>
        <span>
          Lote: <strong>{row.lot.nombre}</strong>
          {row.lot.eliminadoEn ? ' (eliminado)' : ''}
        </span>
        <span className={estilos.cereal}>{row.lot.cereal ?? 'Sin cereal'}</span>
      </div>
      <dl className={estilos.datos}>
        <div>
          <dt>Kilos</dt>
          <dd>{formatearKilos(row.kilos)} kg</dd>
        </div>
        <div>
          <dt>Destinos</dt>
          <dd>{row.destinations}</dd>
        </div>
        <div>
          <dt>Descargas</dt>
          <dd>{row.loads.length}</dd>
        </div>
        <div>
          <dt>Rendimiento</dt>
          <dd>
            {kgPerHa === null
              ? 'Faltan las hectáreas'
              : `${formatearKilos(kgPerHa)} kg/ha · ${(kgPerHa / 100).toFixed(1)} qq/ha`}
          </dd>
        </div>
      </dl>
      {row.loads.length > 0 && (
        <details className={estilos.descargas}>
          <summary>Ver descargas ({row.loads.length})</summary>
          <ul>
            {row.loads.map((load) => (
              <li key={load.id}>
                <span>
                  {formatearFecha(load.fecha)} · {destinationNames.get(load.destinoId) ?? 'Destino'}
                  {load.creadoPor ? ` · ${profileNames[load.creadoPor] ?? 'Sin nombre'}` : ''}
                </span>
                <strong>{formatearKilos(load.kilos)} kg</strong>
              </li>
            ))}
          </ul>
        </details>
      )}
      {canEditHectares && !editing && (
        <Boton
          variante="enlace" className={estilos.editar}
          type="button"
          disabled={busy}
          onClick={() => {
            setHectares(row.lot.hectareas === null ? '' : String(row.lot.hectareas))
            setEditing(true)
          }}
        >
          {row.lot.hectareas ? `Hectáreas: ${row.lot.hectareas} · Cambiar` : 'Cargar hectáreas'}
        </Boton>
      )}
      {canEditHectares && editing && (
        <form
          className={estilos.formulario}
          onSubmit={(event) => {
            event.preventDefault()
            const value = hectares.trim() ? Number(hectares.replace(',', '.')) : null
            onUpdateLot(row.lot, { hectareas: value })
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
          <Boton variante="secundaria" tamano="chico" type="submit" disabled={busy}>
            Guardar
          </Boton>
          <Boton variante="enlace" type="button" onClick={() => setEditing(false)}>
            Cancelar
          </Boton>
        </form>
      )}
    </li>
  )
}
