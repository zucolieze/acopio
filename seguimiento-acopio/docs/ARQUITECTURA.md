# Arquitectura

Monolito modular por features, pensado para ser portable y fácil de mantener.
Las reglas de abajo son el **objetivo** del refactor por etapas
(`plan-refactor-acopio.md`); la sección "Estado actual" dice dónde estamos.

## Estructura objetivo

```
src/
  app/          arranque, rutas, providers y layout general
  shared/
    ui/         componentes reutilizables (botón, panel, aviso...)
    lib/        cliente de Supabase y tipos de la base
    utils/      funciones chicas sin dependencia de dominio
    styles/     tokens.css y base.css
    types/      tipos comunes
  features/
    <feature>/
      components/   vistas: renderizan datos y delegan acciones por props
      hooks/        estado, acciones y efectos de la feature
      model/        único lugar que habla con Supabase
      index.ts      lo único que se puede importar desde afuera
```

## Reglas de importación

- Una feature solo se importa desde afuera por su `index.ts`.
- `shared/` nunca importa de `features/` ni de `app/`.
- `features/` no importa de `app/`.
- Las vistas no consultan Supabase directamente: solo `model/`.
- Hacia arriba de `model/` circulan tipos del dominio, no filas de la base.
- Los imports que cruzan carpetas usan el alias `@/` (a `src/`); dentro de una
  misma feature, imports relativos.

### Cómo se verifican

`npm.cmd run lint` (configuración en `eslint.config.js`, con `no-restricted-imports`)
falla si:

- se importa desde afuera de una feature algo que no sea su `index.ts`
  (`@/features/<feature>/algo`), o desde una feature se importa otra con rutas
  relativas (`../../otra`);
- `shared/` importa de `features/` o de `app/`;
- una feature importa de `app/`;
- algo fuera de `features/*/model/` y `shared/lib/` importa `@supabase/supabase-js`
  o el cliente de Supabase. Los **tipos** (`import type`) sí se pueden importar,
  porque no crean una dependencia en tiempo de ejecución.

Los `index.ts` de cada feature exportan solo lo que se usa desde afuera. Al
necesitar algo nuevo desde otra feature, se agrega al `index.ts`. El archivo
`shared/lib/database.types.ts` lo genera Supabase y no se revisa con ESLint.

## Capas dentro de una feature

- `model/`: acceso a Supabase y operaciones del dominio.
- `hooks/`: coordina estado, acciones y efectos (los "controladores").
- `components/`: vistas que renderizan y delegan acciones mediante props.

## Estilos

- CSS Modules, un `.module.css` junto a cada componente.
- Tokens (colores, espaciados, radios, sombras, tamaños) en
  `src/shared/styles/tokens.css`.
- Mobile-first: la base es celular, sin media query.
- Puntos de corte (las variables CSS no funcionan dentro de `@media`, por eso
  son valores fijos): tablet desde `42rem` y PC desde `64rem`.
- Sin selectores que apunten a clases de otro componente.

## Tipos del dominio y mapeadores

`model/` es la única capa que conoce la forma de las filas de la base
(`shared/lib/database.types.ts`). Hacia arriba (hooks, componentes, `app/`)
solo circulan **tipos del dominio**, definidos en el `tipos.ts` de cada feature:

| Feature | Tipos |
|---|---|
| `trabajos` | `Miembro` (la persona en un trabajo, con su rol) |
| `cargas` | `Destino`, `Descarga`, `DescargaAjena`, `Lote`, `Campo`, `EtapaHumedad`, `IntegranteDelTrabajo`, `RegistroBitacora`, `ActividadDelTrabajo`, `CambiosDestino`, `CambiosLote` |
| `shared/types/dominio.ts` | `RolIntegrante`, `TipoDestino`, `EstadoDestino` |

Cómo está armado:

- Los campos tienen los nombres del glosario en `camelCase` (`destino.capacidadKilos`,
  `descarga.creadoEn`) y las fechas son `Date`. Los números ya vienen convertidos.
- `features/cargas/model/mapeadores.ts` convierte fila → dominio (`aDestino`,
  `aDescarga`, `aLote`...) y dominio → fila (`deCambiosDestino`, `deCambiosLote`).
  En `trabajos`, `obtenerMiembros` hace la conversión.
- Las funciones públicas de `model/` reciben y devuelven tipos del dominio. Por
  ejemplo, `actualizarDescarga` recibe una `Date` y es el modelo quien la guarda como
  texto.
- **Roles:** la base y el dominio usan los mismos valores (`carrero`,
  `observador` y `admin`), así que no hace falta traducirlos.
- **Bitácora:** los campos modificados (`cambios`) se traducen a los nombres del
  dominio (`capacidad_kilos` pasa a `capacidadKilos`). Los
  registros anteriores a la Etapa 8 guardaron las columnas en inglés (`kg`,
  `capacity_kg`) y el mapeador acepta los dos. Los valores se muestran tal como
  se guardaron.
- **Columnas JSON:** `historial_humedad` y `cambios` llegan como `Json` en los
  tipos generados; el mapeador declara su forma (`FilaEtapaHumedad`,
  `CambiosBitacora`).
