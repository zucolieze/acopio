# Funcionalidades actuales

Qué hace la app hoy, en detalle. Para el resumen, ver el
[README](../README.md).

## Acceso e instalación

- Ingreso con Google, enlace por correo o correo y contraseña; recuperación de
  contraseña por correo. Detalle en [ACCESO.md](ACCESO.md).
- Instalación como PWA desde el enlace del sitio, con botón o instrucciones de
  iPhone. La app recuerda en qué pantalla, trabajo y pestaña estaba la persona
  al volver a abrirla, y el botón "atrás" del celular vuelve a la vista anterior.
- Cada pantalla tiene su dirección (por ejemplo `/trabajos/<id>/historial`):
  se puede recargar o abrir un enlace directo y se vuelve al mismo lugar.
- La pantalla de ingreso muestra la versión (`0.MM.DD`) y enlaza a la política
  de privacidad (`/privacidad`), a los términos de uso (`/terminos`) y a cómo
  eliminar la cuenta (`/eliminar-cuenta`), que se ven sin sesión.
- Los errores de ingreso se explican en español: cancelar en Google, enlace
  vencido, correo sin confirmar, falta de conexión o Google todavía apagado.
- **Mi cuenta** (`/cuenta`, desde el pie de la modalidad y del menú de
  trabajos): muestra el nombre y el correo, y permite **eliminar la cuenta**
  escribiendo ELIMINAR. Se borran la cuenta, el perfil y el lugar en cada
  trabajo; los trabajos donde la persona era la única integrante dejan de
  verse. Lo cargado en trabajos compartidos queda sin nombre (se ve como
  "Integrante del grupo"). La página pública `/eliminar-cuenta` explica los
  pasos.
- Si se corta la red, aparece una franja "Sin conexión" arriba; si la app se
  abre sin red, se ve "No hay conexión" con un botón para reintentar. Si una
  pantalla falla, se ve un aviso en español en lugar de la pantalla en blanco.

## Modalidades

- Después de entrar se elige **Carrero** u **Observador**. En modalidad
  observador no se pueden crear trabajos: se entra a trabajos existentes o se
  suma con un código de invitación.
- En el trabajo, "Copiar enlace" copia un enlace de invitación
  (`/unirse/<código>`). Al abrirlo, la app pide ingresar y elegir la modalidad
  si falta, y abre "Sumarme a un trabajo" con el código ya cargado.
- El admin de prueba puede cambiar entre la vista observador y carrero sin
  cerrar sesión. La autorización también se valida en Supabase.

## Trabajos, campos y lotes

- Cada trabajo tiene su campo, que se crea solo con el trabajo y lleva su
  nombre. El nombre del trabajo se muestra con el mes y año de creación.
- Los lotes los crea el usuario (el primero lo pide la app); cada lote tiene un
  cereal que se elige al crearlo y se puede corregir. Las hectáreas del lote
  las carga el observador y sirven para calcular el rendimiento.
- Los trabajos se pueden archivar si no tienen destinos activos; se recuperan
  desde la pantalla de trabajos (solo el observador ve los archivados).

## Destinos y descargas

- El carrero abre un camión, silo o silobolsa con nombre o número, carga las
  descargas en kilos y cierra el destino.
- Un mismo destino puede recibir descargas de distintos lotes; cada descarga
  guarda su lote. **No se pueden mezclar cereales en un destino**: lo controlan
  la pantalla y la base de datos.
- Un destino activo se puede fijar para que aparezca en todos los trabajos del
  carrero (por ejemplo una bolsa que se llena con lotes de dos campos); se puede
  cerrar desde cualquiera y queda registrado desde cuál se cerró.
- Las patentes se normalizan a mayúsculas, sin espacios. El formato `ABC123` o
  `AA123BB` es una sugerencia: otros formatos se aceptan tras una confirmación.
- Los camiones llevan un límite de carga. Las descargas que lo excedan se aceptan;
  la diferencia se muestra en rojo si faltan kilos y en amarillo si se supera.
- Silos y silobolsas piden humedad inicial al abrirse y de cierre al cerrarse,
  siempre con dos cifras y un decimal (12 se guarda como 12.0). Se guardan sus
  fechas y se informa el promedio.
- No se puede cerrar un destino sin descargas: la opción pasa a "eliminar".
- Cualquier destino se puede eliminar en cualquier momento. Los eliminados se
  pueden restaurar, y los cerrados se pueden reactivar (al reactivar un silo se
  pide una humedad inicial nueva y las anteriores se conservan para el promedio).

## Historial, lotes e información

- Pestañas del carrero: Activos, Nuevo e Historial. Pestañas del observador:
  Activos, Destinos, Lotes e Información.
- El historial agrupa y filtra los destinos (por nombre o patente, estado, tipo y
  lote) para que no se haga largo.
- La vista por lote muestra los kilos de cada lote con su cereal, la lista de
  descargas y el rendimiento (kg/ha y qq/ha) cuando hay hectáreas.
- Cada descarga muestra campo, lote y cereal de origen.
- **Descargas ajenas:** en la pestaña Lotes, el observador puede "Sumar
  descargas ajenas" a un lote: los kilos que cosechó gente que todavía no usa
  la app. El destino es opcional (activo o cerrado, del mismo cereal) y, si se
  elige, se decide si los kilos suman también al total del destino o solo al
  lote. Se puede anotar de quién es. Se pueden editar y eliminar. Suman al
  lote, a su rendimiento y a los kilos del campo.
- Las descargas, destinos, lotes y trabajos se eliminan de forma lógica; las
  eliminaciones quedan en una bitácora visible para el grupo.

## Reportes y exportación a Excel

- **Reportes** se abre desde el menú de trabajos o desde el encabezado del
  tablero (en ese caso arranca filtrado por el trabajo). Lo usan el carrero y
  el observador, y cada uno ve solo los trabajos donde participa.
- Pestaña **Pesadas**: todas las pesadas y descargas ajenas, con filtros por
  trabajo, campaña, campo, lote, destino y rango de fechas. Las listas van en
  cascada: al elegir un campo, el filtro de lote muestra solo sus lotes.
- Pestaña **Destinos**: cada camión, silo y silobolsa con su total (incluye las
  descargas ajenas que suman al destino), cantidad de pesadas, límite, humedades
  inicial, de cierre y promedio, y fechas de apertura y cierre. Filtros por
  trabajo, tipo y estado.
- Tocando el encabezado de una columna se ordena; otro toque invierte el orden.
  Debajo de los filtros se ven los totales de lo filtrado.
- **Descargar para Excel** baja lo filtrado, en el orden de la tabla, como CSV
  que Excel en español abre con doble clic: acentos, coma decimal y fechas en
  hora de Argentina. El nombre del archivo lleva el trabajo y la fecha.
- En celular se ve un resumen con los primeros 10 y un aviso de que la tabla
  completa es para tablet o PC; la descarga funciona igual.

## Permisos y tiempo real

- El carrero corrige kilos y fecha de las descargas y edita destinos; el
  observador corrige quién realizó una descarga, edita destinos y reactiva los
  cerrados. RLS aplica los permisos en la base. Ver [SEGURIDAD.md](SEGURIDAD.md).
- Supabase Realtime actualiza destinos y descargas del grupo sin recargar.
- Al volver a la app o al recuperar la conexión, los datos se vuelven a pedir
  solos. Volver a un trabajo que ya se abrió muestra enseguida lo último que se
  vio mientras se actualiza.
- Los avisos de acción completada desaparecen a los 10 segundos.
