import { useState, type ReactNode } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { etiquetasDestino } from '../tipos'
import type { Destino, Lote } from '../tipos'
import type { TipoDestino } from '@/shared/types/dominio'
import { ListaDestinos } from './ListaDestinos'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './BuscadorDestinos.module.css'

type PropsBuscadorDestinos = {
  destinos: Destino[]
  lotes: Lote[]
  /** Lotes de cada destino (un destino puede tener descargas de varios). */
  idsLotesDe: (destino: Destino) => string[]
  etiquetaLote: (loteId: string) => string
  renderizar: (destino: Destino) => ReactNode
}

const TAMANO_PAGINA = 8
const GRUPOS: { tipo: TipoDestino; etiqueta: string }[] = [
  { tipo: 'camion', etiqueta: 'Camiones' },
  { tipo: 'silo', etiqueta: 'Silos' },
  { tipo: 'silobolsa', etiqueta: 'Silobolsas' },
]

// Buscador de destinos: filtra por nombre, estado, tipo y lote, y agrupa por
// tipo (camiones, silos, silobolsas) con "Mostrar más" para que no se haga larga.
export function BuscadorDestinos({
  destinos,
  lotes,
  idsLotesDe,
  etiquetaLote,
  renderizar,
}: PropsBuscadorDestinos) {
  const [consulta, establecerConsulta] = useState('')
  const [estado, establecerEstado] = useState<'todos' | 'activo' | 'cerrado'>('todos')
  const [tipo, establecerTipo] = useState<TipoDestino | 'todos'>('todos')
  const [loteId, establecerLoteId] = useState('todos')
  const [visibles, establecerVisibles] = useState<Record<string, number>>({})

  const consultaNormalizada = consulta.trim().toLowerCase().replace(/\s+/g, '')
  const filtrando =
    consultaNormalizada !== '' || estado !== 'todos' || tipo !== 'todos' || loteId !== 'todos'

  const filtrados = destinos.filter(
    (destino) =>
      (!consultaNormalizada ||
        destino.nombre.toLowerCase().replace(/\s+/g, '').includes(consultaNormalizada)) &&
      (estado === 'todos' || destino.estado === estado) &&
      (tipo === 'todos' || destino.tipo === tipo) &&
      (loteId === 'todos' || idsLotesDe(destino).includes(loteId)),
  )

  const grupos = GRUPOS.map((grupo) => ({
    ...grupo,
    items: filtrados.filter((destino) => destino.tipo === grupo.tipo),
  })).filter((grupo) => grupo.items.length > 0)

  function limpiarFiltros() {
    establecerConsulta('')
    establecerEstado('todos')
    establecerTipo('todos')
    establecerLoteId('todos')
  }

  return (
    <section aria-label="Buscar destinos">
      <div className={estilos.filtros}>
        <label className={estilos.busqueda}>
          <span className="sr-only">Buscar por nombre o patente</span>
          <input
            type="search"
            autoComplete="off"
            placeholder="Buscar por nombre o patente"
            value={consulta}
            onChange={(evento) => establecerConsulta(evento.target.value)}
          />
        </label>
        <label>
          <span className="sr-only">Estado</span>
          <select value={estado} onChange={(evento) => establecerEstado(evento.target.value as typeof estado)}>
            <option value="todos">Estados</option>
            <option value="activo">Activos</option>
            <option value="cerrado">Cerrados</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Tipo</span>
          <select value={tipo} onChange={(evento) => establecerTipo(evento.target.value as typeof tipo)}>
            <option value="todos">Destinos</option>
            {GRUPOS.map((grupo) => (
              <option key={grupo.tipo} value={grupo.tipo}>
                {etiquetasDestino[grupo.tipo]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Lote</span>
          <select value={loteId} onChange={(evento) => establecerLoteId(evento.target.value)}>
            <option value="todos">Lotes</option>
            {lotes
              .filter((lote) => lote.eliminadoEn === null)
              .map((lote) => (
                <option key={lote.id} value={lote.id}>
                  {etiquetaLote(lote.id)}
                </option>
              ))}
          </select>
        </label>
      </div>
      <p className={estilos.cantidad} role="status">
        {filtrados.length === destinos.length
          ? `${destinos.length} ${destinos.length === 1 ? 'destino' : 'destinos'}`
          : `${filtrados.length} de ${destinos.length} destinos`}
        {filtrando && (
          <Boton variante="enlace" type="button" onClick={limpiarFiltros}>
            Limpiar filtros
          </Boton>
        )}
      </p>

      {grupos.length === 0 ? (
        <TextoSuave>No hay destinos que coincidan con la búsqueda.</TextoSuave>
      ) : (
        grupos.map((grupo, indice) => {
          const mostrados = visibles[grupo.tipo] ?? TAMANO_PAGINA
          return (
            <details
              className={estilos.grupo}
              key={`${grupo.tipo}-${filtrando}`}
              open={filtrando || indice === 0}
            >
              <summary>
                {grupo.etiqueta} ({grupo.items.length})
              </summary>
              <ListaDestinos className={estilos.listaGrupo}>
                {grupo.items.slice(0, mostrados).map((destino) => renderizar(destino))}
              </ListaDestinos>
              {grupo.items.length > mostrados && (
                <Boton
                  variante="secundaria" className={estilos.mas}
                  type="button"
                  onClick={() =>
                    establecerVisibles((actual) => ({ ...actual, [grupo.tipo]: mostrados + TAMANO_PAGINA }))
                  }
                >
                  Mostrar más ({grupo.items.length - mostrados} restantes)
                </Boton>
              )}
            </details>
          )
        })
      )}
    </section>
  )
}
