# El registro sigue abierto

## Contexto

Cualquiera puede crear una cuenta. Sin un código de invitación no ve ningún
trabajo de otras personas: las políticas de la base (RLS) solo muestran los
trabajos de los que es integrante. En la Etapa 11 se evaluó limitar el
registro, por ejemplo a quien llega con un código de invitación.

## Decisión

El registro sigue abierto a cualquiera. Lo confirmó el responsable del
proyecto el 25 de diciembre de 2026.

## Consecuencias

- No hace falta validar el código de invitación en el servidor antes de crear
  la cuenta (sería un hook de Auth o una función nueva en la base).
- Quien crea una cuenta puede crear su propio trabajo o sumarse con un código.
- En Supabase el registro de cuentas nuevas queda activado (ver
  [ACCESO.md](../ACCESO.md)).