- Los hooks reciben el cliente con el tipo `ClienteSupabase` (`shared/lib/supabase.ts`)
  y se lo pasan a `model/`.

`npm.cmd run lint` falla si algo fuera de `features/*/model/` y `shared/lib/`
importa `database.types`.

En la Etapa 8 la base pasó a español y solo cambiaron `model/` y las
suscripciones de Realtime de los hooks (`useCargas` y `useTrabajos`), que
nombran la tabla y la columna del filtro.

## Componentes compartidos (`shared/ui/`)

| Componente | Variantes y props |
|---|---|
| `Boton` | `variante`: `primaria`, `secundaria`, `silenciosa`, `peligro`, `google`, `enlace`, `enlacePeligro`; `tamano`: `chico`, `grande` |
| `Panel` | `como`: elemento a usar (por defecto `section`) |
| `Aviso` | `variante`: `error`, `aviso` |
| `Avisos` (en `Aviso.tsx`) | muestra `error` y `aviso`; el aviso se oculta a los 10 segundos |
| `Pestanas` | `opciones`, `activa`, `alElegir`, `etiqueta` |
| `EtiquetaEstado` | `estado`: `activo`, `cerrado`, `eliminado`, `fijado` |
| `EstadoVacio` | `titulo`, `descripcion` |
| `Marca` | `soloIcono` |
| `IndicacionInstalar` | sin props |
| `PaginaCentrada` | `arriba`: no centra en vertical |
| `EncabezadoSimple` | solo contenido |
| `PieDePagina` | `alFinal`: contenido a la derecha |
| `FormularioApilado` | un `form` en columna |
| `CamposApilados` (en `FormularioApilado.tsx`) | lo mismo sin ser un `form` |
| `Sobretitulo` | línea en mayúsculas arriba de un título |
| `TextoSuave` | `como`: `p` o `span`; `chico` |

El aspecto se elige con props. `className` en `Boton`, `Panel` y `Aviso` es solo
para que quien los usa los ubique (ancho, márgenes). Para combinar clases está
`unirClases` en `shared/utils/`.

## Comportamiento por tamaño

Tres tamaños: **celular** (hasta 42rem, el diseño base), **tablet** (desde 42rem,
unos 672 px) y **PC** (desde 64rem, 1024 px). Una tablet horizontal de 1024 px ya
usa el diseño de PC. Las pantallas se probaron en 360, 768, 1024 y 1440 px, sin
scroll horizontal.

Medidas comunes (en `tokens.css`): el contenido mide como máximo
`--ancho-contenido` (68rem) y está centrado; los formularios y paneles de carga
miden como máximo `--ancho-formulario` (35rem). Desde tablet, todo lo que se toca
con el dedo mide al menos `--alto-tactil` (44 px); en celular se conservan las
alturas compactas de siempre.

| Pantalla | Celular | Tablet | PC |
|---|---|---|---|
| Ingreso, contraseña nueva y nombre | Tarjeta a todo el ancho | Tarjeta de 28rem centrada | Igual que tablet |
| Modalidad | Una tarjeta debajo de otra | Dos tarjetas lado a lado, hasta 44rem | Igual que tablet |
| Menú de trabajos | Cada opción con su formulario debajo | Tres opciones en fila; el formulario de la opción elegida se abre debajo, de 35rem y centrado | Igual que tablet |
| Tablero (Activos, Historial, Destinos) | Una columna | Una columna; los campos de carga pasan a fila | Dos columnas de destinos |
| Campo y lote (barra de arriba) | Selectores a todo el ancho | Selectores de hasta 28rem | Igual que tablet |
| Nuevo destino y Lotes del campo | Panel a todo el ancho | Panel de 35rem centrado | Igual que tablet |
| Edición de destino, trabajo y reactivación | Formulario a todo el ancho de la tarjeta | Formulario de hasta 35rem | Igual que tablet |
| Info del trabajo | Recuadros de totales que llenan la fila | Recuadros de 14rem; el estado de conexión va a la derecha | Igual que tablet |

## Orden de los estilos

`app/main.tsx` importa `tokens.css` y `base.css` antes que la app. Cada
componente importa su `.module.css` **después** de los componentes que usa, para
que sus reglas de ubicación (por ejemplo el ancho de un `Boton`) ganen sobre las
del componente compartido. Cambiar ese orden altera cómo se ve la app.

Dentro de `features/cargas/components/` hay piezas que comparten varias vistas de
cargas: `TarjetaDestino`, `ListaDestinos` y `FilaAcciones`.

## Convenciones de nombres del código

- Hooks: `useAcceso`, `useTrabajos`, `useCargas`. Funciones de `model/` con verbo
  (`crearLote`, `eliminarDescarga`) en `repositorioAcceso.ts`,
  `repositorioTrabajos.ts` y `repositorioCargas.ts`.
- Propiedades de eventos con `al` (`alCambiarPestana`), manejadores internos con
  `manejar` (`manejarCerrarSesion`) y estados con `establecer`
  (`establecerAviso`). Booleanos con `es`, `tiene` y `puede` (`esCarrero`,
  `tieneDestinosActivos`, `puedeEditar`).
