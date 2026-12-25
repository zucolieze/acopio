# Hoja de ruta

El orden de las etapas del refactor está en `plan-refactor-acopio.md` (raíz del
repositorio). Acá están los objetivos de producto y lo que queda fuera de
alcance.

## Objetivo de evolución

Mantener un monolito modular y portable que pueda servir como base para forks:
dominio organizado por features, acceso a datos aislado en modelos y vistas que
no consultan Supabase directamente. Se priorizan cambios incrementales y simples
antes que una plataforma genérica.

## Próximos pasos de producto

1. **Avisos de datos pendientes:** definir qué significa "fin de jornada" y qué
   campos incompletos deben generar un aviso dentro de la aplicación.
2. **Estructura agrícola:** habilitar la selección y administración de campañas
   (hoy se crea una campaña inicial por trabajo y no hay pantallas para
   administrarlas).
3. **Datos de descarga:** variedad del cereal y otros datos acordados,
   manteniendo breve la carga del carrero. (El tipo de cereal ya está en el
   lote.)
4. **Vista del observador:** filtros por campaña, campo y lote y totales por
   destino. **Hecho en la Etapa 12** con la pantalla Reportes, que también usa
   el carrero. Falta el detalle en tiempo real (Reportes se actualiza al abrir,
   al volver a la app o con "Actualizar") y quitarle al observador los permisos
   de escritura sobre las descargas.
5. **Tabla y exportación a Excel (Etapa 12): hecho.** Pantalla Reportes con
   tabla de pesadas y de destinos, filtros por trabajo, campaña, campo, lote,
   destino y fechas, orden por columna, totales y descarga en CSV para Excel en
   español. Ver [FUNCIONALIDADES.md](FUNCIONALIDADES.md).
6. **Monitores de planta (a futuro):** poder enviar estos datos a monitores de
   estado de una planta de silos, usando las vistas de lectura como contrato.
   **La base quedó hecha en la Etapa 12:** `vista_pesadas` y `vista_destinos`
   y la decisión [vistas-como-contrato](decisiones/vistas-como-contrato.md). La
   integración y el usuario de solo lectura quedan fuera del plan actual.
7. **Responsive (Etapa 4):** que la app sea cómoda en celular, tablet y PC.
8. **Publicación en Play Store (etapas 11 y 13):** como PWA empaquetada
   (Trusted Web Activity), no como app nativa.
9. **Responsabilidades finales:** definir quién puede restaurar y reactivar
   destinos y volver a restringir los permisos (hoy son temporalmente
   abiertos; ver [SEGURIDAD.md](SEGURIDAD.md)).
10. **Validar seguridad y despliegue:** probar RLS y roles con las cuentas de
    prueba y revisar el flujo remoto antes de sumar usuarios del piloto.

## Pendiente para la verificación final

Tareas que se dejan para la última etapa del refactor (Etapa 13), cuando se
verifica y valida todo:

- **Borrar código sin uso:** `createField` y `updateField` en
  `features/cargas/model/repositorioCargas.ts`. El frontend ya no los llama porque
  el campo se crea solo con el trabajo. Mientras tanto no se renombran en la
  Etapa 7.
- **Confirmar la configuración remota** de [ACCESO.md](ACCESO.md) mirando el
  panel de Supabase: registro abierto, ingreso con Google y SMTP propio.
- **Nombres de los canales de Realtime:** `group-activity-<id>` (en
  `features/cargas/model/tiempoReal.ts`) y `group-memberships-<id>` (en
  `features/trabajos/model/tiempoReal.ts`) siguen en inglés.
  Son etiquetas del cliente, no de la base: se pasan a español sin migración.
- **Script `db:push`:** con la CLI 3.8, `supabase db push` sin `--remote` apunta
  a la base local, así que `npm.cmd run db:push` no publica nada. Decidir si se
  borra o se renombra (por ejemplo `db:push:local`) para que nadie crea que
  publica en el remoto. El remoto se publica a mano siguiendo
  [DEPLOY.md](DEPLOY.md).
- **Publicar la base en español (Etapa 8)** junto con la integración del
  refactor en `main`, siguiendo [DEPLOY.md](DEPLOY.md): la migración
  `20261226100000_base_en_espaniol.sql` deja sin funcionar al frontend
  anterior. Va junto con `20261227100000_vistas_de_lectura.sql` (Etapa 12).
- **Abrir el archivo exportado en Excel** (Windows, en español) y revisar
  acentos, decimales y fechas. En la Etapa 12 se verificó el contenido del
  archivo, pero no se pudo abrir en Excel porque no estaba instalado.
- **Descargar el archivo desde la app instalada** en Android y en iPhone: en
  iPhone, las PWA instaladas a veces abren la descarga en una vista previa en
  lugar de guardarla.
- **Kilos con decimales en pantalla:** la app muestra los kilos redondeados
  (12.500,5 se ve 12.501), también en Reportes; el archivo exportado conserva
  los decimales. Decidir si se muestran.

- **Avisos que tapan a otros:** el aviso "Trabajo creado…" o "Te sumaste al
  trabajo" queda guardado hasta que se toca otra cosa; cuando se oculta a los 10
  segundos sigue tapando los avisos siguientes del tablero (por ejemplo "Lote
  creado" o "Destino abierto"). Ya pasaba antes de la Etapa 9.
- **Pantalla de error de las rutas:** si una pantalla falla, se ve la pantalla
  de error por defecto de React Router (en inglés). Agregar un `errorElement`
  en español en `app/enrutador.tsx`.
- **Completar las páginas legales** antes de publicar: los `TODO` de
  `/privacidad` y `/terminos` (razón social, contacto, región de los servidores,
  plazos, precio y jurisdicción), idealmente revisados por un abogado.
- **Probar el regreso desde Google con la app instalada** en Android y en iPhone
  y anotar el resultado en [ACCESO.md](ACCESO.md). Necesita Google activo en un
  Preview o en producción.
- **Configurar Supabase y Google Cloud** siguiendo las listas de
  [ACCESO.md](ACCESO.md). Si Google pide una página principal más completa para
  verificar la marca, hace falta una página de presentación pública.

## Fuera de alcance

- Mobile-first con botones grandes y formularios cortos sigue siendo la
  prioridad, para usuarios con poca experiencia tecnológica.
- No implementar por ahora modo offline, mapas o GPS, gráficos ni notificaciones
  push.
- No se agrega Zod: la validación queda como está hoy.
- No se cambia el modelo de datos con entidades nuevas (planta, organización,
  etc.) en el refactor.
- No se agregan pruebas automáticas por ahora.
