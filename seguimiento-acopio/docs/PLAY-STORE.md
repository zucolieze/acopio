# Publicación en Play Store

Acopio se publica como **PWA empaquetada** (Trusted Web Activity, TWA): una app
de Android que abre el sitio de Acopio a pantalla completa con Chrome, sin la
barra del navegador. No es una app nativa (ver
[decisiones/play-store-twa.md](decisiones/play-store-twa.md)).

Este documento es el diagnóstico de la Etapa 13: qué cumple la app, qué se hizo
en el código en esa etapa y qué tenés que hacer vos. Las pruebas manuales de lo
hecho están en [PRUEBAS-ETAPA-13.md](PRUEBAS-ETAPA-13.md).

**Requisitos consultados el 25 de diciembre de 2026** en las fuentes oficiales
de Google (lista al final). Google cambia estas reglas seguido: antes de cada
paso, revisá la página correspondiente. Lo que no se pudo confirmar en una
fuente oficial está marcado **(verificar)**.

## Resumen

| Tema | Estado |
|---|---|
| La PWA se puede instalar (manifest, service worker, HTTPS) | Hecho (Etapa 13); confirmalo en Chrome |
| Íconos PNG 192, 512 y "maskable" | Hecho |
| Manifest completo (`id`, `scope`, `lang`, capturas) | Hecho |
| `/.well-known/assetlinks.json` | Hecho con marcadores: pegás el paquete y la huella |
| Página "sin conexión" | Hecha |
| Eliminación de cuenta en la app y por URL web | Hecha (`/cuenta` y `/eliminar-cuenta`); falta publicar la migración |
| Política de privacidad pública | Hecha, con `TODO` que completás vos |
| Dominio propio | Recomendado (vos) |
| Cuenta de desarrollador, prueba cerrada, ficha, formularios | Vos |
| Generar y firmar el paquete | Vos, con Bubblewrap |

## Lo que la app ya cumple

- **HTTPS y service worker:** Vercel sirve todo por HTTPS y `vite-plugin-pwa`
  genera el service worker (`generateSW`), que responde las navegaciones con
  `index.html`. Chrome ya no exige service worker para instalar, pero la PWA lo
  tiene.
- **Manifest básico:** `name`, `short_name`, `description`, `display:
  standalone`, `theme_color` y `background_color`. No tiene
  `prefer_related_applications` (Chrome exige que no esté o sea `false`).
- **Rutas con URL propia** y recarga sin 404 (`vercel.json`): la TWA puede
  abrir cualquier pantalla.
- **Responsive:** celular, tablet y PC (Etapa 4).
- **Páginas públicas** `/privacidad` y `/terminos` (Etapa 11), visibles sin
  sesión. Son borradores con `TODO`.
- **Ingreso** con Google, enlace por correo y contraseña, con mensajes en
  español (Etapa 11). La configuración remota sigue pendiente (ver
  [ACCESO.md](ACCESO.md)).

## Lo que se hizo en el código (Etapa 13)

Esta era la lista de lo que faltaba. Todo quedó hecho en la rama de la Etapa 13.

1. **Íconos PNG.** Chrome pide en el manifest un ícono de 192 px y uno de
   512 px; hoy solo hay SVG. Además, Android recorta los íconos con distintas
   formas: hace falta uno con `purpose: "maskable"`, con el dibujo dentro de la
   zona segura (un círculo centrado de radio igual al 40 % del ancho; el 10 %
   del borde se puede cortar). Google recomienda **no** combinar propósitos
   (hoy el de 512 dice `"any maskable"`). Se generan:
   `pwa-192x192.png`, `pwa-512x512.png` (`any`), `pwa-maskable-512x512.png`
   (`maskable`, fondo a sangre) y `apple-touch-icon.png` (180 px, para iPhone).
   Los SVG se conservan como favicon.
2. **Manifest completo:** `id: "/"`, `start_url: "/"`, `scope: "/"`,
   `lang: "es-AR"`, `dir: "ltr"`, `orientation: "any"` (anda vertical y
   horizontal), `categories: ["business", "productivity"]` y **capturas de
   pantalla** (`screenshots`) de celular (`form_factor: "narrow"`) y de PC
   (`"wide"`), que Chrome muestra en el diálogo de instalación. Las capturas
   se sacan de la app local con datos de prueba.
3. **`public/.well-known/assetlinks.json`** con el formato de Google, el nombre
   del paquete y la huella SHA-256 como marcadores que reemplazás vos, y un
   encabezado en `vercel.json` para servirlo como `application/json`. Vercel
   sirve primero los archivos que existen, así que la reescritura a
   `index.html` no lo tapa.
4. **Página "sin conexión":** cuando la app se abre sin red, mostrar un aviso
   simple en español ("No hay conexión…", con un botón para reintentar) en
   lugar de los errores de cada pantalla o la pantalla de error del navegador.
   No es modo offline: no se guarda nada para cargar sin red.
