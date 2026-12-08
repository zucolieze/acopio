import { useState } from 'react'
import type { FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { opcionesCereal } from '../tipos'
import type { Destino, Lote, CambiosLote } from '../tipos'
import { unirClases } from '@/shared/utils/unirClases'
import { FilaAcciones } from './FilaAcciones'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './GestionLotes.module.css'

type PropsGestionLotes = {
  className?: string
  lotes: Lote[]
  destinos: Destino[]
  ocupado: string
  alRenombrar: (lote: Lote, nombre: string) => void
  alActualizar: (lote: Lote, cambios: CambiosLote) => void
  alEliminar: (lote: Lote) => void
}

export function GestionLotes({
  className,
  lotes,
  destinos,
  ocupado,
  alRenombrar,
  alActualizar,
  alEliminar,
}: PropsGestionLotes) {
  if (lotes.length === 0) return null

  return (
    <details className={unirClases(estilos.lotes, className)}>
      <summary>Administrar lotes</summary>
      <ul>
        {lotes.map((lote) => (
          <ItemLote
            key={lote.id}
            lote={lote}
            tieneDestinosActivos={destinos.some(
              (destino) =>
                destino.loteId === lote.id &&
                destino.estado === 'activo' &&
                destino.eliminadoEn === null,
            )}
            esUltimoLoteActivo={lotes.length === 1}
            ocupado={ocupado === lote.id}
            alRenombrar={alRenombrar}
            alActualizar={alActualizar}
            alEliminar={alEliminar}
          />
        ))}
      </ul>
    </details>
  )
}

function ItemLote({
  lote,
  tieneDestinosActivos,
  esUltimoLoteActivo,
  ocupado,
  alRenombrar,
  alActualizar,
  alEliminar,
}: {
  lote: Lote
  tieneDestinosActivos: boolean
  esUltimoLoteActivo: boolean
  ocupado: boolean
  alRenombrar: PropsGestionLotes['alRenombrar']
  alActualizar: PropsGestionLotes['alActualizar']
  alEliminar: PropsGestionLotes['alEliminar']
}) {
  const [editando, establecerEditando] = useState(false)
  const [nombre, establecerNombre] = useState(lote.nombre)
  const [cereal, establecerCereal] = useState(lote.cereal ?? '')

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (nombre.trim() !== lote.nombre) alRenombrar(lote, nombre)
    if (cereal && cereal !== lote.cereal) alActualizar(lote, { cereal })
    establecerEditando(false)
  }

  return (
    <li>
      {editando ? (
        <form className={estilos.edicion} onSubmit={enviar}>
          <input
            maxLength={120}
            required
            value={nombre}
            onChange={(evento) => establecerNombre(evento.target.value)}
            aria-label={`Nombre del lote ${lote.nombre}`}
          />
          <select
            value={cereal}
            aria-label="Cereal del lote"
            onChange={(evento) => establecerCereal(evento.target.value)}
          >
            {!lote.cereal && <option value="">Sin cereal</option>}
            {opcionesCereal.map((opcion) => (
              <option key={opcion} value={opcion}>{opcion}</option>
            ))}
          </select>
          <Boton variante="secundaria" tamano="chico" type="submit" disabled={ocupado}>
            Guardar
          </Boton>
        </form>
      ) : (
        <>
          <span>
            {lote.nombre}
            {lote.cereal ? ` · ${lote.cereal}` : ''}
            {lote.hectareas ? ` · ${lote.hectareas} ha` : ''}
          </span>
          <FilaAcciones>
            <Boton
              variante="enlace"
              type="button"
              disabled={ocupado}
              onClick={() => {
                establecerNombre(lote.nombre)
                establecerCereal(lote.cereal ?? '')
                establecerEditando(true)
              }}
            >
              Editar
            </Boton>
            <Boton
              variante="enlacePeligro"
              type="button"
              disabled={ocupado || tieneDestinosActivos || esUltimoLoteActivo}
              title={
                tieneDestinosActivos
                  ? 'Cerrá o eliminá los destinos activos antes de eliminar el lote.'
                  : esUltimoLoteActivo
                    ? 'El trabajo debe conservar al menos un lote activo.'
                  : undefined
              }
              onClick={() => alEliminar(lote)}
            >
              Eliminar
            </Boton>
          </FilaAcciones>
        </>
      )}
      {tieneDestinosActivos && (
        <TextoSuave chico>Tiene destinos activos; no se puede eliminar todavía.</TextoSuave>
      )}
      {esUltimoLoteActivo && (
        <TextoSuave chico>El trabajo debe conservar al menos un lote activo.</TextoSuave>
      )}
    </li>
  )
}
