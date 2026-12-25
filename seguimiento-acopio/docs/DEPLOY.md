# Deploy en Supabase y Vercel

## Direcciones

- Aplicación desplegada: <https://acopio-five.vercel.app/>
- Repositorio: <https://github.com/zucolieze/acopio>
- Carpeta de la aplicación dentro del repositorio: `seguimiento-acopio/`

La URL con `?_vercel_share=...` es un enlace de acceso compartido, no la URL
estable para guardar o distribuir. Usá el dominio normal de Vercel.

El frontend es una PWA estática en Vercel; autenticación, base de datos y
Realtime los presta Supabase. Ver la pantalla de login confirma que el sitio se
sirve, pero para confirmar una conexión funcional también hay que iniciar sesión
con una cuenta remota y probar una operación real.

## Conectar o actualizar el esquema remoto

Las migraciones versionadas en `supabase/migrations/` son la fuente de verdad.
Cuando se agrega una migración nueva, probala primero en local con:

```powershell
npm.cmd exec --yes supabase -- migration up --local
npm.cmd exec --yes supabase -- db lint --local
```

Para la primera conexión de la CLI o si cambiaste de proyecto remoto:

```powershell
npm.cmd exec --yes supabase -- login
npm.cmd exec --yes supabase -- link --project-ref TU_PROJECT_REF
```

Antes de publicar migraciones, verificá el proyecto vinculado y los cambios
pendientes. Desde la CLI 3.8, `db push` sin `--remote` apunta a la base
**local**: para el remoto hay que pasarlo siempre. (El script `db:push` de
`package.json` se borró en la Etapa 13: sin `--remote` no publicaba nada y
confundía.)

```powershell
npm.cmd exec --yes supabase -- migration list --linked
npm.cmd exec --yes supabase -- db push --remote --dry-run
```

Si el Project Ref no es el esperado o el dry-run no coincide con las
migraciones del repositorio, frená y revisá el vínculo. Si es correcto, aplicá
las migraciones:

```powershell
npm.cmd exec --yes supabase -- db push --remote
```

`db push` actualiza el esquema remoto con las migraciones pendientes; no copia
los datos de la base local ni sus cuentas del seed. No uses `db:reset` contra
un proyecto remoto: el reset es destructivo y está pensado para recrear la
base local. No publiques `supabase/seed.sql` ni las contraseñas locales de
prueba en el proyecto remoto.

Conservá un backup antes de cambios importantes en el proyecto que ya tenga
datos. Si todavía no vinculaste este repositorio a la base correcta, no ejecutes
`db push --remote` hasta comprobar el Project Ref.

> **Regla de trabajo:** durante el refactor no se ejecuta nada contra el
> proyecto remoto sin pedirlo antes (ver `CLAUDE.md`).

## Publicar la base en español (Etapa 8)

La migración `20261226100000_base_en_espaniol.sql` renombra tablas, columnas,
funciones y políticas, y pasa los roles a `carrero` y `observador`. No borra
datos y corre en una sola transacción: si algo falla, no se aplica nada. Al
final controla que no cambió la cantidad de filas, que hay 33 políticas y que
las 7 tablas siguen en Realtime.

**Cuándo publicarla.** Ni bien se aplica, el frontend anterior deja de
funcionar: pide las tablas por su nombre viejo. Le pasa al sitio de producción
(`main`), a `localhost` con `.env.local` y a cualquier Preview de una rama sin
la Etapa 8, porque todos usan el mismo Supabase. Por eso la migración se
publica **junto con** el deploy de producción del frontend que la usa, es decir,
cuando el refactor se integra en `main`, y no antes. Elegí un momento en que
nadie esté cargando descargas.

**Antes.** Desde `seguimiento-acopio/`, con Docker Desktop abierto (lo necesita
`db dump`):

