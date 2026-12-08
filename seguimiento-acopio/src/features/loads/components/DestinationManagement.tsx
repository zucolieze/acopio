import { useState } from 'react'
import type { FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import type { CambiosDestino, Destino, Lote } from '../types'
import type { TipoDestino } from '@/shared/types/dominio'
import { cerealOptions, destinationLabels } from '../types'
import { esPatenteArgentina, normalizarPatente } from '@/shared/utils/patentes'
import {
  formatearEntradaHumedad,
  humedadAEntrada,
  ERROR_HUMEDAD,
  PATRON_HUMEDAD,
  leerHumedad,
} from '@/shared/utils/humedad'
import { FilaAcciones } from './FilaAcciones'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './DestinationManagement.module.css'

type DestinationManagementProps = {
  destination: Destino
  lots: Lote[]
  busy: boolean
  onSave: (changes: CambiosDestino) => void
  onChangeLotCereal: (lot: Lote, cereal: string) => void
  onDelete: () => void
}

export function DestinationManagement({
  destination,
  lots,
  busy,
  onSave,
  onChangeLotCereal,
  onDelete,
}: DestinationManagementProps) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(destination.nombre)
  const [lotId, setLotId] = useState(destination.loteId)
  const [cereal, setCereal] = useState(
    lots.find((lot) => lot.id === destination.loteId)?.cereal ?? '',
  )
  const [type, setType] = useState<TipoDestino>(destination.tipo)
  const [capacity, setCapacity] = useState(
    destination.capacidadKilos === null ? '' : String(destination.capacidadKilos),
  )
  const [openingHumidity, setOpeningHumidity] = useState(
    humedadAEntrada(destination.humedadInicial),
  )
  const [openingAt, setOpeningAt] = useState(
    destination.humedadInicialEn ? toLocalInputValue(destination.humedadInicialEn) : '',
  )
  const [closingHumidity, setClosingHumidity] = useState(
    humedadAEntrada(destination.humedadCierre),
  )
  const [closingAt, setClosingAt] = useState(
    destination.humedadCierreEn ? toLocalInputValue(destination.humedadCierreEn) : '',
  )
  const [closedAt, setClosedAt] = useState(
    destination.cerradoEn ? toLocalInputValue(destination.cerradoEn) : '',
  )

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (
      type === 'camion' &&
      name !== destination.nombre &&
      !esPatenteArgentina(name) &&
      !window.confirm(
        `La patente ${name} no tiene el formato argentino (ABC123 o AA123BB). ¿Es de otro país y la querés guardar así?`,
      )
    ) {
      return
    }
    const changes: CambiosDestino = {
      loteId: lotId,
      tipo: type,
      nombre: name.trim(),
      capacidadKilos: type === 'camion' ? parseOptionalNumber(capacity) : null,
      humedadInicial:
        type === 'camion' ? null : leerHumedad(openingHumidity),
      humedadInicialEn:
        type === 'camion' || !openingAt ? null : new Date(openingAt),
      humedadCierre:
        type === 'camion' ? null : leerHumedad(closingHumidity),
      humedadCierreEn:
        type === 'camion' || !closingAt ? null : new Date(closingAt),
      cerradoEn: closedAt ? new Date(closedAt) : null,
    }
    onSave(changes)
    const lot = lots.find((item) => item.id === lotId)
    if (lot && cereal && cereal !== lot.cereal) onChangeLotCereal(lot, cereal)
    setEditing(false)
  }

  return (
    <div className={estilos.gestion}>
      <FilaAcciones>
        <Boton
          variante="enlace"
          type="button"
          onClick={() => setEditing((current) => !current)}
          disabled={busy}
        >
          {editing ? 'Cancelar edición' : 'Editar destino'}
        </Boton>
        <Boton
          variante="enlacePeligro"
          type="button"
          onClick={onDelete}
          disabled={busy || destination.eliminadoEn !== null}
        >
          Eliminar destino
        </Boton>
      </FilaAcciones>
      {editing && (
        <form className={estilos.edicion} onSubmit={handleSubmit}>
          <label>
            {type === 'camion' ? 'Patente' : 'Nombre'}
            <input
              autoCapitalize={type === 'camion' ? 'characters' : undefined}
              maxLength={type === 'camion' ? 10 : 120}
              minLength={type === 'camion' ? 4 : undefined}
              required
              value={name}
              onChange={(event) =>
                setName(
                  type === 'camion'
                    ? normalizarPatente(event.target.value)
                    : event.target.value,
                )
              }
            />
          </label>
          <label>
            Lote
            <select
              required
              value={lotId}
              onChange={(event) => {
                setLotId(event.target.value)
                setCereal(lots.find((lot) => lot.id === event.target.value)?.cereal ?? '')
              }}
            >
              {lots.map((lot) => (
                <option
                  key={lot.id}
                  value={lot.id}
                  disabled={lot.eliminadoEn !== null && lot.id !== destination.loteId}
                >
                  {lot.nombre}{lot.cereal ? ` · ${lot.cereal}` : ''}
                  {lot.eliminadoEn ? ' (eliminado)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cereal del lote
            <select value={cereal} onChange={(event) => setCereal(event.target.value)}>
              {!cereal && <option value="">Sin cereal</option>}
              {cerealOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
            <TextoSuave como="span" chico>
              Cambia el cereal de todo el lote. No se permite si quedaría mezclado en un destino.
            </TextoSuave>
          </label>
          <label>
            Tipo de destino
            <select
              value={type}
              onChange={(event) => {
                const nextType = event.target.value as TipoDestino
                setType(nextType)
                if (nextType === 'camion') {
                  setName((current) =>
                    normalizarPatente(current),
                  )
                }
              }}
            >
              {(Object.keys(destinationLabels) as TipoDestino[]).map((value) => (
                <option key={value} value={value}>{destinationLabels[value]}</option>
              ))}
            </select>
          </label>
          {type === 'camion' ? (
            <label>
              Límite de carga (kg)
              <input
                inputMode="decimal"
                min="0.01"
                required
                step="0.01"
                type="number"
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
              />
            </label>
          ) : (
            <>
              <label>
                Humedad inicial (%)
                <input
                  autoComplete="off"
                  inputMode="decimal"
                  maxLength={4}
                  pattern={PATRON_HUMEDAD}
                  placeholder="Ej.: 14.5"
                  required
                  title={ERROR_HUMEDAD}
                  type="text"
                  value={openingHumidity}
                  onChange={(event) => setOpeningHumidity(formatearEntradaHumedad(event.target.value))}
                />
              </label>
              <label>
                Fecha y hora de humedad inicial
                <input
                  required
                  type="datetime-local"
                  value={openingAt}
                  onChange={(event) => setOpeningAt(event.target.value)}
                />
              </label>
              {destination.estado === 'cerrado' && (
                <>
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
                      onChange={(event) => setClosingHumidity(formatearEntradaHumedad(event.target.value))}
                    />
                  </label>
                  <label>
                    Fecha y hora de humedad de cierre
                    <input
                      required
                      type="datetime-local"
                      value={closingAt}
                      onChange={(event) => setClosingAt(event.target.value)}
                    />
                  </label>
                </>
              )}
            </>
          )}
          {destination.estado === 'cerrado' && (
            <label>
              Fecha y hora de cierre
              <input
                required
                type="datetime-local"
                value={closedAt}
                onChange={(event) => setClosedAt(event.target.value)}
              />
            </label>
          )}
          <Boton variante="secundaria" type="submit" disabled={busy}>
            Guardar cambios
          </Boton>
        </form>
      )}
    </div>
  )
}

function parseOptionalNumber(value: string) {
  if (!value.trim()) return null
  const number = Number(value.replace(',', '.'))
  return Number.isFinite(number) ? number : null
}

function toLocalInputValue(date: Date) {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return localDate.toISOString().slice(0, 16)
}