- Los archivos `.tsx` y `.module.css` llevan el nombre del componente y los tipos
  de cada feature están en `tipos.ts`.
- **Lo que no se traduce:** las palabras de React y de la API del navegador (`children`,
  `className`, `userChoice`), y los nombres de las claves que ya están guardadas
  en el navegador de cada persona (`NavegacionGuardada` en
  `app/navegacionGuardada.ts`),
  porque cambiarlos haría perder la pantalla en la que estaban.
- `createField` y `updateField` quedan sin renombrar: se borran en la verificación
  final.

## Rutas

Las pantallas tienen URL propia con React Router 7 en modo biblioteca
(`createBrowserRouter` y `RouterProvider`). El mapa está en
`src/app/enrutador.tsx`:

| URL | Pantalla | Requiere |
|---|---|---|
| `/ingresar` | Ingreso (Google, enlace por correo, contraseña) | sin sesión; con sesión sigue a `/` |
| `/unirse/:codigo` | Guarda el código de invitación y sigue a `/trabajos` | — |
| `/` | Lleva a donde quedó la persona en este dispositivo (o al menú si hay una invitación pendiente) | sesión |
| `/modalidad` | Elegir modalidad | sesión |
| `/trabajos` | Menú de trabajos (crear, entrar, sumarse) | sesión y modalidad |
| `/trabajos/:trabajoId` | Redirige a la última sección usada de ese trabajo | sesión y modalidad |
| `/trabajos/:trabajoId/:seccion` | Tablero: `activos`, `nuevo`, `historial`, `lotes` o `info` | sesión, modalidad y participar del trabajo |
| cualquier otra | Redirige a `/` | — |

- `RaizApp` es la ruta raíz: usa `useAcceso`, `useTrabajos` y `useCargas` y
  los comparte con las rutas hijas por `ContextoApp` (`app/contextoApp.ts`).
  Mientras Supabase lee la sesión (y el token que trae la URL al volver de
  Google o de un enlace) muestra "Cargando" y no redirige.
- Las guardas están en `app/rutas/Guardas.tsx`: `RequiereSesion` (sin sesión
  manda a `/ingresar`; antes de seguir pide cambiar la clave o el nombre si
  hace falta y espera a que carguen los trabajos) y `RequiereModalidad` (sin
  modalidad manda a `/modalidad`). Las redirecciones reemplazan la entrada del
  historial, así "atrás" no vuelve a una pantalla que redirige.
- Cada ruta de `app/rutas/` es un componente chico que toma lo que necesita del
  contexto y arma las props de la pantalla que exporta la feature
  (`PaginaAcceso`, `PaginaModalidad`, `PaginaTrabajos`, `PaginaTablero`...).
- La pestaña del tablero sale de la URL. Cada rol tiene sus pestañas
  (`pestanasDelTablero` en `features/cargas`); una que no le corresponde
  lleva a `activos`. Cuando una acción cambia de pestaña (crear un lote, abrir
  un destino), `useCargas` lo pide con `navegarAPestana`; si la persona ya
  cambió de trabajo, no se navega.
- La modalidad y la última pantalla se guardan en el navegador con las claves de
  siempre (`navegacion` y `tab:<trabajo>`); la invitación pendiente, en
  `invitacion`, para que sobreviva al ingreso.
- En Vercel, `vercel.json` reescribe toda ruta a `index.html`, y el service
  worker de la PWA (`generateSW`) responde las navegaciones con `index.html`:
  recargar o abrir un enlace directo no da 404.

## Idioma de los nombres

Todo lo que nombramos nosotros va en español (variables, funciones, tipos,
componentes, clases CSS, tablas, columnas, funciones y políticas SQL), sin
tildes ni `ñ` en identificadores. Queda en inglés lo que impone el lenguaje,
React o una biblioteca, el prefijo `use` de los hooks y los nombres de carpetas
de capa. Roles: `carrero` y `observador`. Ver [GLOSARIO.md](GLOSARIO.md).

## Estado actual

Etapas 1 a 9 hechas: la estructura de carpetas ya es la objetivo, la base de
estilos y los componentes compartidos están en `shared/`, y todas las features
usan CSS Modules (`App.css` ya no existe). Todavía falta:

- Hay tres features: `acceso`, `trabajos` y `cargas`. La administración de lotes
  y campos vive dentro de `cargas`.
- Lo compartido está en `src/shared/` (`ui/`, `lib/`, `utils/`, `styles/`,
  `types/`).
- `src/app/` tiene `main.tsx`, `App.tsx`, el enrutador, la ruta raíz y las
  rutas (ver "Rutas"). `index.html` carga `/src/app/main.tsx`.
- El alias `@/` apunta a `src/` (en `tsconfig.json` y `vite.config.ts`).
- La base de datos está en español, con los roles `carrero` y `observador`
  (Etapa 8).
- Los datos del servidor se cargan con estado manual en los hooks.

Cada etapa del plan cierra una de estas diferencias.
