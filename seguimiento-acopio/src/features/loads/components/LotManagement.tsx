import { useState } from 'react'
import type { FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { cerealOptions } from '../types'
import type { Destino, Lote, CambiosLote } from '../types'
import { unirClases } from '@/shared/utils/unirClases'
import { FilaAcciones } from './FilaAcciones'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './LotManagement.module.css'

type LotManagementProps = {
  className?: string
  lots: Lote[]
  destinations: Destino[]
  busy: string
  onRename: (lot: Lote, name: string) => void
  onUpdate: (lot: Lote, changes: CambiosLote) => void
  onDelete: (lot: Lote) => void
}

export function LotManagement({
  className,
  lots,
  destinations,
  busy,
  onRename,
  onUpdate,
  onDelete,
}: LotManagementProps) {
  if (lots.length === 0) return null

  return (
    <details className={unirClases(estilos.lotes, className)}>
      <summary>Administrar lotes</summary>
      <ul>
        {lots.map((lot) => (
          <LotRow
            key={lot.id}
            lot={lot}
            hasActiveDestinations={destinations.some(
              (destination) =>
                destination.loteId === lot.id &&
                destination.estado === 'activo' &&
                destination.eliminadoEn === null,
            )}
            isLastActiveLot={lots.length === 1}
            busy={busy === lot.id}
            onRename={onRename}
            onUpdate={onUpdate}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </details>
  )
}

function LotRow({
  lot,
  hasActiveDestinations,
  isLastActiveLot,
  busy,
  onRename,
  onUpdate,
  onDelete,
}: {
  lot: Lote
  hasActiveDestinations: boolean
  isLastActiveLot: boolean
  busy: boolean
  onRename: LotManagementProps['onRename']
  onUpdate: LotManagementProps['onUpdate']
  onDelete: LotManagementProps['onDelete']
}) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(lot.nombre)
  const [cereal, setCereal] = useState(lot.cereal ?? '')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (name.trim() !== lot.nombre) onRename(lot, name)
    if (cereal && cereal !== lot.cereal) onUpdate(lot, { cereal })
    setEditing(false)
  }

  return (
    <li>
      {editing ? (
        <form className={estilos.edicion} onSubmit={submit}>
          <input
            maxLength={120}
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label={`Nombre del lote ${lot.nombre}`}
          />
          <select
            value={cereal}
            aria-label="Cereal del lote"
            onChange={(event) => setCereal(event.target.value)}
          >
            {!lot.cereal && <option value="">Sin cereal</option>}
            {cerealOptions.map((option) => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
          <Boton variante="secundaria" tamano="chico" type="submit" disabled={busy}>
            Guardar
          </Boton>
        </form>
      ) : (
        <>
          <span>
            {lot.nombre}
            {lot.cereal ? ` · ${lot.cereal}` : ''}
            {lot.hectareas ? ` · ${lot.hectareas} ha` : ''}
          </span>
          <FilaAcciones>
            <Boton
              variante="enlace"
              type="button"
              disabled={busy}
              onClick={() => {
                setName(lot.nombre)
                setCereal(lot.cereal ?? '')
                setEditing(true)
              }}
            >
              Editar
            </Boton>
            <Boton
              variante="enlacePeligro"
              type="button"
              disabled={busy || hasActiveDestinations || isLastActiveLot}
              title={
                hasActiveDestinations
                  ? 'Cerrá o eliminá los destinos activos antes de eliminar el lote.'
                  : isLastActiveLot
                    ? 'El trabajo debe conservar al menos un lote activo.'
                  : undefined
              }
              onClick={() => onDelete(lot)}
            >
              Eliminar
            </Boton>
          </FilaAcciones>
        </>
      )}
      {hasActiveDestinations && (
        <TextoSuave chico>Tiene destinos activos; no se puede eliminar todavía.</TextoSuave>
      )}
      {isLastActiveLot && (
        <TextoSuave chico>El trabajo debe conservar al menos un lote activo.</TextoSuave>
      )}
    </li>
  )
}
