import type { FormEvent } from 'react'
import { Aviso } from '@/shared/ui/Aviso'
import { Boton } from '@/shared/ui/Boton'
import { DestinationHeading } from './DestinationHeading'
import type { Destino, Descarga } from '../types'
import { formatearKilos } from '@/shared/utils/formato'
import {
  formatearEntradaHumedad,
  ERROR_HUMEDAD,
  PATRON_HUMEDAD,
  formatearHumedad,
  leerHumedad,
} from '@/shared/utils/humedad'
import { TarjetaDestino } from './TarjetaDestino'
import { unirClases } from '@/shared/utils/unirClases'
import estilos from './DestinationCard.module.css'

type DestinationCardProps = {
  destination: Destino
  location: string
  /** Si el destino es de otro trabajo (fijado), de cuál. */
  origin?: string
  /** Fijar o soltar el destino entre los trabajos del carrero. */
  pin?: { pinned: boolean; onToggle: () => void }
  loadingLot: string
  cerealMismatch: string
  entries: Descarga[]
  isProvider: boolean
  busy: boolean
  kilos: string
  closingHumidity: string
  onKilosChange: (value: string) => void
  onClosingHumidityChange: (value: string) => void
  onAddLoad: (kilos: string) => void
  onClose: (humidity: string) => void
  onDelete: () => void
}

export function DestinationCard({
  destination,
  location,
  origin,
  pin,
  loadingLot,
  cerealMismatch,
  entries,
  isProvider,
  busy,
  kilos,
  closingHumidity,
  onKilosChange,
  onClosingHumidityChange,
  onAddLoad,
  onClose,
  onDelete,
}: DestinationCardProps) {
  const total = entries.reduce((sum, entry) => sum + entry.kilos, 0)
  const isEmpty = entries.length === 0
  const limitReached =
    destination.capacidadKilos !== null && total >= destination.capacidadKilos

  function handleAddLoad(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onAddLoad(kilos)
  }

  function handleClose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onClose(closingHumidity)
  }

  return (
    <TarjetaDestino>
      <DestinationHeading
        destination={destination}
        entries={entries}
        compact={isProvider}
        action={
          pin && (
            <button
              className={unirClases(estilos.fijar, pin.pinned && estilos.fijado)}
              type="button"
              disabled={busy}
              aria-pressed={pin.pinned}
              title={pin.pinned ? 'Quitar de mis otros trabajos' : 'Fijar en todos mis trabajos'}
              onClick={pin.onToggle}
            >
              <PinIcon />
              <span>{pin.pinned ? 'Fijado' : 'Fijar'}</span>
            </button>
          )
        }
      />
      {/* El carrero ve lo justo para cargar; el detalle queda en las otras pestañas. */}
      {!isProvider && <p className={estilos.lote}>{location}</p>}
      {!isProvider && origin && <p className={estilos.origen}>{origin}</p>}
      {isProvider && (
        <>
          <form className={estilos.carga} onSubmit={handleAddLoad}>
            <label>
              Kilos de esta descarga{loadingLot ? ` · ${loadingLot}` : ''}
              <input
                inputMode="decimal"
                min="0.01"
                placeholder="Ej.: 12500"
                required
                step="0.01"
                type="number"
                value={kilos}
                onChange={(event) => onKilosChange(event.target.value)}
              />
            </label>
            {cerealMismatch && (
              <Aviso variante="error" className={estilos.advertencia}>
                {cerealMismatch}
              </Aviso>
            )}
            <Boton
              variante="primaria" tamano="grande"
              disabled={busy || Boolean(cerealMismatch)}
            >
              {busy ? 'Guardando…' : 'Guardar descarga'}
            </Boton>
          </form>
        </>
      )}
      {destination.tipo === 'camion' && (
        <CapacitySummary destination={destination} total={total} />
      )}
      {isProvider && isEmpty && (
        <Boton
          variante="peligro" tamano="grande" className={estilos.eliminarVacio}
          type="button"
          disabled={busy}
          onClick={onDelete}
        >
          Eliminar {destination.tipo === 'camion' ? 'camión' : 'destino'} (no
          tiene descargas)
        </Boton>
      )}
      {isProvider && !isEmpty && destination.tipo !== 'camion' && (
        <form className={estilos.cierreConHumedad} onSubmit={handleClose}>
          <label>
            Humedad de cierre (%)
            <input
              autoComplete="off"
              inputMode="decimal"
              maxLength={4}
              pattern={PATRON_HUMEDAD}
              placeholder="Ej.: 13.2"
              required
              title={ERROR_HUMEDAD}
              type="text"
              value={closingHumidity}
              onChange={(event) => onClosingHumidityChange(formatearEntradaHumedad(event.target.value))}
            />
          </label>
          <Boton
            variante="peligro"
            type="submit"
            disabled={busy || leerHumedad(closingHumidity) === null}
          >
            Cerrar silo con humedad
          </Boton>
        </form>
      )}
      {/* Se puede eliminar cualquier destino en cualquier momento, tenga o no descargas. */}
      {isProvider && !isEmpty && (
        <div className={estilos.acciones}>
          {destination.tipo === 'camion' && (
            <Boton
              variante={limitReached ? 'peligro' : 'enlace'}
              tamano={limitReached ? 'grande' : undefined}
              className={unirClases(estilos.cerrar, limitReached && estilos.urgente)}
              type="button"
              disabled={busy}
              onClick={() => onClose('')}
            >
              Cerrar camión
            </Boton>
          )}
          <Boton
            variante="enlacePeligro"
            className={estilos.eliminar}
            type="button"
            disabled={busy}
            onClick={onDelete}
          >
            Eliminar {destination.tipo === 'camion' ? 'camión' : 'destino'}
          </Boton>
        </div>
      )}
    </TarjetaDestino>
  )
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M15 3a1 1 0 0 1 .7 1.7L14.4 6l2.3 4.6 1.6.4a1 1 0 0 1 .5 1.7L15.4 16l3.3 3.3a1 1 0 0 1-1.4 1.4L14 17.4l-3.3 3.4a1 1 0 0 1-1.7-.5l-.4-1.6L4 16.4a1 1 0 0 1-.2-1.7l.1-.1L8 10.5 12.3 4.3A1 1 0 0 1 13 4z"
      />
    </svg>
  )
}

