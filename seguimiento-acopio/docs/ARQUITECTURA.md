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
    hooks/      hooks sin dominio (acciones y errores de TanStack Query)
    lib/        cliente de Supabase y tipos de la base
    utils/      funciones chicas sin dependencia de dominio
    styles/     tokens.css y base.css
    types/      tipos comunes
  features/
    <feature>/
      components/   vistas: renderizan datos y delegan acciones por props
      hooks/        consultas, acciones y estado de la feature
      model/        único lugar que habla con Supabase (también Realtime)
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

- `model/`: acceso a Supabase y operaciones del dominio, incluidas las
  suscripciones de Realtime (`model/tiempoReal.ts`).
- `hooks/`: consultas y mutaciones de TanStack Query, el estado de la pantalla
  (formularios, lo elegido) y los mensajes (los "controladores"). Ver
  "Datos del servidor".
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
suscripciones de Realtime, que nombran la tabla y la columna del filtro. Desde
la Etapa 10 esas suscripciones también están en `model/` (`tiempoReal.ts`).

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
| Mi cuenta (`/cuenta`) | Recuadro de eliminar a todo el ancho | Recuadro de hasta 28rem, con más margen interno | Igual que tablet |
| Menú de trabajos | Cada opción con su formulario debajo | Tres opciones en fila; el formulario de la opción elegida se abre debajo, de 35rem y centrado | Igual que tablet |
| Tablero (Activos, Historial, Destinos) | Una columna | Una columna; los campos de carga pasan a fila | Dos columnas de destinos |
| Campo y lote (barra de arriba) | Selectores a todo el ancho | Selectores de hasta 28rem | Igual que tablet |
| Nuevo destino y Lotes del campo | Panel a todo el ancho | Panel de 35rem centrado | Igual que tablet |
| Edición de destino, trabajo y reactivación | Formulario a todo el ancho de la tarjeta | Formulario de hasta 35rem | Igual que tablet |
| Info del trabajo | Recuadros de totales que llenan la fila | Recuadros de 14rem; el estado de conexión va a la derecha | Igual que tablet |
| Reportes (`/reportes`) | Filtros en una columna, totales, aviso y los primeros 10 elementos | Filtros en dos columnas y la tabla completa, que se desplaza de costado si no entra | Filtros en cuatro columnas; la página mide hasta 90rem para que entre la tabla |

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

## Rutas

Las pantallas tienen URL propia con React Router 7 en modo biblioteca
(`createBrowserRouter` y `RouterProvider`). El mapa está en
`src/app/enrutador.tsx`:

| URL | Pantalla | Requiere |
|---|---|---|
| `/ingresar` | Ingreso (Google, enlace por correo, contraseña) | sin sesión; con sesión sigue a `/` |
| `/unirse/:codigo` | Guarda el código de invitación y sigue a `/trabajos` | — |
| `/privacidad` | Política de privacidad (feature `legal`) | nada: se ve sin sesión y sin esperar a Supabase |
| `/terminos` | Términos de uso (feature `legal`) | nada: se ve sin sesión y sin esperar a Supabase |
| `/eliminar-cuenta` | Cómo eliminar la cuenta y qué se borra (feature `legal`; la pide Play Store). Después de borrar una cuenta, la app llega acá con `cuentaEliminada` en el estado y muestra la confirmación | nada: se ve sin sesión y sin esperar a Supabase |
| `/` | Lleva a donde quedó la persona en este dispositivo (o al menú si hay una invitación pendiente) | sesión |
| `/modalidad` | Elegir modalidad | sesión |
| `/cuenta` | Mi cuenta: nombre, correo y "Eliminar mi cuenta" (feature `acceso`). Se llega desde el pie de la modalidad y del menú de trabajos. No se guarda como última pantalla | sesión |
| `/trabajos` | Menú de trabajos (crear, entrar, sumarse) | sesión y modalidad |
| `/trabajos/:trabajoId` | Redirige a la última sección usada de ese trabajo | sesión y modalidad |
| `/trabajos/:trabajoId/:seccion` | Tablero: `activos`, `nuevo`, `historial`, `lotes` o `info` | sesión, modalidad y participar del trabajo |
| `/reportes` | Tabla de pesadas y destinos con filtros y exportación (feature `reportes`). Con `?trabajo=<id>` arranca filtrada por ese trabajo y "Volver" lleva a él. Se llega desde el menú de trabajos y desde el encabezado del tablero. No se guarda como última pantalla | sesión y modalidad |
| cualquier otra | Redirige a `/` | — |

