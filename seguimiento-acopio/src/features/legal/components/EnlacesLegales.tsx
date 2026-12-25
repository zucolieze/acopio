import { Link } from 'react-router'
import estilos from './EnlacesLegales.module.css'

/** Enlaces a la política de privacidad y a los términos de uso. */
export function EnlacesLegales() {
  return (
    <nav className={estilos.enlaces} aria-label="Información legal">
      <Link to="/privacidad">Privacidad</Link>
      <span aria-hidden="true">·</span>
      <Link to="/terminos">Términos de uso</Link>
    </nav>
  )
}