1. Respaldo del remoto (la carpeta `respaldos/` está ignorada por git: tiene
   datos reales y no se sube):

   ```powershell
   $D = "respaldos/$(Get-Date -Format yyyy-MM-dd)"
   New-Item -ItemType Directory -Force $D
   npm.cmd exec --yes supabase -- db dump --remote -f "$D/esquema.sql"
   npm.cmd exec --yes supabase -- db dump --remote --data-only --use-copy -f "$D/datos.sql"
   ```

   Revisá que los dos archivos tengan contenido.

2. Prueba en seco. Tiene que listar **solo** estas tres, en este orden. Si
   aparece otra migración, frená.

   - `20261226100000_base_en_espaniol.sql` (Etapa 8);
   - `20261227100000_vistas_de_lectura.sql` (Etapa 12: vistas que leen las
     tablas ya en español; no tocan datos);
   - `20261228100000_eliminar_mi_cuenta.sql` (Etapa 13: la función para que
     cada persona borre su cuenta; no toca datos al aplicarse).

   ```powershell
   npm.cmd exec --yes supabase -- migration list --linked
   npm.cmd exec --yes supabase -- db push --remote --dry-run
   ```

**Publicación (los dos pasos seguidos):**

3. Base:

   ```powershell
   npm.cmd exec --yes supabase -- db push --remote
   ```

   Si falla, la base queda como estaba (la transacción se deshace) y el sitio
   viejo sigue funcionando: no hagas el paso 4 y revisá el error.

