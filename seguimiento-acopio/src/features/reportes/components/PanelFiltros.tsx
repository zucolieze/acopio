import type { ReactNode } from 'react'
import { Boton } from '@/shared/ui/Boton'
import estilos from './PanelFiltros.module.css'

/** Grilla de filtros (cada hijo es un `<label>` con su campo) y "Limpiar filtros". */
export function PanelFiltros({
  hayFiltros,
  alLimpiar,
  children,
}: {
  hayFiltros: boolean
  alLimpiar: () => void
  children: ReactNode
}) {
  return (
    <fieldset className={estilos.filtros}>
      <legend className="sr-only">Filtros</legend>
      {children}
      <div className={estilos.limpiar}>
        <Boton variante="silenciosa" tamano="chico" type="button" disabled={!hayFiltros} onClick={alLimpiar}>
          Limpiar filtros
        </Boton>
      </div>
    </fieldset>
  )
}

export type OpcionFiltro = { id: string; etiqueta: string }

/** Un filtro de lista: "Todos" más las opciones que quedan con los otros filtros. */
export function FiltroLista({
  etiqueta,
  todos,
  valor,
  opciones,
  alCambiar,
}: {
  etiqueta: string
  todos: string
  valor: string
  opciones: OpcionFiltro[]
  alCambiar: (valor: string) => void
}) {
  // Si lo elegido ya no está entre las opciones (por otro filtro), se sigue mostrando.
  const sinOpcion = valor !== '' && !opciones.some((opcion) => opcion.id === valor)
  return (
    <label className={estilos.campo}>
      {etiqueta}
      <select value={valor} onChange={(evento) => alCambiar(evento.target.value)}>
        <option value="">{todos}</option>
        {sinOpcion && <option value={valor}>Sin resultados con los otros filtros</option>}
        {opciones.map((opcion) => (
          <option key={opcion.id} value={opcion.id}>
            {opcion.etiqueta}
          </option>
        ))}
      </select>
    </label>
  )
}

export function FiltroFecha({
  etiqueta,
  valor,
  minimo,
  maximo,
  alCambiar,
}: {
  etiqueta: string
  valor: string
  minimo?: string
  maximo?: string
  alCambiar: (valor: string) => void
}) {
  return (
    <label className={estilos.campo}>
      {etiqueta}
      <input
        type="date"
        value={valor}
        min={minimo || undefined}
        max={maximo || undefined}
        onChange={(evento) => alCambiar(evento.target.value)}
      />
    </label>
  )
}