export function CapacitySummary({
  destination,
  total,
}: {
  destination: Destino
  total: number
}) {
  if (destination.capacidadKilos === null) {
    return <p className={estilos.limite}>No hay un límite configurado.</p>
  }

  const difference = total - destination.capacidadKilos
  const state = difference < 0 ? estilos.faltan : difference > 0 ? estilos.excedido : estilos.justo
  const label =
    difference < 0
      ? `Faltan ${formatearKilos(Math.abs(difference))} kg para el límite`
      : difference > 0
        ? `Se pasó ${formatearKilos(difference)} kg del límite`
        : 'Llegó justo al límite'

  return (
    <p className={unirClases(estilos.limite, state)}>
      Límite: {formatearKilos(destination.capacidadKilos)} kg · {label}
    </p>
  )
}

export function HumiditySummary({ destination }: { destination: Destino }) {
  // El promedio usa todas las lecturas: las de etapas anteriores (cuando el
  // destino se reactivó) y las actuales.
  const previous = destination.historialHumedad ?? []
  const readings = [
    ...previous.flatMap((session) => [session.inicial, session.cierre]),
    destination.humedadInicial,
    destination.humedadCierre,
  ].filter((value): value is number => value !== null)
  const average =
    destination.humedadCierre !== null && readings.length > 0
      ? readings.reduce((sum, value) => sum + value, 0) / readings.length
      : null

  return (
    <dl className={estilos.humedad}>
      <div>
        <dt>Humedad inicial</dt>
        <dd>
          {destination.humedadInicial === null
            ? 'Sin dato'
            : formatearHumedad(destination.humedadInicial)}
          {destination.humedadInicialEn
            ? ` · ${new Date(destination.humedadInicialEn).toLocaleString('es-AR')}`
            : ''}
        </dd>
      </div>
      <div>
        <dt>Humedad de cierre</dt>
        <dd>
          {destination.humedadCierre === null
            ? 'Pendiente'
            : formatearHumedad(destination.humedadCierre)}
          {destination.humedadCierreEn
            ? ` · ${new Date(destination.humedadCierreEn).toLocaleString('es-AR')}`
            : ''}
        </dd>
      </div>
      {previous.map((session, index) => (
        <div key={index}>
          <dt>Etapa anterior {index + 1}</dt>
          <dd>
            {session.inicial === null ? 'Sin dato' : formatearHumedad(session.inicial)} →{' '}
            {session.cierre === null ? 'Sin cierre' : formatearHumedad(session.cierre)}
          </dd>
        </div>
      ))}
      <div>
        <dt>Promedio</dt>
        <dd>{average === null ? 'Pendiente' : formatearHumedad(average)}</dd>
      </div>
    </dl>
  )
}
