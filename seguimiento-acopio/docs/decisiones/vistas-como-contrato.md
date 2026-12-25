# Vistas SQL de lectura como contrato de datos

## Contexto

Se quiere ver los datos en una tabla en PC, exportarlos a Excel y, a futuro,
alimentar monitores de una planta de silos o tableros (Power BI, Grafana), sin
que nada de eso dependa de las tablas internas. Las tablas cambian cuando cambia
la app (en la Etapa 8 se renombraron todas); quien lee desde afuera necesita
algo que no se mueva.

## Decisión

Las vistas de lectura son la **interfaz estable** para leer los datos. Desde la
Etapa 12 son dos (migración `20261227100000_vistas_de_lectura.sql`):

- `vista_pesadas`: una fila por pesada propia o descarga ajena (marcada con
  `es_ajena`), con trabajo, campaña, campo, lote, cereal, destino, tipo,
  patente, estado del destino, kilos, fecha y quién la cargó.
- `vista_destinos`: una fila por destino con sus totales (kilos propios más
  las descargas ajenas que suman al destino), cantidades, límite del camión y
  humedades inicial, de cierre y promedio.

El detalle de cada columna está en [ARQUITECTURA.md](../ARQUITECTURA.md#vistas-de-lectura).

Reglas:

- Columnas planas, en español y con la unidad cuando hace falta
  (`kilos`, `humedad_promedio_porcentaje`). Fechas como `timestamptz`.
- `security_invoker = true`: cada consulta aplica las políticas RLS de quien
  consulta. Sin esto, una vista devolvería datos de todos los grupos.
- Se excluye lo eliminado de forma lógica.
- Solo lectura y solo para cuentas con sesión (`authenticated`); `anon` no
  tiene acceso.
- Dentro de la app, solo la feature `reportes` las lee, desde su `model/`.

### Integraciones futuras (no implementadas)

Un sistema externo leería las vistas por la API de Supabase
(`/rest/v1/vista_pesadas`) con un **usuario de solo lectura**: una cuenta que
sea integrante, con rol `observador`, de los trabajos que tiene que ver. Así las
mismas políticas RLS limitan lo que recibe, y no hace falta darle la clave
`service_role`, que saltea todas las políticas. Ni la integración ni ese
usuario se crean ahora.

### Cómo se cambia una vista

- **Agregar** una columna al final es compatible: se hace con una migración
  nueva (`create or replace view`).
- **Renombrar, borrar o cambiar el tipo o el significado** de una columna
  rompe a quien la lea. En ese caso se crea una vista nueva con versión
  (`vista_pesadas_v2`), se mantiene la anterior mientras alguien la use, se
  avisa y recién después se borra.
- Cualquier cambio se anota en ARQUITECTURA.md.

## Consecuencias

- La tabla de reportes y la exportación leen lo mismo que leería un sistema
  externo: si se ve bien en la app, el contrato funciona.
- Las tablas internas se pueden seguir cambiando, siempre que las vistas
  devuelvan lo mismo.
- Las vistas no cambian el modelo de datos: no guardan nada.
- Postgres no sabe que las columnas de `vista_pesadas` no son nulas (por el
  `union all`), así que los tipos generados las marcan opcionales; el mapeador
  de `reportes` completa los valores de respaldo.
