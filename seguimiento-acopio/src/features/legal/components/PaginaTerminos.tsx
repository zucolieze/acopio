import { Link } from 'react-router'
import { DocumentoLegal } from './DocumentoLegal'
import { Pendiente } from './Pendiente'

/** `/terminos`: borrador de los términos de uso (se ve sin sesión). */
export function PaginaTerminos() {
  return (
    <DocumentoLegal titulo="Términos de uso" actualizado="25 de diciembre de 2026">
      <p>
        Estos términos rigen el uso de Acopio, la app para registrar las descargas
        de cereal y compartir los kilos con el grupo de trabajo. La ofrece{' '}
        <Pendiente>razón social o nombre del responsable</Pendiente>. Al crear una
        cuenta o usar la app, aceptás estos términos.
      </p>

      <h2>La cuenta</h2>
      <ul>
        <li>Podés entrar con Google, con un enlace por correo o con correo y contraseña.</li>
        <li>
          Sos responsable de lo que se hace con tu cuenta. No compartas tu
          contraseña; si creés que alguien más entró, cambiala.
        </li>
        <li>Usá un nombre que tu grupo reconozca: aparece en cada descarga que cargás.</li>
      </ul>

      <h2>Los trabajos y los datos que cargás</h2>
      <ul>
        <li>
          Quien crea un trabajo decide a quién le pasa el código de invitación.
          Quien tiene el código puede sumarse y ver lo que se carga en ese trabajo.
        </li>
        <li>
          Los datos que cargás son tuyos y de tu grupo. Sos responsable de que sean
          correctos y de tener permiso para cargarlos.
        </li>
        <li>
          Los kilos de la app son un registro de apoyo para el grupo. No reemplazan
          el ticket de balanza, la carta de porte ni ningún comprobante oficial.
        </li>
      </ul>

      <h2>Uso aceptable</h2>
      <p>
        No uses la app para cargar datos falsos con intención de engañar, para
        entrar a trabajos de los que no formás parte ni para afectar su
        funcionamiento.
      </p>

      <h2>Disponibilidad</h2>
      <p>
        Hacemos lo posible para que la app funcione siempre, pero puede haber
        cortes o errores. La app se ofrece tal como está, sin garantías.
        Recomendamos guardar los comprobantes de cada descarga.{' '}
        <Pendiente>definir el alcance de la responsabilidad con un abogado</Pendiente>
      </p>

      <h2>Precio</h2>
      <p>
        <Pendiente>indicar si la app es gratuita o tiene un costo</Pendiente>
      </p>

      <h2>Baja</h2>
      <p>
        Podés dejar de usar la app cuando quieras y{' '}
        <Link to="/eliminar-cuenta">eliminar tu cuenta</Link> desde{' '}
        <strong>Mi cuenta</strong>, o pedir la baja escribiendo a{' '}
        <Pendiente>correo de contacto</Pendiente>. Podemos suspender una
        cuenta que no cumpla estos términos. Qué pasa con tus datos está explicado
        en la <Link to="/privacidad">política de privacidad</Link>.
      </p>

      <h2>Cambios y ley aplicable</h2>
      <p>
        Si cambiamos estos términos, actualizamos la fecha de arriba y, si el
        cambio es importante, te avisamos en la app. Se rigen por las leyes de la
        República Argentina.{' '}
        <Pendiente>jurisdicción, por ejemplo los tribunales de tal ciudad</Pendiente>
      </p>
    </DocumentoLegal>
  )
}
