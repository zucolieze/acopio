# Pruebas manuales de la Etapa 13

Paso a paso para probar a mano lo que cambió en la Etapa 13 (preparación para
Play Store y verificación final). Se pueden hacer en cualquier momento antes de
integrar el refactor en `main`.

> **Todo se prueba contra Supabase local.** El remoto todavía tiene la base
> vieja y datos reales en uso: el frontend del refactor no funciona contra él y
> no hay que tocarlo. `.env.local` apunta al remoto, así que **no** uses
> `npm.cmd run dev` solo: seguí el paso 0.

## 0. Preparar el entorno local

Desde `seguimiento-acopio/`, con Docker Desktop abierto:

1. Iniciar la base local y aplicar las migraciones que falten (la de esta etapa
   es `20261228100000_eliminar_mi_cuenta.sql`):

   ```powershell
   npm.cmd run db:start
   npm.cmd exec --yes supabase -- migration up --local
   ```

   Si preferís empezar de cero con el seed (borra **solo** la base local):
   `npm.cmd run db:reset`.

2. Copiar la `ANON_KEY` local (es pública y solo sirve para tu computadora):

   ```powershell
   npm.cmd exec --yes supabase -- status
   ```

3. Abrir Vite apuntando a la base local. Las variables de la terminal le ganan
   a `.env.local`:

   ```powershell
   $env:VITE_SUPABASE_URL = 'http://127.0.0.1:54321'
   $env:VITE_SUPABASE_ANON_KEY = '<ANON_KEY del paso 2>'
   npm.cmd run dev
   ```

4. Comprobar que es la base local: en <http://localhost:5173> entrá con
   `carro@test.com` (contraseña del seed). Si entra, estás en local: esa
   cuenta no existe en el remoto.

Cuentas: `carro@test.com`, `observador@test.com` y `admin@test.com` del seed.
Para la eliminación de cuenta se crea una cuenta descartable (paso 5).

## 1. Instalación: íconos y manifest

El service worker solo existe en el build, así que esta prueba usa `preview`
(en la misma terminal del paso 0, con las variables puestas):

```powershell
npm.cmd run build
npm.cmd run preview
```

En Chrome, abrí <http://localhost:4173> y **F12 → Application → Manifest**:

- [ ] No aparece ningún error ni advertencia de instalación.
- [ ] *Identity*: nombre "Acopio", `id` `/`, idioma `es-AR`.
- [ ] *Icons*: 192 y 512 (`any`), 512 `maskable` y el SVG. Tildá **Show only
      the minimum safe area for maskable icons**: la "A" tiene que quedar
      entera dentro del círculo.
- [ ] *Screenshots*: dos de celular y una de PC, con datos ficticios.
- [ ] En la barra de direcciones aparece el ícono de **Instalar**. Instalala:
      se abre en ventana propia con el ícono nuevo.
- [ ] Desinstalala después (menú de la ventana → Desinstalar).

En iPhone (opcional, con un Preview): "Agregar a inicio" muestra el ícono
nuevo (`apple-touch-icon.png`).

## 2. Sin conexión

Con `npm.cmd run dev` (paso 0), en Chrome con **F12 → Network → Offline**:

- [ ] Con sesión iniciada, en el menú de trabajos, poné Offline: aparece la
      franja amarilla "Sin conexión. Lo que cargues no se guarda hasta que
      vuelva la señal." y la pantalla sigue igual.
- [ ] Volvé a *No throttling*: la franja desaparece sola.
- [ ] Cerrá sesión y, en `/ingresar`, poné Offline: se ve "No hay conexión"
      con "Reintentar". Volvé a conectar y tocá **Reintentar**: aparece el
      ingreso. (No recargues sin red en `dev`: sin service worker, Chrome
      muestra su propia página. Con `preview` sí se puede.)

## 3. Avisos que ya no tapan a otros

- [ ] Como carrero, creá un trabajo: aparece "Trabajo creado…".
- [ ] Antes de 10 segundos, entrá al trabajo y creá un lote (o abrí un
      destino): el aviso nuevo ("Lote creado", "Destino abierto") se ve en
      lugar del anterior.
- [ ] Esperá más de 10 segundos y hacé otra acción: su aviso se ve.

## 4. Pantalla de error en español

No hay forma de provocar un error sin tocar código. Para verla:

1. En `src/app/rutas/RutaReportes.tsx`, agregá temporalmente
   `throw new Error('prueba')` como primera línea de `RutaReportes`.
2. [ ] Abrí `/reportes`: se ve "Algo salió mal" con "Volver a intentar" e
   "Ir al inicio" (no la pantalla en inglés de React Router).
