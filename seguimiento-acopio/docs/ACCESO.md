# Acceso a la app

## Formas de entrar

- **Google:** botón "Continuar con Google".
- **Enlace por correo:** sin contraseña; la cuenta se crea sola la primera vez.
- **Correo y contraseña:** como alternativa, con recuperación de contraseña por
  correo. Se mantiene: ver [la decisión](decisiones/ingreso-con-contrasena.md).

El registro está abierto a cualquiera ([decisión](decisiones/registro-abierto.md)):
sin un código de invitación, una cuenta nueva no ve trabajos de otras personas.

Si la persona entra sin nombre (por ejemplo con el enlace por correo), la app se
lo pide una sola vez. Google ya trae el nombre. La app se puede instalar como PWA
desde el enlace del sitio: en la pantalla de ingreso hay un botón o, en iPhone,
las instrucciones para "Agregar a pantalla de inicio". La pantalla de ingreso
muestra la versión de la app (ver [DEPLOY.md](DEPLOY.md)) y enlaza a las páginas
legales.

Después de entrar se elige la **modalidad** (carrero u observador). El rol no es
de la cuenta: se elige al entrar y es por trabajo. La modalidad de admin de
prueba está descripta en [SEGURIDAD.md](SEGURIDAD.md).

## Páginas legales

`/privacidad` (política de privacidad) y `/terminos` (términos de uso) se ven
sin sesión. Las piden la pantalla de consentimiento de Google y la ficha de Play
Store. Son borradores: lo que falta completar se ve marcado como **TODO** (razón
social, CUIT y domicilio, correo de contacto, región de los servidores, plazos,
precio y jurisdicción). El texto está en `src/features/legal/components/`.
Conviene que lo revise un abogado antes de publicar.

## Adónde vuelve la app después de entrar

Google, el enlace por correo y la recuperación de contraseña vuelven a la raíz
del sitio (`/`) con la sesión en la URL. Mientras Supabase la lee, la app muestra
"Cargando Acopio…". Después decide según el estado de la persona:

| Estado | Pantalla |
|---|---|
| Volvió de "Olvidé mi contraseña" | Elegir contraseña nueva |
| Sin nombre guardado | "¿Cómo te llamás?" y después sigue |
| Llegó con un enlace de invitación (`/unirse/<código>`) | Modalidad y después "Sumarme" con el código cargado |
| Ya usó la app en este dispositivo | Donde estaba (por ejemplo `/trabajos/<id>/historial`) |
| Sin modalidad elegida en este dispositivo | Modalidad |

Probado en local con el enlace por correo, que vuelve por el mismo camino que
Google: persona nueva con invitación, persona que ya usaba la app y cuya sesión
venció, recuperación de contraseña y enlace ya usado.

## Mensajes de error

| Caso | Mensaje |
|---|---|
| Canceló en Google | Cancelaste el ingreso con Google. Podés probar de nuevo o entrar con tu correo. |
| Enlace vencido o ya usado | El enlace venció o ya se usó. Pedí uno nuevo. |
| Contraseña con correo sin confirmar | Tu correo todavía no está confirmado. Abrí el enlace que te mandamos (mirá también en Spam) y después iniciá sesión. |
| Google con correo sin verificar | Falta confirmar tu correo. Te mandamos un enlace para verificarlo; abrilo y después probá de nuevo. |
| Ingreso con Google interrumpido | El ingreso con Google se interrumpió. Probá de nuevo. |
| Sin conexión (cualquier forma de entrar) | No hay conexión con el servidor. Revisá tu internet y probá de nuevo. |
| Google apagado en Supabase | Entrar con Google todavía no está disponible. Usá el enlace por correo o tu contraseña. |
| Correo que el servicio de correo no acepta | Todavía no podemos mandar correos a esa dirección. Entrá con Google o con tu contraseña. |

Los mensajes están en `features/acceso/model/repositorioAcceso.ts`. El error que
trae la URL al volver se lee del hash y de la consulta, se muestra una vez y se
borra de la URL. Antes de salir hacia Google, la app revisa que haya conexión y
que Google esté activo (`/auth/v1/settings`). Si no lo hiciera, Supabase
mostraría una página de error en inglés.