4. Frontend: merge a `main` siguiendo
   [Integrar el refactor en `main`](#integrar-el-refactor-en-main), para que
   Vercel genere el deploy de producción. Esperá a que figure **Ready**.
   Conviene dejar el pull request listo y revisado **antes** del paso 3, así
   entre la base y el frontend pasan pocos minutos.

**Después:**

5. En el sitio publicado: iniciar sesión como carrero y como observador, abrir
   un trabajo, cargar una descarga y ver que le llegue al otro en vivo, sumar
   una descarga ajena y revisar Historial y la bitácora. Abrir **Reportes**,
   ver que cada cuenta vea solo sus trabajos y descargar el archivo para Excel.
6. Opcional, en el SQL Editor del panel de Supabase (solo lectura):

   ```sql
   select rol, count(*) from public.integrantes group by rol;
   select count(*) from pg_policies where schemaname = 'public';  -- 33
   select tablename from pg_publication_tables where pubname = 'supabase_realtime';
   select relname, reloptions from pg_class where relname like 'vista_%';  -- security_invoker=true
   ```

7. Quien tenga la app abierta desde antes tiene que recargarla. Si la PWA
   sigue mostrando la versión vieja, cerrala del todo y volvé a abrirla.

8. Con una cuenta de prueba descartable (nunca con una cuenta real), probar
   **Mi cuenta → Eliminar mi cuenta** y ver que la sesión se cierre y que lo
   que cargó siga en el trabajo, sin su nombre.

**Si hay que volver atrás.** No hay vuelta atrás automática. Lo más seguro es
una migración nueva que haga los renombrados al revés, o, como último recurso,
restaurar el respaldo del paso 1. En los dos casos, junto con el frontend
anterior.

## Integrar el refactor en `main`

`RefactorGeneral` ya tiene todo lo que entró en `main` después de que salió
el refactor:

- el hotfix de descargas ajenas (PR #21): la migración
  `20261225100000_external_loads.sql` es idéntica y la pantalla se pasó a la
  estructura nueva en la Etapa 7b;
- `respaldos/` en `.gitignore`.

Además, `main` tiene el commit `6a33283`, que revierte el PR #14 (la Etapa 3a
mergeada por error). Por eso un merge común trae conflictos en los archivos del
hotfix y pierde las Etapas 0 a 3a, que git da por integradas.

Lo más simple es que `main` quede **igual** a `RefactorGeneral`, con un merge
que conserve el contenido del refactor:

```powershell
git fetch origin
git switch -c IntegracionRefactor origin/RefactorGeneral
git merge -s ours origin/main -m "Integra el refactor en main"
git diff origin/RefactorGeneral   # tiene que salir vacío
git push -u origin IntegracionRefactor
```

Después, pull request de `IntegracionRefactor` hacia `main`. GitHub lo va a
mostrar sin conflictos. Revisá en el Preview de esa rama que todo funcione
**con la base vieja todavía sin publicar**: lo que lee tablas fallará, pero
tiene que cargar el ingreso. El merge del pull request es el paso 4 de
[Publicar la base en español](#publicar-la-base-en-español-etapa-8).

`-s ours` no toca la historia de `main`: suma un commit de merge cuyo contenido
es el del refactor. Lo único de `main` que no pasa son dos archivos generados
por herramientas que no deberían estar en git
(`supabase/.branches/_current_branch` y `tsconfig.tsbuildinfo`). Así tampoco
hace falta revertir `6a33283`.

## Variables de entorno en Vercel

El proyecto de Vercel debe estar conectado al repositorio `zucolieze/acopio`,
con estos ajustes:

- **Root Directory:** `seguimiento-acopio`
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

`seguimiento-acopio/vercel.json` reescribe cualquier ruta a `index.html`, para
que recargar o abrir un enlace directo (por ejemplo `/trabajos/<id>/activos`)
no dé 404. Los archivos que existen (`/assets/...`, `sw.js`, el manifiesto) se
sirven igual, porque Vercel los busca antes de aplicar la reescritura.

En **Settings → Environment Variables** deben estar configuradas:

- `VITE_SUPABASE_URL`: URL `https://TU_PROJECT_REF.supabase.co` del proyecto
  remoto que usará el sitio.
- `VITE_SUPABASE_ANON_KEY`: clave pública anon/publishable del mismo proyecto.

Asigná las variables a **Preview** para probar deployments de ramas y a
**Production** cuando quieras que el dominio estable use ese proyecto. Los
entornos tienen valores independientes: verificá que URL y clave pertenezcan al
mismo Supabase. Vite incorpora estas variables durante el build, así que luego
de agregarlas o modificarlas hay que generar un deploy nuevo o hacer
**Redeploy** del deployment correspondiente. Editar `.env.local` no cambia lo
que ya está publicado.

La clave anon/publishable está diseñada para el cliente web y el acceso queda
protegido mediante RLS. Nunca uses `service_role` en el frontend, en archivos
versionados o como una variable `VITE_*`.

## Qué ocurre al crear ramas y hacer cambios

Con la integración GitHub–Vercel activa, los deployments se generan al **hacer
push** al repositorio:

- Un commit hecho solo en tu computadora no dispara un deploy.
- Al hacer push de una rama conectada, Vercel crea o actualiza un deployment
  **Preview** para esa rama/commit y muestra su URL.
- Al hacer merge o push a la **Production Branch** configurada en Vercel
  (normalmente `main`), se genera un deployment de **Production** para el
  dominio principal.
- Un nuevo push actualiza el deployment de esa rama automáticamente; no hace
  falta pulsar Redeploy en el flujo habitual.
- **Redeploy** sirve para reconstruir un commit ya desplegado, por ejemplo
  después de cambiar variables de entorno. No reemplaza el push cuando cambió
  el código.

Flujo recomendado para una funcionalidad:

1. Crear una rama para el cambio y trabajar en ella.
2. Ejecutar `npm.cmd run typecheck` y `npm.cmd run build`.
3. Crear un commit y hacer push de la rama a GitHub.
4. Probar el Preview de Vercel, incluyendo login, escritura, lectura y Realtime
   con cuentas de prueba del proyecto Supabase de pruebas.
5. Integrar la rama a la Production Branch solo después de revisar el Preview.

Las ramas no crean automáticamente una base Supabase separada: si Preview y
Production usan el mismo Supabase, ambos deployments comparten usuarios y datos.
Para probar migraciones o cambios riesgosos, es preferible configurar un
Supabase de pruebas separado y asignar sus variables al entorno Preview.

## Versión visible

El login muestra la versión `0.MM.DD` (mes y día de la compilación, hora de
Argentina). Se arma sola en `vite.config.ts` al compilar; la primera cifra sigue
en 0.
