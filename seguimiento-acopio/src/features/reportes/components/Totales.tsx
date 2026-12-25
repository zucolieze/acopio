import type { ReactNode } from 'react'
import estilos from './Totales.module.css'

/** Totales de lo filtrado y, al costado, las acciones (por ejemplo, exportar). */
export function Totales({
  datos,
  children,
}: {
  datos: Array<{ etiqueta: string; valor: string }>
  children: ReactNode
}) {
  return (
    <div className={estilos.totales}>
      <dl aria-live="polite">
        {datos.map((dato) => (
          <div key={dato.etiqueta}>
            <dt>{dato.etiqueta}</dt>
            <dd>{dato.valor}</dd>
          </div>
        ))}
      </dl>
      <div className={estilos.acciones}>{children}</div>
    </div>
  )
}
