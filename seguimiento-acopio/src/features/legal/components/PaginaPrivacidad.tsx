import { Link } from 'react-router'
import { DocumentoLegal } from './DocumentoLegal'
import { Pendiente } from './Pendiente'

/** `/privacidad`: borrador de la política de privacidad (se ve sin sesión). */
export function PaginaPrivacidad() {
  return (
    <DocumentoLegal titulo="Política de privacidad" actualizado="25 de diciembre de 2026">
      <p>
        Acopio es una app para registrar las descargas de cereal (camión, silo y
        silobolsa) y compartir los kilos con el grupo de trabajo. Esta política
        explica qué datos guarda, para qué los usa y quién los ve.
      </p>
      <p>
        Responsable de los datos: <Pendiente>razón social o nombre del responsable</Pendiente>,{' '}
        <Pendiente>CUIT y domicilio</Pendiente>. Contacto:{' '}
        <Pendiente>correo de contacto</Pendiente>.
      </p>

      <h2>Qué datos guardamos</h2>
      <ul>
        <li>
          <strong>Tu cuenta:</strong> correo electrónico y nombre. Si entrás con
          contraseña, se guarda cifrada; no la podemos ver. Si entrás con Google,
          Google nos comparte tu nombre, tu correo y tu foto de perfil; la app usa
          el nombre y el correo.
        </li>
        <li>
          <strong>Lo que cargás en un trabajo:</strong> nombre del trabajo, campos,
          lotes (nombre, cereal y hectáreas), destinos (tipo, patente o nombre,
          límite de kilos y humedad), descargas (kilos, fecha y hora, lote y quién
          la cargó) y descargas de otros dueños que sumes a un lote.
        </li>
        <li>
          <strong>Historial de cambios:</strong> cada alta, edición o eliminación
          queda registrada con la fecha y la persona que la hizo, para que el grupo
          pueda revisar qué pasó.
        </li>
        <li>
          <strong>Datos técnicos:</strong> los servicios que usamos registran datos
          de conexión (por ejemplo la dirección IP y la fecha de cada ingreso) para
          funcionar y por seguridad.
        </li>
        <li>
          <strong>En tu dispositivo:</strong> la app guarda tu sesión, la modalidad
          elegida y la última pantalla que usaste, para volver ahí al abrirla. Se
          borran al cerrar sesión. No usamos cookies de publicidad ni de
          seguimiento.
        </li>
      </ul>

      <h2>Para qué los usamos</h2>
      <ul>
        <li>Para que puedas entrar a tu cuenta y usar la app.</li>
        <li>Para mostrar los kilos, destinos y lotes a tu grupo de trabajo, en vivo.</li>
        <li>Para mandarte correos de ingreso o de recuperación de contraseña cuando los pedís.</li>
      </ul>
      <p>No vendemos tus datos ni los usamos para publicidad.</p>

      <h2>Quién los ve</h2>
      <ul>
        <li>
          Las personas que forman parte de un trabajo ven lo que se carga en ese
          trabajo, junto con el nombre de quien lo cargó. Alguien se suma a un
          trabajo solo con su código de invitación.
        </li>
        <li>
          Nadie fuera del trabajo puede ver sus datos: la base de datos lo impide
          con permisos por trabajo.
        </li>
        <li>
          Usamos estos servicios para que la app funcione: Supabase (base de datos
          e ingreso), Vercel (publicación de la app) y Google (si elegís entrar con
          Google). Guardan los datos en sus servidores, que pueden estar fuera de
          Argentina. <Pendiente>confirmar la región de los servidores de Supabase</Pendiente>
        </li>
      </ul>

      <h2>Cuánto tiempo los guardamos</h2>
      <p>
        Mientras tengas la cuenta. Cuando se elimina una descarga, un destino o un
        trabajo, deja de verse, pero el movimiento queda en el historial del
        trabajo. Cuando eliminás tu cuenta, se borran en el momento tu correo, tu
        nombre y tu lugar en cada trabajo, y dejan de verse los trabajos donde eras
        la única persona. Lo que cargaste en un trabajo compartido queda en ese
        trabajo, sin tu nombre, para no alterar las cuentas del grupo.{' '}
        <Pendiente>confirmar este criterio y cuánto tardan en borrarse las copias de seguridad de Supabase</Pendiente>
      </p>

      <h2>Tus derechos y cómo pedir la baja</h2>
      <p>
        Podés eliminar tu cuenta desde la app, en <strong>Mi cuenta</strong>. Los
        pasos están en <Link to="/eliminar-cuenta">Eliminar tu cuenta</Link>.
      </p>
      <p>
        También podés pedir ver, corregir o borrar tus datos, o dar de baja tu
        cuenta, escribiendo a <Pendiente>correo de contacto</Pendiente>. Te respondemos
        dentro de los{' '}
        <Pendiente>plazo de respuesta, por ejemplo 10 días hábiles</Pendiente>.
      </p>
      <p>
        <Pendiente>
          revisar con un abogado: en Argentina rige la Ley 25.326 de Protección de
          los Datos Personales; la autoridad de control es la Agencia de Acceso a la
          Información Pública (AAIP)
        </Pendiente>
      </p>

      <h2>Cambios en esta política</h2>
      <p>
        Si cambiamos esta política, actualizamos la fecha de arriba y, si el
        cambio es importante, te avisamos en la app. Ver también los{' '}
        <Link to="/terminos">términos de uso</Link>.
      </p>
    </DocumentoLegal>
  )
}
