import estilos from './ResumenCelular.module.css'

export type ElementoResumen = { id: string; titulo: string; detalle: string; kilos: string }

const CANTIDAD_A_MOSTRAR = 10

/**
 * Versión corta para celular: los primeros elementos de lo filtrado. Desde
 * tablet no se muestra (ahí va la tabla).
 */
export function ResumenCelular({ elementos }: { elementos: ElementoResumen[] }) {
  const restantes = elementos.length - CANTIDAD_A_MOSTRAR
  return (
    <div className={estilos.resumen}>
      <p className={estilos.aviso}>
        La tabla completa está pensada para tablet o PC. Acá ves los primeros {CANTIDAD_A_MOSTRAR};
        con "Descargar para Excel" te llevás todo lo filtrado.
      </p>
      <ul className={estilos.lista}>
        {elementos.slice(0, CANTIDAD_A_MOSTRAR).map((elemento) => (
          <li key={elemento.id}>
            <span className={estilos.textos}>
              <strong>{elemento.titulo}</strong>
              <span>{elemento.detalle}</span>
            </span>
            <span className={estilos.kilos}>{elemento.kilos}</span>
          </li>
        ))}
      </ul>
      {restantes > 0 && (
        <p className={estilos.mas}>
          {restantes === 1 ? 'Y 1 más.' : `Y ${restantes} más.`}
        </p>
      )}
    </div>
  )
}