3. [ ] "Ir al inicio" lleva al menú.
4. **Deshacé el cambio** (`git checkout -- src/app/rutas/RutaReportes.tsx`) y
   comprobá con `git status` que no quedó nada.

## 5. Eliminar la cuenta

Preparación (navegador normal con `carro@test.com`; ventana de incógnito para
la cuenta descartable):

1. Como `carro@test.com`, en modalidad Carrero, creá o abrí un trabajo con un
   lote y un destino, cargá una descarga y copiá el **código de invitación**
   (Info del trabajo).
2. En incógnito, en `/ingresar` → "Prefiero entrar con contraseña" → "Crear
   una cuenta con contraseña", creá `borrar@test.com` con nombre "Persona
   Borrable". En local la cuenta queda confirmada sin correo.
3. Como Persona Borrable:
   - sumate al trabajo de `carro@test.com` con el código, como **Observador**;
   - en la pestaña Lotes, sumá una **descarga ajena** de 777 kg;
   - volvé a **Mi cuenta → Volver**, cambiá a Carrero y creá un trabajo propio
     "Trabajo de la persona borrable" con una descarga.

Prueba:

- [ ] El pie de la **modalidad** y del **menú de trabajos** tiene "Mi cuenta".
- [ ] `/cuenta` muestra nombre, correo y qué se borra y qué queda.
- [ ] El botón "Eliminar mi cuenta" sigue apagado si escribís otra cosa; se
      prende con `ELIMINAR` (también en minúsculas).
- [ ] "Volver" lleva al menú (o a la modalidad si no había una elegida).
- [ ] Al eliminar: lleva a `/eliminar-cuenta` con el recuadro verde "Listo: tu
      cuenta fue eliminada…".
- [ ] Ir a `/trabajos` lleva al ingreso (no hay sesión).
- [ ] Entrar otra vez con `borrar@test.com` da "El correo o la contraseña no
      son correctos".

Del lado de `carro@test.com` (recargá):

- [ ] Los kilos del trabajo y la descarga ajena de 777 kg siguen igual; en
      Reportes, la columna "Cargada por" de la ajena muestra el dueño que se
      anotó, y en el historial la persona aparece como "Integrante del grupo".
- [ ] "Trabajo de la persona borrable" no existe para nadie.

Opcional, en Studio local (<http://127.0.0.1:54323>, SQL Editor):

```sql
select count(*) from auth.users where email = 'borrar@test.com';   -- 0
select count(*) from public.perfiles where nombre_completo = 'Persona Borrable';  -- 0
select nombre, eliminado_en from public.trabajos
where nombre = 'Trabajo de la persona borrable';                    -- con fecha
```

## 6. Páginas públicas

Sin sesión (incógnito):

- [ ] El pie del ingreso tiene "Privacidad · Términos de uso · Eliminar
      cuenta", y los tres abren sin pedir ingreso.
- [ ] `/eliminar-cuenta` explica los pasos, qué se borra y qué queda (los
      `TODO` de correo y plazo son esperables).
- [ ] `/privacidad` y `/terminos` mencionan "Mi cuenta" y enlazan a
      `/eliminar-cuenta`.
- [ ] Se ven bien en celular (F12 → modo dispositivo), tablet y PC.

## 7. Tiempo real (canales renombrados)

- [ ] Con `carro@test.com` y `observador@test.com` en el mismo trabajo (dos
      navegadores), una descarga que carga el carrero le aparece al
      observador sin recargar.
- [ ] Si el carrero archiva o cambia el nombre del trabajo, el menú del
      observador se actualiza solo.

## 8. En el Preview de Vercel (después del push)

El Preview usa el Supabase remoto con la base vieja: las pantallas con datos
**van a fallar** y es esperable. Solo se prueba lo que no depende de la base:

- [ ] `https://<preview>/.well-known/assetlinks.json` muestra el JSON con los
      marcadores `COMPLETAR_…`. En PowerShell:
      `curl.exe -sI https://<preview>/.well-known/assetlinks.json` tiene que
      decir `content-type: application/json`.
- [ ] `/privacidad`, `/terminos` y `/eliminar-cuenta` abren sin sesión.
- [ ] F12 → Application → Manifest no muestra errores.

No inicies sesión en el Preview con cuentas reales ni cargues datos.

## 9. Pendientes que no son de código

- [ ] Abrir en **Excel** el archivo de Reportes (acentos, decimales y fechas):
      quedó pendiente de la Etapa 12.
- [ ] **Revisar el panel de Supabase** juntos: abrí Authentication → Sign In /
      Providers, Authentication → URL Configuration y Authentication → Emails
      (SMTP), y pasame qué dice cada uno (sin claves). Lo comparo con
      [ACCESO.md](ACCESO.md).

Si algo falla, anotá el paso, qué esperabas y qué pasó, con una captura si se
puede.