## La app instalada (PWA) y el regreso desde Google

**Sin verificar en dispositivos.** Esto es lo que se espera según cómo funcionan
las PWA en cada sistema. Hay que confirmarlo con la prueba de abajo y anotar el
resultado acá.

- **Android (Chrome):** la página de Google se abre dentro de la app instalada,
  con una barra arriba. Al volver al dominio de Acopio, la barra desaparece y la
  sesión queda en la app. Los enlaces del correo pueden abrir la app instalada
  o el navegador, según el teléfono.
- **iPhone (Safari, "Agregar a pantalla de inicio"):** la app instalada guarda
  la sesión aparte de Safari. Google se abre en una ventana del navegador dentro
  de la app; al volver, puede que la sesión quede en esa ventana y no en la app.
  Los enlaces del correo se abren en Safari, así que la sesión queda en Safari y
  no en la app instalada. En iPhone, lo más seguro dentro de la app instalada es
  entrar con contraseña.

Prueba, en el dominio de producción o en un Preview con Google activo:

1. Instalar la app y abrirla desde el ícono.
2. "Continuar con Google", elegir la cuenta y anotar si vuelve a la app con la
   sesión iniciada o queda en el navegador.
3. Cerrar sesión, pedir el enlace por correo, abrirlo desde la app de correo y
   anotar dónde se abre y si la app instalada queda con la sesión.
4. Repetir en Android y en iPhone.

| Prueba | Android | iPhone |
|---|---|---|
| Google vuelve a la app con sesión | pendiente | pendiente |
| Enlace por correo deja la sesión en la app | pendiente | pendiente |

## Probar Google en local (opcional)

En local Google está apagado y el botón muestra "todavía no está disponible".
Para probarlo hace falta un cliente OAuth de Google propio:

1. En Google Cloud, en el cliente OAuth de desarrollo, agregá como *Authorized
   redirect URI* `http://127.0.0.1:54321/auth/v1/callback`.
2. Creá `supabase/.env` (lo ignora git) con
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=...` y
   `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=...`.
3. En `supabase/config.toml`, en `[auth.external.google]`, poné
   `enabled = true`, `client_id = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)"`
   y `secret = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)"`. No lo commitees
   así: sin esas variables, `supabase start` falla para los demás.
4. Reiniciá el stack (`npm.cmd run db:stop` y `npm.cmd run db:start`) y abrí la
   app en `http://localhost:5173`. Es el único puerto que acepta el Supabase
   local como regreso.

## Pasos en Supabase (proyecto remoto)

Los hace el responsable del proyecto desde el panel de Supabase. Donde dice
`<dominio>` va el dominio de producción (hoy el de Vercel; mejor uno propio, ver
Google Cloud), y `<ref>` es el identificador del proyecto de Supabase.

1. **URLs** (Authentication > URL Configuration):
   - *Site URL:* `https://<dominio>`.
   - *Redirect URLs:* `https://<dominio>/**`, las previews de Vercel
     (`https://*-<equipo-de-vercel>.vercel.app/**`), `http://localhost:5173/**`
     y `http://localhost:4173/**` (`npm run preview`).
   - Si una dirección no está en la lista, Supabase manda a la *Site URL*: desde
     un Preview se terminaría entrando a producción.
2. **Google** (Authentication > Sign In / Providers > Google): activarlo y pegar
   el *Client ID* y el *Client Secret* del cliente OAuth de Google Cloud. Copiar
   la *Callback URL* que muestra (`https://<ref>.supabase.co/auth/v1/callback`)
   para Google Cloud.
3. **Correo** (Authentication > Sign In / Providers > Email):
   - Dejar activado el registro de cuentas nuevas: el registro sigue abierto.
   - Decidir si se pide confirmar el correo al crear una cuenta con contraseña
     (hoy está activado). La app ya maneja los dos casos.
   - Revisar el vencimiento de los enlaces: las plantillas dicen "vence en una
     hora", que es el valor por defecto.