- `RaizApp` es la ruta raíz: usa `useAcceso`, `useTrabajos` y `useCargas` y
  los comparte con las rutas hijas por `ContextoApp` (`app/contextoApp.ts`).
  Mientras Supabase lee la sesión (y el token que trae la URL al volver de
  Google o de un enlace) muestra "Cargando" y no redirige.
- **Errores:** si una pantalla falla al dibujarse, se ve `PantallaError`
  (`app/rutas/PantallaError.tsx`) en español, con "Volver a intentar" e "Ir al
  inicio". Está como `errorElement` en las páginas públicas y en `RaizApp`.
- **Sin red** (`useEnLinea` en `shared/hooks/`): si todavía no se cargó nada,
  `RaizApp` muestra `PaginaSinConexion` ("No hay conexión", con
  "Reintentar"). Si la app ya estaba en uso, solo aparece la franja
  `AvisoSinConexion` arriba, así no se pierde lo que se estaba escribiendo. No
  es modo offline: lo que se carga sin red da error, como siempre.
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

## Datos del servidor

TanStack Query 5 maneja la carga, la caché y la actualización de los datos de
Supabase. El cliente está en `app/clienteConsultas.ts` y `App.tsx` lo monta con
`QueryClientProvider`.

**Claves.** Cada feature define sus claves en un solo archivo,
`hooks/claves<Feature>.ts`. La primera parte es el nombre de la feature, así se
puede invalidar todo lo suyo de una vez:

| Clave | Qué trae |
|---|---|
| `clavesAcceso.perfil(usuarioId)` | Nombre guardado de la persona |
| `clavesTrabajos.miembros(usuarioId)` | Trabajos en los que participa, con su rol |
| `clavesCargas.actividad(trabajoId, trabajosConFijados)` | Destinos, descargas, lotes, campos, bitácora y descargas ajenas del trabajo |
| `clavesReportes.pesadas(usuarioId)` y `clavesReportes.destinos(usuarioId)` | Todo lo que la persona puede ver de `vista_pesadas` y `vista_destinos` |

`clavesCargas.trabajo(trabajoId)` es el prefijo de todo lo de un trabajo, y
`clavesTrabajos.todo` y `clavesCargas.todo` el de cada feature.

**Consultas.** Los hooks usan `useQuery` con una función de `model/`. Cuando
falta la conexión, la sesión o el trabajo, la consulta queda apagada con
`skipToken`. Los hooks devuelven lo mismo que antes (`miembros`, `destinos`,
`cargando`, `error`...), así las rutas y las vistas no cambiaron:

- `cargando` es la primera carga (`isLoading`). Una recarga en segundo plano
  sigue mostrando los datos anteriores.
- `trabajos.listo` dice si ya llegó la primera respuesta para esa persona.
- En `useCargas`, si solo cambian los trabajos con destinos fijados se muestra
  lo anterior mientras llega lo nuevo (`placeholderData`). Otro trabajo arranca
  vacío.
- El campo y el lote elegidos se guardan como elección. Si ya no existen (por
  ejemplo, se eliminó el lote), se usa el primero que quede.

**Acciones.** Las acciones (crear, editar, cerrar, eliminar...) pasan por
`useAccionServidor` (`shared/hooks/`), una `useMutation` que recibe la función
de `model/` que guarda el cambio. Cuando sale bien, invalida las consultas de
la feature y espera los datos nuevos. Recién ahí el hook muestra el aviso y,
si corresponde, cambia de pestaña. `ocupado` dice qué se está guardando (el id
del destino, `'lot'`...), para que la vista lo marque. Las validaciones siguen
en los hooks, antes de llamar a la acción. Guardar el nombre del perfil usa
`setQueryData` en lugar de invalidar, porque ya se sabe cómo queda.

