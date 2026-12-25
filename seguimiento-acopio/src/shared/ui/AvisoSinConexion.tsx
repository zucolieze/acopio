import estilos from './AvisoSinConexion.module.css'

/** Franja arriba de la pantalla mientras no hay red. No tapa ni reemplaza nada. */
export function AvisoSinConexion() {
  return (
    <p className={estilos.franja} role="status">
      Sin conexión. Lo que cargues no se guarda hasta que vuelva la señal.
    </p>
  )
}
