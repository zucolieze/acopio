# Eliminación de cuenta desde la app

## Contexto

Play Store pide que toda app donde se crea una cuenta permita eliminarla desde
la app y desde una página web, y que diga qué datos se conservan (ver
[PLAY-STORE.md](../PLAY-STORE.md#eliminación-de-cuenta-lo-que-pide-google)).

En Acopio lo que carga una persona es parte de las cuentas del grupo: si al
borrar una cuenta se borraran sus descargas, cambiarían los kilos de los
destinos y de los lotes de los demás.

## Decisión

Confirmada el 25 de diciembre de 2026, en la Etapa 13.

- **Se borra en el momento**, sin período de espera: la cuenta de Auth, el
  perfil (`perfiles`) y el lugar en cada trabajo (`integrantes`).
- **Lo cargado en trabajos compartidos se conserva sin nombre:** descargas,
  destinos, descargas ajenas y el historial quedan con el autor vacío
  (`creado_por` y `actor_id` en `null`). La app lo muestra como "Integrante del
  grupo" y Reportes con "—".
- **Los trabajos donde la persona era la única integrante se dan de baja**
  (`eliminado_en`), como si los hubiera eliminado ella. Queda registrado en el
  historial.
- **Confirmación:** en `/cuenta` hay que escribir ELIMINAR. La página pública
  `/eliminar-cuenta` explica los pasos y a quién escribir si no se puede entrar.

## Cómo funciona

La función SQL `eliminar_mi_cuenta()` (migración
`20261228100000_eliminar_mi_cuenta.sql`):

- es `security definer`, porque `authenticated` no puede borrar en
  `auth.users`. No recibe parámetros: solo borra la cuenta de `auth.uid()`.
  `anon` no la puede ejecutar;
- da de baja los trabajos donde la persona es la única integrante;
- borra la fila de `auth.users`. Las claves foráneas que ya existían hacen el
  resto: `perfiles` e `integrantes` se borran en cascada, y el resto queda en
  `null` (`on delete set null`);
- mientras corre, marca la transacción (`acopio.eliminando_cuenta`) para que el
  historial no registre esos cambios en `null`, porque lo haría con el autor que
  se está borrando y la base lo rechazaría;
- ajusta `validar_descarga_ajena`, que no dejaba cambiar `creado_por`: ahora
  acepta el `null` solo si la cuenta ya no existe. Esto también arregla borrar
  una cuenta desde el panel de Supabase, que antes fallaba si la persona tenía
  descargas ajenas.

No cambia tablas ni datos al aplicarse.

Después de borrar, la app cierra la sesión en el dispositivo, vacía la caché,
borra lo guardado en el navegador y lleva a `/eliminar-cuenta`, que muestra la
confirmación. El servidor responde 403 al cierre de sesión porque la cuenta ya
no existe; supabase-js lo ignora y borra la sesión igual.

## Consecuencias

- Una persona que vuelva a entrar con el mismo correo crea una cuenta nueva,
  sin trabajos. Para volver a un trabajo necesita el código de invitación.
- No se puede deshacer. Las copias de seguridad de Supabase pueden conservar
  los datos un tiempo: el plazo va en la política de privacidad (`TODO`).
- Si en el futuro hay datos que la ley obliga a conservar con el nombre (por
  ejemplo, comprobantes), hay que revisar esta decisión.