**Errores.** Cada feature sigue mostrando un solo mensaje de error, como antes:
el de la última acción o, si no hay, el de la consulta (`useErrorVisible` en
`shared/hooks/`). `establecerError('')` también oculta el error que tenga la
consulta en ese momento.

**Realtime.** Las suscripciones están en `model/tiempoReal.ts` de cada feature
(`escucharActividadDelTrabajo` y `escucharCambiosDeTrabajos`), con los canales
`actividad-trabajo-<id>` y `trabajos-de-usuario-<id>`. Devuelven la
función que cierra el canal. El hook se suscribe en un `useEffect` y lo cierra
al salir de la pantalla o al cambiar de trabajo. Cuando llega un evento,
invalida `clavesCargas.trabajo(trabajoId)` o `clavesTrabajos.miembros(usuarioId)`,
y TanStack Query vuelve a pedir los datos: el estado no se modifica a mano.

**Opciones del cliente:**

- `retry: 1`: un reintento, para que el error se vea rápido.
- `networkMode: 'always'` en consultas y mutaciones. Sin conexión se intenta
  igual y se muestra el error, como antes. Con el valor por defecto (`'online'`)
  la acción quedaría en "Guardando…" hasta que vuelva la red, y se perdería si
  se cierra la app.
- Al volver a la app (foco de la ventana) o al recuperar la conexión, las
  consultas se vuelven a pedir en segundo plano.
- Al cerrar sesión o eliminar la cuenta, `RaizApp` vacía la caché
  (`clienteConsultas.clear()`): no quedan datos de la cuenta en el dispositivo.

Los reportes no escuchan Realtime: se vuelven a pedir al abrir la pantalla, al
volver a la ventana o con el botón "Actualizar". La API de Supabase devuelve
como mucho 1000 filas por pedido, así que `repositorioReportes` pide de a
páginas hasta traer todo.

## Vistas de lectura

`vista_pesadas` y `vista_destinos` (migración
`20261227100000_vistas_de_lectura.sql`) son la interfaz estable para leer los
datos: las usa la feature `reportes` y, a futuro, las usaría un sistema externo.
Antes de cambiar una columna, ver
[decisiones/vistas-como-contrato.md](decisiones/vistas-como-contrato.md).

- `security_invoker = true`: se aplican las políticas RLS de quien consulta.
- Excluyen pesadas, descargas ajenas, lotes, destinos y trabajos eliminados.
- Solo `authenticated` puede leerlas (`select`); `anon` no.
- Las uniones con trabajo, campaña, campo, destino y perfil son `left join`:
  si la cuenta ve la pesada pero no ese dato, la fila aparece con el nombre
  vacío.

**`vista_pesadas`**: una fila por pesada propia o descarga ajena.

| Columna | Contenido |
|---|---|
| `id` | Id de la pesada o de la descarga ajena (junto con `es_ajena` identifica la fila) |
| `es_ajena`, `duenio` | Si es una descarga ajena y de quién |
| `suma_al_destino` | Siempre `true` en las propias; en las ajenas, lo elegido al cargarla |
| `trabajo_id`, `trabajo` | Trabajo del lote de donde salió el grano |
| `campania_id`, `campania`, `campania_anio` | Campaña del campo |
| `campo_id`, `campo`, `lote_id`, `lote`, `cereal` | Campo, lote y cereal del lote |
| `destino_id`, `destino`, `tipo_destino`, `patente`, `estado_destino` | Destino; `patente` solo en camiones. Vacíos en una ajena sin destino |
| `destino_trabajo_id`, `destino_trabajo` | Trabajo del destino (puede ser otro, por ejemplo con destinos fijados) |
| `kilos`, `fecha` | Kilos y fecha y hora (`timestamptz`) |
| `cargada_por_id`, `cargada_por` | Quién la cargó (nombre del perfil) |

**`vista_destinos`**: una fila por destino.

