import type { ReactNode } from 'react'
import { unirClases } from '@/shared/utils/unirClases'
import type { Orden } from '../tipos'
import estilos from './TablaReportes.module.css'

export type ColumnaTabla<Fila, Columna extends string> = {
  id: Columna
  encabezado: string
  celda: (fila: Fila) => ReactNode
  /** Alinea a la derecha (kilos, humedades, cantidades). */
  numerica?: boolean
  /** Al elegirla, arranca de mayor a menor. Por defecto, las numéricas. */
  deMayorAMenor?: boolean
  /** Contenido de la fila de totales para esta columna. */
  total?: ReactNode
}

type PropsTablaReportes<Fila, Columna extends string> = {
  titulo: string
  columnas: ColumnaTabla<Fila, Columna>[]
  filas: Fila[]
  clave: (fila: Fila) => string
  orden: Orden<Columna>
  alOrdenar: (orden: Orden<Columna>) => void
  /** Texto de la primera celda de la fila de totales. */
  etiquetaTotal: string
}

/**
 * Tabla para tablet y PC; en celular no se muestra (ahí va `ResumenCelular`).
 * Cada encabezado ordena por su columna; un segundo clic invierte el orden.
 */
export function TablaReportes<Fila, Columna extends string>({
  titulo,
  columnas,
  filas,
  clave,
  orden,
  alOrdenar,
  etiquetaTotal,
}: PropsTablaReportes<Fila, Columna>) {
  return (
    <div className={estilos.contenedor} role="region" aria-label={titulo} tabIndex={0}>
      <table className={estilos.tabla}>
        <caption className="sr-only">{titulo}</caption>
        <thead>
          <tr>
            {columnas.map((columna) => {
              const activa = orden.columna === columna.id
              return (
                <th
                  key={columna.id}
                  scope="col"
                  className={unirClases(columna.numerica && estilos.numerica)}
                  aria-sort={activa ? (orden.ascendente ? 'ascending' : 'descending') : undefined}
                >
                  <button
                    className={unirClases(estilos.ordenar, activa && estilos.activa)}
                    type="button"
                    onClick={() =>
                      alOrdenar({
                        columna: columna.id,
                        // Los números y fechas arrancan de mayor a menor; los textos, de la A a la Z.
                        ascendente: activa
                          ? !orden.ascendente
                          : !(columna.deMayorAMenor ?? columna.numerica),
                      })
                    }
                  >
                    {columna.encabezado}
                    <span className={estilos.flecha} aria-hidden="true">
                      {activa ? (orden.ascendente ? '▲' : '▼') : '↕'}
                    </span>
                  </button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {filas.map((fila) => (
            <tr key={clave(fila)}>
              {columnas.map((columna) => (
                <td key={columna.id} className={unirClases(columna.numerica && estilos.numerica)}>
                  {columna.celda(fila)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            {columnas.map((columna, indice) => (
              <td key={columna.id} className={unirClases(columna.numerica && estilos.numerica)}>
                {indice === 0 ? etiquetaTotal : columna.total}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  )
}
