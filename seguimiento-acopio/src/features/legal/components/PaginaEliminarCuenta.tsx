import { Link, useLocation } from 'react-router'
import { DocumentoLegal } from './DocumentoLegal'
import { Pendiente } from './Pendiente'
import estilos from './PaginaEliminarCuenta.module.css'

/**
 * `/eliminar-cuenta`: cómo eliminar la cuenta y qué datos se borran. Se ve sin
 * sesión porque Play Store pide un enlace fuera de la app. La app llega acá
 * después de borrar una cuenta, con `cuentaEliminada` en el estado.
 */
export function PaginaEliminarCuenta() {
  const { state: estado } = useLocation() as { state: { cuentaEliminada?: boolean } | null }

  return (
    <DocumentoLegal titulo="Eliminar tu cuenta de Acopio" actualizado="25 de diciembre de 2026">
      {estado?.cuentaEliminada && (
        <p className={estilos.confirmacion} role="status">
          Listo: tu cuenta fue eliminada y se cerró la sesión en este dispositivo.
        </p>
      )}

      <h2>Desde la app</h2>
      <ol>
        <li>
          <Link to="/ingresar">Entrá a Acopio</Link> con tu cuenta.
        </li>
        <li>En la pantalla de modalidad o en el menú de trabajos, tocá <strong>Mi cuenta</strong>.</li>
        <li>
          En <strong>Eliminar mi cuenta</strong>, escribí ELIMINAR y tocá el botón.
          La cuenta se borra en el momento.
        </li>
      </ol>

      <h2>Si no podés entrar</h2>
      <p>
        Escribinos a <Pendiente>correo de contacto</Pendiente> desde el correo de la
        cuenta y pedí la baja. La borramos dentro de los{' '}
        <Pendiente>plazo, por ejemplo 10 días hábiles</Pendiente>.
      </p>

      <h2>Qué se borra</h2>
      <ul>
        <li>Tu cuenta: correo, nombre y contraseña o acceso con Google.</li>
        <li>Tu lugar en cada trabajo del que formabas parte.</li>
        <li>Los trabajos donde eras la única persona: dejan de verse.</li>
      </ul>

      <h2>Qué queda</h2>
      <p>
        Lo que cargaste en trabajos compartidos (descargas, destinos, lotes y el
        historial de cambios) queda para el resto del grupo, sin tu nombre, para
        no alterar las cuentas de nadie. Más detalles en la{' '}
        <Link to="/privacidad">política de privacidad</Link>.
      </p>
    </DocumentoLegal>
  )
}