5. **Eliminación de cuenta** (detalle en
   [decisiones/eliminacion-de-cuenta.md](decisiones/eliminacion-de-cuenta.md)):
   - en la app, **Mi cuenta** (`/cuenta`, desde la modalidad y el menú de
     trabajos) con "Eliminar mi cuenta" y la confirmación de escribir
     ELIMINAR. Borra la cuenta en el momento;
   - la página pública `/eliminar-cuenta`, que explica cómo hacerlo y a quién
     escribir si no podés entrar. Es la "URL web" que pide Play;
   - la política de privacidad y los términos, actualizados con qué se borra
     y qué se conserva.

## Eliminación de cuenta: lo que pide Google

Las apps que permiten crear una cuenta tienen que ofrecer:

- **un camino dentro de la app** para eliminar la cuenta y sus datos;
- **un enlace web** donde se pueda pedir la eliminación, que funcione, que
  muestre claramente cómo pedirla y que nombre la app o al desarrollador;
- **información sobre qué se conserva** y por qué, por ejemplo en la política
  de privacidad. Se puede conservar información por seguridad, prevención de
  fraude o por obligaciones legales;
- además, las preguntas de eliminación de datos del formulario "Seguridad de
  los datos".

## Lo que tenés que hacer vos

Hacelo en este orden. Nada de esto lo hago yo: no creo cuentas, no subo nada a
Play Console ni genero claves.

### 1. Antes de empezar

1. **Dominio propio** (recomendado, por ejemplo `acopio.com.ar`). El dominio
   queda grabado en la app: si después se cambia, hay que publicar una versión
   nueva y mover el `assetlinks.json`. Además, Google puede no aceptar un
   subdominio de `vercel.app` para verificar la marca en la pantalla de
   consentimiento (ver [ACCESO.md](ACCESO.md)). Pasos: comprar el dominio,
   agregarlo en Vercel (Settings > Domains) y actualizar el Site URL y las
   Redirect URLs de Supabase.
2. **Nombre del paquete** (identificador de Android, no se puede cambiar
   nunca): conviene el dominio al revés, por ejemplo `ar.com.acopio.app`.
   Pasámelo y lo pongo en `assetlinks.json`.
3. **Completar los `TODO`** de `/privacidad` y `/terminos`, idealmente con un
   abogado, incluido el texto final sobre la eliminación de cuenta.
4. **Configurar Supabase y Google Cloud** siguiendo [ACCESO.md](ACCESO.md),
   sobre todo el **SMTP propio**: el de Supabase solo manda a miembros del
   equipo y con límite por hora, así que con usuarios reales los enlaces por
   correo no llegarían.
5. **Seguridad** (ver [SEGURIDAD.md](SEGURIDAD.md)):
   - El registro sigue abierto (decisión de la Etapa 11): cualquiera puede
     crear una cuenta, pero sin código no ve nada de nadie.
   - Modo admin de prueba (`debug_admin`): está oculto y la marca no se puede
     poner desde la app. Revisá que solo la tenga tu cuenta.
   - Cambiá las contraseñas simples de las cuentas de prueba del remoto o
     borralas, y limpiá los datos de prueba
     ("Pasar a pruebas con usuarios finales" en SEGURIDAD.md).
6. **Publicar el refactor** en `main` junto con las migraciones de las etapas
   8, 12 y 13, siguiendo [DEPLOY.md](DEPLOY.md). Sin la de la Etapa 13, el
   botón "Eliminar mi cuenta" da error.

### 2. Cuenta de desarrollador