| Columna | Contenido |
|---|---|
| `id`, `destino`, `tipo_destino`, `estado`, `patente` | Destino |
| `trabajo_id`, `trabajo`, `cereal` | Trabajo del destino y cereal |
| `kilos` | Pesadas propias más descargas ajenas que suman al destino |
| `kilos_ajenos` | La parte de `kilos` que viene de descargas ajenas |
| `cantidad_pesadas`, `cantidad_descargas_ajenas` | Cantidades |
| `limite_kilos` | Límite del camión (vacío en silos y silobolsas) |
| `humedad_inicial_porcentaje`, `humedad_cierre_porcentaje`, `humedad_promedio_porcentaje` | Solo silos y silobolsas. El promedio usa la misma regla que la tarjeta del destino: todas las lecturas, también las de etapas anteriores si se reactivó, y queda vacío mientras falta la humedad de cierre |
| `abierto_en`, `cerrado_en` | Fechas de apertura y de cierre |

Los totales se calculan con lo que la cuenta puede ver. Si alguien ve un
destino de otro trabajo porque tiene un lote suyo, ve los kilos de sus lotes en
ese destino, no los de los demás.

**Reglas de la pantalla de reportes:**

- Una pesada aparece al filtrar por el trabajo de su lote y también por el de
  su destino, si es otro (como en el historial del destino).
- Los filtros van en cascada (trabajo → campaña → campo → lote → destino): al
  cambiar uno se vacían los que dependen de él, y cada lista muestra solo lo
  que queda. Las fechas se comparan por día en hora de Argentina.
- Al filtrar por un destino aparecen también las descargas ajenas que van a
  ese destino pero solo suman al lote (marcadas "solo suma al lote"); por eso el
  total de esa vista puede ser mayor que el del destino en la pestaña Destinos.
- La exportación (`model/exportacion.ts` y `shared/utils/csvExcel.ts`) baja lo
  filtrado y en el orden de la tabla: CSV con BOM UTF-8, `;`, coma decimal,
  fechas `dd/mm/aaaa hh:mm` en hora de Argentina y textos que Excel tomaría
  como fórmula (`=`, `+`, `-`, `@`) con un apóstrofo adelante. No se agrega la
  línea `sep=;` porque con ella Excel ignora el BOM y rompe los acentos. Nombre:
  `acopio-<pesadas|destinos>-<trabajo o todos-los-trabajos>-<aaaa-mm-dd>.csv`.

## Idioma de los nombres

Todo lo que nombramos nosotros va en español (variables, funciones, tipos,
componentes, clases CSS, tablas, columnas, funciones y políticas SQL), sin
tildes ni `ñ` en identificadores. Queda en inglés lo que impone el lenguaje,
React o una biblioteca, el prefijo `use` de los hooks y los nombres de carpetas
de capa. Roles: `carrero` y `observador`. Ver [GLOSARIO.md](GLOSARIO.md).

## Estado actual

Etapas 1 a 12 hechas: la estructura de carpetas ya es la objetivo, la base de
estilos y los componentes compartidos están en `shared/`, y todas las features
usan CSS Modules (`App.css` ya no existe). Todavía falta:

- Hay cinco features: `acceso`, `trabajos`, `cargas`, `legal` (páginas de
  privacidad y términos) y `reportes` (tabla y exportación). La administración
  de lotes y campos vive dentro de `cargas`.
- Las vistas de lectura `vista_pesadas` y `vista_destinos` existen en la base
  local (ver "Vistas de lectura"). Igual que la base en español, se publican en
  el remoto junto con el deploy del refactor.
- Lo compartido está en `src/shared/` (`ui/`, `hooks/`, `lib/`, `utils/`,
  `styles/`, `types/`).
- `src/app/` tiene `main.tsx`, `App.tsx`, el cliente de TanStack Query, el
  enrutador, la ruta raíz y las rutas (ver "Rutas" y "Datos del servidor"). `index.html` carga `/src/app/main.tsx`.
- El alias `@/` apunta a `src/` (en `tsconfig.json` y `vite.config.ts`).
- La base de datos está en español, con los roles `carrero` y `observador`
  (Etapa 8).
- Los datos del servidor los maneja TanStack Query, invalidado por Realtime
  (ver "Datos del servidor").

Cada etapa del plan cierra una de estas diferencias.