4. **SMTP propio** (Authentication > Emails > SMTP Settings): el servicio de
   correo de Supabase solo manda a los miembros del equipo y tiene un límite muy
   bajo por hora. Configurar un proveedor (por ejemplo Resend o Brevo), con
   remitente "Acopio" y una dirección del dominio propio, y los registros SPF y
   DKIM que pida el proveedor. Después, subir el límite de correos por hora en
   Authentication > Rate Limits. Los enlaces son de un solo uso y algunos
   antivirus de correo los "gastan" al revisarlos; si pasa, la app muestra "El
   enlace venció" y se pide otro.
5. **Plantillas en español** (Authentication > Emails > Templates): copiar el
   asunto de `supabase/config.toml` y el HTML de `supabase/templates/`:

   | Plantilla en Supabase | Archivo |
   |---|---|
   | Confirm signup | `confirmacion.html` |
   | Magic Link | `enlace-ingreso.html` |
   | Reset Password | `recuperacion.html` |
   | Change Email Address | `cambio-correo.html` |

6. **Opcional, dominio propio para Supabase** (Settings > Custom Domains, con
   costo): sin esto, la pantalla de Google dice que se va a continuar a
   `<ref>.supabase.co` en lugar del dominio de Acopio.

## Pasos en Google Cloud

Los hace el responsable del proyecto en la consola de Google Cloud, en
"Google Auth Platform" (antes "OAuth consent screen").

1. **Proyecto:** crear uno para Acopio (o usar el existente) con una cuenta que
   vaya a quedar a cargo.
2. **Branding:**
   - Nombre de la app: Acopio.
   - Correo de soporte para usuarios.
   - Logo: imagen cuadrada en PNG o JPG de 120 × 120 px. Se puede exportar del
     ícono de la app (`public/pwa-512x512.svg`), que está en SVG.
   - Página principal: `https://<dominio>`.
   - Política de privacidad: `https://<dominio>/privacidad`.
   - Términos de uso: `https://<dominio>/terminos`.
   - Dominios autorizados: `<dominio>` y `<ref>.supabase.co`.
   - Correo de contacto del desarrollador.
3. **Audiencia:** tipo de usuario *Externo*. Mientras la app está "en prueba"
   solo entran las cuentas cargadas como usuarios de prueba (hasta 100).
4. **Acceso a datos (alcances):** solo `openid`, `.../auth/userinfo.email` y
   `.../auth/userinfo.profile`. Son alcances no sensibles: no piden la revisión
   de seguridad que exigen los alcances sensibles.
5. **Cliente OAuth** (Clientes > Crear cliente, tipo *Aplicación web*):
   - Orígenes autorizados de JavaScript: `https://<dominio>`.
   - URI de redireccionamiento autorizados: la *Callback URL* de Supabase
     (`https://<ref>.supabase.co/auth/v1/callback`).
   - Pegar el ID y el secreto en Supabase (paso 2 de la lista anterior).
6. **Pasar a producción** (Audiencia > Publicar app): con estos alcances no
   hace falta la verificación completa. Pero para que la pantalla de Google
   muestre el nombre y el logo de Acopio, Google pide **verificar la marca**:
   - Demostrar en Google Search Console, con la misma cuenta, que el dominio es
     propio. Conviene un dominio propio: un subdominio de `vercel.app` puede no
     servir para esta verificación.
   - Una página principal pública que explique qué hace la app y enlace a la
     política de privacidad. Hoy `/` lleva al ingreso, que tiene una
     descripción corta y los enlaces legales. Si Google lo rechaza, hace falta
     una página de presentación (anotado en [HOJA-DE-RUTA.md](HOJA-DE-RUTA.md)).
   - La política de privacidad en el mismo dominio, ya completa (sin los TODO).
   - La revisión suele tardar algunos días hábiles. Revisar los requisitos
     vigentes en la consola al hacerlo, porque Google los cambia.

## Estado de la configuración remota

En noviembre de 2026 se revisó que la confirmación de correo estaba activada y
el registro abierto a cualquiera, y que el ingreso con Google y el SMTP propio
todavía no estaban configurados. El responsable del proyecto confirmó el 8 de
diciembre de 2026 que no recuerda haber cambiado nada desde entonces. El panel de
Supabase no se volvió a mirar: se verifica en la revisión final del refactor
(ver [HOJA-DE-RUTA.md](HOJA-DE-RUTA.md)).