1. Crear la cuenta en Play Console (<https://play.google.com/console>).
   - **Personal u organización.** Una cuenta de organización pide datos de la
     empresa y un número D-U-N-S **(verificar)**. Una personal es más simple,
     pero tiene la prueba cerrada obligatoria del paso 4.
   - Pago único de inscripción (US$ 25 **(verificar)**) y **verificación de
     identidad** con documento.
2. Verificación de desarrolladores de Android: Google la está extendiendo a
   todas las apps (empezó en septiembre de 2026 en algunos países y sigue en
   2027). Para las apps de Google Play, Play Console las registra sola en casi
   todos los casos; revisá si te pide algo.

### 3. Crear la app y generar el paquete

1. En Play Console: **Crear app**, idioma español (Latinoamérica), app
   gratuita.
2. Instalar Node 18 o más nuevo y la herramienta de Google
   [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap)
   (`npm i -g @bubblewrap/cli`). La primera vez ofrece descargar el JDK y las
   herramientas de Android. PWABuilder (<https://www.pwabuilder.com>) hace lo
   mismo con una interfaz web y usa Bubblewrap por dentro.
3. En una carpeta **fuera del repositorio** (el repositorio es público y ahí
   queda la clave de subida):

   ```powershell
   bubblewrap init --manifest=https://<dominio>/manifest.webmanifest
   ```

   Respondé con el nombre del paquete del paso 1.2. Bubblewrap crea la clave
   de subida (*upload key*): **guardala con su contraseña en un lugar seguro**.
4. **Nivel de API:** desde el 31 de agosto de 2026, las apps nuevas tienen que
   apuntar a Android 16 (API 36) o más. Revisá que `twa-manifest.json` o el
   `build.gradle` que genera Bubblewrap tenga `targetSdkVersion` 36 o mayor;
   si no, actualizá Bubblewrap.
5. `bubblewrap build` genera el `.aab` (el que se sube a Play) y un `.apk`
   para probar en tu teléfono.

### 4. Firma y Digital Asset Links

1. Las apps nuevas usan **Play App Signing**: Google guarda la clave con la
   que se firma la app que baja la gente, y vos firmás con tu clave de subida.
2. Subí el `.aab` a una pista de prueba (interna o cerrada).
3. En Play Console, **Prueba y publicación > Configuración > Integridad de la
   app**, copiá la huella **SHA-256 del certificado de la clave de firma de la
   app**. Si Google generó más de una, copiá todas.
4. Pegala en `public/.well-known/assetlinks.json` en lugar del marcador. Sumá
   también la huella de tu clave de subida, que es la del `.apk` que instalás
   a mano para probar. Publicá el cambio.
5. Comprobá que `https://<dominio>/.well-known/assetlinks.json` abra en el
   navegador y muestre el JSON. Si la huella no coincide, la app abre con la
   barra del navegador arriba. En Android 15 o más, un cambio puede tardar
   hasta 7 días en llegar a los teléfonos ya instalados; en Android 14 o menos
   se toma al instalar o actualizar.

### 5. Prueba cerrada (cuentas personales)

Las cuentas personales creadas después del 13 de noviembre de 2023 tienen que
hacer una **prueba cerrada con al menos 12 testers inscriptos durante 14 días
seguidos** antes de poder publicar. Si alguien se da de baja y vuelve a entrar,
su cuenta de días empieza de nuevo. Después se pide el acceso a producción
respondiendo un cuestionario; la revisión suele tardar 7 días o menos.

Aprovechala para probar con los testers:

- el ingreso con Google y con enlace por correo desde la app instalada (ver la
  sección PWA de [ACCESO.md](ACCESO.md));
- que los enlaces del correo abran la app y no el navegador **(verificar)**;
- la descarga del archivo para Excel desde Reportes;
- la eliminación de cuenta.

### 6. Ficha y formularios de Play Console

- **Ficha de la tienda:** nombre, descripción corta y completa, ícono de
  512 px, imagen destacada de 1024 × 500 y capturas de teléfono (y de tablet
  si querés). Revisá las medidas en Play Console **(verificar)**. Las capturas
  del manifest sirven de base.
- **Seguridad de los datos:** es obligatorio aunque no se recolecten datos, y
  pide el enlace a la política de privacidad. Para Acopio (borrador, revisalo):
  - Se recolectan: correo, nombre, identificadores de usuario y contenido que
    carga la gente (kilos, destinos, lotes, patentes).
  - No se comparten con terceros: Supabase y Vercel son proveedores que
    procesan los datos por cuenta de Acopio.
  - Los datos viajan cifrados (HTTPS).
  - La persona puede pedir que se borren sus datos (con la URL de
    `/eliminar-cuenta`).
- **Clasificación de contenido:** cuestionario de IARC dentro de Play Console.
  Acopio no tiene contenido sensible; tené en cuenta que las personas
  comparten datos dentro de su grupo de trabajo.
- **Público objetivo:** mayores de 18, uso laboral.
- **App de acceso restringido:** dale a Google una cuenta de prueba para que
  revise la app (no la de admin).

### 7. Publicar

Con la prueba cerrada aprobada, pasá la versión a producción. Para cada
actualización de la web no hace falta publicar en Play: la app abre el sitio,
así que los cambios llegan solos. Solo se publica una versión nueva si cambia
algo del paquete (nombre, ícono, dominio, nivel de API).

## Fuentes consultadas (25 de diciembre de 2026)

- Requisitos de eliminación de cuenta:
  <https://support.google.com/googleplay/android-developer/answer/13327111>
- Prueba para cuentas personales nuevas:
  <https://support.google.com/googleplay/android-developer/answer/14151465>
- Sección "Seguridad de los datos":
  <https://support.google.com/googleplay/android-developer/answer/10787469>
- Nivel de API objetivo:
  <https://support.google.com/googleplay/android-developer/answer/11926878>
- Play App Signing:
  <https://support.google.com/googleplay/android-developer/answer/9842756>
- Trusted Web Activity, guía rápida y Digital Asset Links:
  <https://developer.chrome.com/docs/android/trusted-web-activity/quick-start>
  y <https://developer.chrome.com/docs/android/trusted-web-activity/android-for-web-devs>
- Bubblewrap: <https://github.com/GoogleChromeLabs/bubblewrap>
- Criterios de instalación de Chrome: <https://web.dev/articles/install-criteria>
- Íconos maskable: <https://web.dev/articles/maskable-icon>
- Verificación de desarrolladores de Android:
  <https://developer.android.com/developer-verification>
