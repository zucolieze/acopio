# Glosario: nombres actuales y nombres en español

Cada nombre en inglés que hoy existe en el código y en la base, con el nombre en
español propuesto. La Etapa 7 (frontend) y la Etapa 8 (base de datos) lo siguen
al pie de la letra.

Reglas (ver [ARQUITECTURA.md](ARQUITECTURA.md)):

- Sin tildes ni `ñ` en identificadores (`campania`, `anio`, `descarga`).
- Se mantienen en inglés el prefijo `use` de los hooks, las palabras clave del
  lenguaje, las APIs de React y los nombres de carpetas de capa (`components/`,
  `hooks/`, `model/`).
- Los nombres propios (Supabase, Google, Vercel) no se traducen.
- Roles: `proveedor` → `carrero` y `cliente` → `observador`.
- En la base: tablas en plural y columnas en singular, minúsculas con guion bajo.
  En el código: `PascalCase` para tipos y componentes, `camelCase` para
  funciones y variables.

## Decisiones confirmadas

Confirmadas por el responsable del proyecto:

1. **Descarga** es el término para el código, la base y la interfaz (`descargas`, `Descarga`). `pesada` deja de usarse.
2. **Bitácora**: `bitacora_cambios` en la base y `RegistroBitacora` en el código.
3. **Integrante**: `integrantes` para la tabla de la base (`members`).
4. **Miembro**: se usa `Miembro` (en lugar de `Membresia`) para lo que une a una persona con un trabajo y su rol.
5. **Campaña**: `campanias`, sin `ñ`.
6. **Fijado**: `fijado` para el destino fijado entre trabajos.
7. **Enlace de ingreso**: `enlace de ingreso` / `enlaceIngreso` para el magic link.
8. **Rol `admin`**: se conserva, solo para pruebas.
9. **Pantalla `login`**: el valor de pantalla se mantiene como `login`. La feature (carpeta) `auth` sigue llamándose `acceso`.
10. **Bitácora (Etapa 8)**: el valor `carga` de `tipo_entidad` se mantiene y los registros viejos conservan las columnas en inglés dentro de `cambios`.
11. **Historial de humedad (Etapa 8)**: sus claves JSON pasan a español (`opening` → `inicial`, `opening_at` → `inicial_en`, `closing` → `cierre`, `closing_at` → `cierre_en`, `closed_at` → `cerrado_en`).
12. **Disparador de `auth` (Etapa 8)**: `on_auth_user_created` vive en el esquema `auth` y no se renombra; solo su función pasa a `manejar_usuario_nuevo`.
13. **Cliente de Supabase**: `ClienteSupabase` y `obtenerClienteSupabase` nombran el cliente de la biblioteca, no un rol, y se mantienen.

Pendiente de definir en su etapa:

- **Fuera del glosario:** los nombres de las clases CSS se definen en la
    Etapa 3 (son locales a cada módulo). Los de índices y restricciones de la
    base siguen la regla `<tabla>_<columna>_<tipo>` y están más abajo.

## Features (carpetas)

| Actual | Propuesto |
|---|---|
| `auth` | `acceso` |
| `groups` | `trabajos` |
| `loads` | `cargas` |
| — | `legal` (nueva en la Etapa 11) |
| — | `reportes` (nueva en la Etapa 12) |

## Conceptos del dominio (tipos)

| Actual | Propuesto | Nota |
|---|---|---|
| Group | `Trabajo` | |
| Season | `Campania` | confirmado (sin `ñ`) |
| Field | `Campo` | |
| Lot | `Lote` | |
| Member | `Integrante` | confirmado |
| Membership | `Miembro` | confirmado: lo que une a una persona con un trabajo y su rol |
| WorkMember | `IntegranteDelTrabajo` | |
| Destination | `Destino` | |
| Load | `Descarga` | confirmado (también en la interfaz) |
| ChangeAudit | `RegistroBitacora` | confirmado |
| ExternalLoad | `DescargaAjena` | descargas de gente sin la app (Etapa 7b) |
| Profile | `Perfil` | |
| GroupActivity | `ActividadDelTrabajo` | |
| HumiditySession | `EtapaHumedad` | etapa anterior de un destino reactivado |
| DestinationType | `TipoDestino` | valores `camion`, `silo`, `silobolsa` (ya en español) |
| DestinationStatus | `EstadoDestino` | valores `activo`, `cerrado` (ya en español) |
| MemberRole | `RolIntegrante` | valores `carrero`, `observador`, `admin` |
| DestinationChanges | `CambiosDestino` | |
| LotChanges | `CambiosLote` | |
| WorkMode | `Modalidad` | valores `observador`, `carrero`, `admin` |
| AppScreen | `PantallaApp` | valores `login` (se mantiene), `modalidad`, `menu`, `trabajo` |
| AuthMode | `ModoAcceso` | valores `entrar`, `clave`, `crear`, `recuperar` (ya en español) |
| WorkMenuAction | `AccionMenuTrabajos` | valores `crear`, `elegir`, `sumarme` (ya en español) |
| Tab | `Pestana` | valores `activos`, `nuevo`, `historial`, `lotes`, `info` |

## Base de datos

### Tablas

| Actual | Propuesto |
|---|---|
| `profiles` | `perfiles` |
| `groups` | `trabajos` |
| `members` | `integrantes` |
| `seasons` | `campanias` |
| `fields` | `campos` |
| `lots` | `lotes` |
| `destinations` | `destinos` |
| `loads` | `descargas` |
| `change_audit` | `bitacora_cambios` |
| `external_loads` | `descargas_ajenas` |

### Vistas

Nacieron en español en la Etapa 12. "Pesada" es la palabra que usa la gente
para una descarga; la vista la usa porque está pensada para leerse desde
afuera (columnas en
[ARQUITECTURA.md](ARQUITECTURA.md#vistas-de-lectura)).

| Vista | Qué tiene |
|---|---|
| `vista_pesadas` | Una fila por descarga (`descargas`) o descarga ajena (`descargas_ajenas`) |
| `vista_destinos` | Una fila por destino con sus totales |

### Columnas

| Tabla | Actual | Propuesto |
|---|---|---|
| `profiles` | `full_name` | `nombre_completo` |
| `profiles` | `updated_at` | `actualizado_en` |
| `groups` | `name` | `nombre` |
| `groups` | `invite_code` | `codigo_invitacion` |
| `groups` | `created_by` | `creado_por` |
| `groups` | `created_at` | `creado_en` |
| `groups` | `deleted_at` | `eliminado_en` |
| `groups` | `archived_at` | `archivado_en` |
| `members` | `group_id` | `trabajo_id` |
| `members` | `user_id` | `usuario_id` |
| `members` | `role` | `rol` |
| `members` | `created_at` | `creado_en` |
| `seasons` | `group_id` | `trabajo_id` |
| `seasons` | `name` | `nombre` |
| `seasons` | `year` | `anio` |
| `seasons` | `created_at` | `creado_en` |
| `fields` | `group_id` | `trabajo_id` |
| `fields` | `season_id` | `campania_id` |
| `fields` | `name` | `nombre` |
| `fields` | `created_at` | `creado_en` |
| `lots` | `field_id` | `campo_id` |
| `lots` | `name` | `nombre` |
| `lots` | `cereal` | `cereal` |
| `lots` | `hectares` | `hectareas` |
| `lots` | `created_at` | `creado_en` |
| `lots` | `deleted_at` | `eliminado_en` |
| `destinations` | `group_id` | `trabajo_id` |
| `destinations` | `lot_id` | `lote_id` |
| `destinations` | `destination_type` | `tipo` |
| `destinations` | `name` | `nombre` |
| `destinations` | `status` | `estado` |
| `destinations` | `pinned` | `fijado` |
| `destinations` | `closed_from_group_id` | `cerrado_desde_trabajo_id` |
| `destinations` | `capacity_kg` | `capacidad_kilos` |
| `destinations` | `opening_humidity` | `humedad_inicial` |
| `destinations` | `opening_humidity_at` | `humedad_inicial_en` |
| `destinations` | `closing_humidity` | `humedad_cierre` |
| `destinations` | `closing_humidity_at` | `humedad_cierre_en` |
| `destinations` | `humidity_history` | `historial_humedad` |
| `destinations` | `created_by` | `creado_por` |
| `destinations` | `created_at` | `creado_en` |
| `destinations` | `closed_at` | `cerrado_en` |
| `destinations` | `deleted_at` | `eliminado_en` |
| `loads` | `destination_id` | `destino_id` |
| `loads` | `lot_id` | `lote_id` |
| `loads` | `date` | `fecha` |
| `loads` | `kg` | `kilos` |
| `loads` | `created_by` | `creado_por` |
| `loads` | `created_at` | `creado_en` |
| `loads` | `deleted_at` | `eliminado_en` |
| `change_audit` | `group_id` | `trabajo_id` |
| `change_audit` | `destination_id` | `destino_id` |
| `change_audit` | `entity_type` | `tipo_entidad` |
| `change_audit` | `entity_id` | `entidad_id` |
| `change_audit` | `action` | `accion` |
| `change_audit` | `actor_id` | `actor_id` |
| `change_audit` | `occurred_at` | `ocurrio_en` |
| `change_audit` | `changes` | `cambios` |
| `change_audit` | `kg_delta` | `diferencia_kilos` |
| `external_loads` | `group_id` | `trabajo_id` |
| `external_loads` | `lot_id` | `lote_id` |
| `external_loads` | `destination_id` | `destino_id` |
| `external_loads` | `counts_in_destination` | `suma_al_destino` |
| `external_loads` | `owner_name` | `duenio` |
| `external_loads` | `kg` | `kilos` |
| `external_loads` | `date` | `fecha` |
| `external_loads` | `created_by` | `creado_por` |
| `external_loads` | `created_at` | `creado_en` |
| `external_loads` | `deleted_at` | `eliminado_en` |

`id` queda como `id` en todas las tablas. Los valores de `entity_type`
(`trabajo`, `campo`, `lote`, `destino`, `carga`) y de `action` (`editar`,
`eliminar`) y las claves `antes` y `despues` del JSON de `changes` ya están en
español y no se tocan (el valor `carga` se revisa si se confirma el punto 1 de
las dudas).

### Tipos enumerados

| Actual | Propuesto | Valores |
|---|---|---|
| `member_role` | `rol_integrante` | `proveedor` → `carrero`, `cliente` → `observador`, `admin` |
| `destination_type` | `tipo_destino` | `camion`, `silo`, `silobolsa` |
| `destination_status` | `estado_destino` | `activo`, `cerrado` |

### Restricciones e índices

Aplicados en la Etapa 8. Renombrar una clave primaria o única renombra también
su índice.

| Tabla | Actual | Propuesto |
|---|---|---|
| `perfiles` | `profiles_pkey`, `profiles_full_name_check`, `profiles_id_fkey` | `perfiles_pkey`, `perfiles_nombre_completo_check`, `perfiles_id_fkey` |
| `trabajos` | `groups_pkey`, `groups_name_check`, `groups_invite_code_check`, `groups_invite_code_key`, `groups_created_by_fkey` | `trabajos_pkey`, `trabajos_nombre_check`, `trabajos_codigo_invitacion_check`, `trabajos_codigo_invitacion_key`, `trabajos_creado_por_fkey` |
| `integrantes` | `members_pkey`, `members_group_id_user_id_key`, `members_group_id_fkey`, `members_user_id_fkey`, `members_user_id_group_id_idx` | `integrantes_pkey`, `integrantes_trabajo_id_usuario_id_key`, `integrantes_trabajo_id_fkey`, `integrantes_usuario_id_fkey`, `integrantes_usuario_id_trabajo_id_idx` |
| `campanias` | `seasons_pkey`, `seasons_name_check`, `seasons_year_check`, `seasons_group_id_name_key`, `seasons_id_group_id_key`, `seasons_group_id_fkey`, `seasons_group_id_idx` | `campanias_pkey`, `campanias_nombre_check`, `campanias_anio_check`, `campanias_trabajo_id_nombre_key`, `campanias_id_trabajo_id_key`, `campanias_trabajo_id_fkey`, `campanias_trabajo_id_idx` |
| `campos` | `fields_pkey`, `fields_name_check`, `fields_id_group_id_key`, `fields_season_id_name_key`, `fields_season_id_group_id_fkey`, `fields_group_id_season_id_idx` | `campos_pkey`, `campos_nombre_check`, `campos_id_trabajo_id_key`, `campos_campania_id_nombre_key`, `campos_campania_id_trabajo_id_fkey`, `campos_trabajo_id_campania_id_idx` |
| `lotes` | `lots_pkey`, `lots_name_check`, `lots_cereal_check`, `lots_hectares_check`, `lots_field_id_name_key`, `lots_field_id_fkey`, `lots_field_id_idx` | `lotes_pkey`, `lotes_nombre_check`, `lotes_cereal_check`, `lotes_hectareas_check`, `lotes_campo_id_nombre_key`, `lotes_campo_id_fkey`, `lotes_campo_id_idx` |
| `destinos` | `destinations_pkey`, `destinations_name_check`, `destinations_capacity_positive`, `destinations_check`, `destinations_humidity_history_check`, `destinations_humidity_range`, `destinations_humidity_timestamps`, `destinations_storage_humidity`, `destinations_opening_humidity_format`, `destinations_closing_humidity_format` | `destinos_pkey`, `destinos_nombre_check`, `destinos_capacidad_kilos_check`, `destinos_estado_cerrado_en_check`, `destinos_historial_humedad_check`, `destinos_humedad_rango_check`, `destinos_humedad_fechas_check`, `destinos_humedad_por_tipo_check`, `destinos_humedad_inicial_formato_check`, `destinos_humedad_cierre_formato_check` |
| `destinos` | `destinations_group_id_fkey`, `destinations_lot_id_fkey`, `destinations_created_by_fkey`, `destinations_closed_from_group_id_fkey` | `destinos_trabajo_id_fkey`, `destinos_lote_id_fkey`, `destinos_creado_por_fkey`, `destinos_cerrado_desde_trabajo_id_fkey` |
| `destinos` | `destinations_group_deleted_idx`, `destinations_group_status_created_idx`, `destinations_lot_id_idx` | `destinos_trabajo_id_eliminado_en_idx`, `destinos_trabajo_id_estado_creado_en_idx`, `destinos_lote_id_idx` |
| `descargas` | `loads_pkey`, `loads_kg_check`, `loads_destination_id_fkey`, `loads_lot_id_fkey`, `loads_created_by_fkey` | `descargas_pkey`, `descargas_kilos_check`, `descargas_destino_id_fkey`, `descargas_lote_id_fkey`, `descargas_creado_por_fkey` |
| `descargas` | `loads_created_by_idx`, `loads_destination_date_idx`, `loads_destination_deleted_date_idx`, `loads_lot_id_idx` | `descargas_creado_por_idx`, `descargas_destino_id_fecha_idx`, `descargas_destino_id_eliminado_en_fecha_idx`, `descargas_lote_id_idx` |
| `bitacora_cambios` | `change_audit_pkey`, `change_audit_action_check`, `change_audit_entity_type_check`, `change_audit_group_id_fkey`, `change_audit_actor_id_fkey`, `change_audit_group_occurred_idx`, `change_audit_destination_occurred_idx` | `bitacora_cambios_pkey`, `bitacora_cambios_accion_check`, `bitacora_cambios_tipo_entidad_check`, `bitacora_cambios_trabajo_id_fkey`, `bitacora_cambios_actor_id_fkey`, `bitacora_cambios_trabajo_id_ocurrio_en_idx`, `bitacora_cambios_destino_id_ocurrio_en_idx` |
| `descargas_ajenas` | `external_loads_pkey`, `external_loads_kg_check`, `external_loads_owner_name_check`, `external_loads_destination_to_count`, `external_loads_group_id_fkey`, `external_loads_lot_id_fkey`, `external_loads_destination_id_fkey`, `external_loads_created_by_fkey` | `descargas_ajenas_pkey`, `descargas_ajenas_kilos_check`, `descargas_ajenas_duenio_check`, `descargas_ajenas_suma_al_destino_check`, `descargas_ajenas_trabajo_id_fkey`, `descargas_ajenas_lote_id_fkey`, `descargas_ajenas_destino_id_fkey`, `descargas_ajenas_creado_por_fkey` |
| `descargas_ajenas` | `external_loads_group_id_idx`, `external_loads_lot_id_idx`, `external_loads_destination_id_idx` | `descargas_ajenas_trabajo_id_idx`, `descargas_ajenas_lote_id_idx`, `descargas_ajenas_destino_id_idx` |

### Funciones SQL

| Actual | Propuesto |
|---|---|
| `can_add_load` | `puede_agregar_descarga` |
| `can_view_profile` | `puede_ver_perfil` |
| `create_default_work_structure` | `crear_estructura_inicial_trabajo` |
| `create_group` | `crear_trabajo` |
| `destination_cereal_conflict` | `destino_tiene_cereal_mezclado` |
| `destination_has_my_lots` | `destino_tiene_mis_lotes` |
| `ensure_default_work_structure` | `asegurar_estructura_inicial_trabajo` |
| `handle_new_user` | `manejar_usuario_nuevo` |
| `has_role_for_destination` | `tiene_rol_para_destino` |
| `has_role_for_field` | `tiene_rol_para_campo` |
| `has_role_for_group` | `tiene_rol_para_trabajo` |
| `has_role_for_lot` | `tiene_rol_para_lote` |
| `is_debug_admin` | `es_admin_de_prueba` |
| `is_group_active` | `trabajo_esta_activo` |
| `is_group_member` | `es_integrante_del_trabajo` |
| `is_member_of_lot_group` | `es_integrante_del_trabajo_del_lote` |
| `join_group` | `unirse_a_trabajo` |
| `lot_group_id` | `trabajo_del_lote` |
| `lot_used_in_my_destinations` | `lote_usado_en_mis_destinos` |
| `prevent_deleting_lot_with_active_destinations` | `impedir_eliminar_lote_con_destinos_activos` |
| `record_entity_change` | `registrar_cambio_en_bitacora` |
| `reopen_destination` | `reactivar_destino` |
| `restore_destination` | `restaurar_destino` |
| `set_group_archived` | `archivar_trabajo` |
| `set_load_attribution` | `asignar_responsable_descarga` |
| `set_profile_updated_at` | `actualizar_fecha_perfil` |
| `validate_destination_cereal` | `validar_cereal_destino` |
| `validate_destination_details` | `validar_datos_destino` |
| `validate_load_lot` | `validar_lote_descarga` |
| `validate_external_load` | `validar_descarga_ajena` |
| `validate_lot_cereal` | `validar_cereal_lote` |
| `validate_truck_license_plate` | `validar_patente_camion` |

Los parámetros (`p_group_id`, `p_name`, `p_role`, `p_invite_code`,
`p_destination_id`, `p_opening_humidity`, `p_archived`, `p_load_id`,
`p_created_by`, `p_lot_id`, `p_extra_lot_id`, `p_field_id`, `p_profile_id`)
siguen el mismo patrón: `p_trabajo_id`, `p_nombre`, `p_rol`,
`p_codigo_invitacion`, `p_destino_id`, `p_humedad_inicial`, `p_archivado`,
`p_descarga_id`, `p_creado_por`, `p_lote_id`, `p_lote_extra_id`, `p_campo_id`,
`p_perfil_id`.

### Triggers

| Actual | Propuesto |
|---|---|
| `audit_destinations_update` | `bitacora_destinos_al_actualizar` |
| `audit_fields_update` | `bitacora_campos_al_actualizar` |
| `audit_groups_update` | `bitacora_trabajos_al_actualizar` |
| `audit_loads_update` | `bitacora_descargas_al_actualizar` |
| `audit_lots_update` | `bitacora_lotes_al_actualizar` |
| `create_default_work_structure_after_group_insert` | `crear_estructura_inicial_tras_crear_trabajo` |
| `on_auth_user_created` | no se renombra (está en el esquema `auth`) |
| `prevent_lot_deletion_with_active_destinations` | `impedir_eliminar_lote_con_destinos_activos` |
| `set_profile_updated_at` | `actualizar_fecha_perfil` |
| `validate_destination_cereal_before_update` | `validar_cereal_destino_antes_de_actualizar` |
| `validate_destination_details_before_write` | `validar_datos_destino_antes_de_guardar` |
| `validate_load_lot_before_write` | `validar_lote_descarga_antes_de_guardar` |
| `validate_external_load_before_write` | `validar_descarga_ajena_antes_de_guardar` |
| `validate_lot_cereal_before_update` | `validar_cereal_lote_antes_de_actualizar` |
| `validate_truck_license_plate_before_write` | `validar_patente_camion_antes_de_guardar` |

### Políticas RLS

Aplicados en la Etapa 8 y verificados contra el respaldo de la base real. Los
nombres de política tienen como máximo 63 bytes (límite de Postgres), por eso
uno quedó más corto que la propuesta original.

| Tabla | Actual | Propuesto |
|---|---|---|
| `profiles` | Profiles are visible to the user and their group | El perfil lo ven la persona y su trabajo |
| `profiles` | Users can update their own profile | Cada persona edita su propio perfil |
| `groups` | Members can view their groups | Los integrantes ven sus trabajos |
| `groups` | Providers can update group work | El carrero edita el trabajo |
| `members` | Members can view their group roster | Los integrantes ven la lista del trabajo |
| `seasons` | Members can view group seasons | Los integrantes ven las campañas |
| `seasons` | Providers can create group seasons | El carrero crea campañas |
| `seasons` | Providers can update group seasons | El carrero edita campañas |
| `seasons` | Providers can delete group seasons | El carrero elimina campañas |
| `fields` | Members can view group fields | Los integrantes ven los campos |
| `fields` | Providers can create group fields | El carrero crea campos |
| `fields` | Observers can create group fields | El observador crea campos |
| `fields` | Work members can update group fields | Los integrantes editan campos |
| `fields` | Providers can delete group fields | El carrero elimina campos |
| `fields` | Members can view fields of lots loaded into their destinations | Los integrantes ven campos de lotes cargados en sus destinos |
| `lots` | Members can view lots in their groups | Los integrantes ven los lotes del trabajo |
| `lots` | Providers can create lots in their groups | El carrero crea lotes |
| `lots` | Observers can create lots in their groups | El observador crea lotes |
| `lots` | Work members can update lots in their groups | Los integrantes editan lotes |
| `lots` | Members can view lots loaded into their destinations | Los integrantes ven los lotes cargados en sus destinos |
| `destinations` | Members can view active destinations in their groups | Los integrantes ven los destinos del trabajo |
| `destinations` | Providers can create destinations | El carrero crea destinos |
| `destinations` | Providers can update destinations | El carrero edita destinos |
| `destinations` | Observers can update destinations | El observador edita destinos |
| `destinations` | Members can view destinations holding their lots | Los integrantes ven los destinos que tienen sus lotes |
| `loads` | Members can view loads in their groups | Los integrantes ven las descargas del trabajo |
| `loads` | Providers can add loads to active destinations | El carrero agrega descargas a destinos activos |
| `loads` | Providers can update loads in their groups | El carrero edita descargas |
| `loads` | Members can view loads from their lots | Los integrantes ven las descargas de sus lotes |
| `change_audit` | Members can view work change history | Los integrantes ven la bitácora del trabajo |
| `external_loads` | Members can view external loads in their groups | Los integrantes ven las descargas ajenas del trabajo |
| `external_loads` | Work members can add external loads | Los integrantes agregan descargas ajenas |
| `external_loads` | Work members can update external loads | Los integrantes editan descargas ajenas |

## Código del frontend

Aplicado en la Etapa 7. Además de estos nombres, los manejadores, estados y
booleanos siguen las convenciones de [ARQUITECTURA.md](ARQUITECTURA.md). El recuadro
que envuelve una tarjeta de destino se llama `RecuadroDestino`, para dejar
`TarjetaDestino` al componente que el glosario llama así.

### Hooks

| Actual | Propuesto |
|---|---|
| `useAuth` | `useAcceso` |
| `useGroups` | `useTrabajos` |
| `useLoads` | `useCargas` |

### Modelo (acceso a Supabase)

Archivos: `authRepository.ts` → `repositorioAcceso.ts`, `groupsRepository.ts` →
`repositorioTrabajos.ts`, `loadsRepository.ts` → `repositorioCargas.ts`.

| Actual | Propuesto |
|---|---|
| `fetchProfileName` | `obtenerNombrePerfil` |
| `saveProfileName` | `guardarNombrePerfil` |
| `signIn` | `iniciarSesion` |
| `signUp` | `crearCuenta` |
| `sendMagicLink` | `enviarEnlaceIngreso`  |
| `signInWithGoogle` | `iniciarSesionConGoogle` |
| `sendPasswordReset` | `enviarRecuperacionClave` |
| `updatePassword` | `cambiarClave` |
| `signOut` | `cerrarSesion` |
| `authErrorMessage` | `mensajeErrorAcceso` |
| `readAuthErrorFromUrl` | `leerErrorAccesoDeUrl` |
| `clearAuthErrorFromUrl` | `limpiarErrorAccesoDeUrl` |
| `fetchMemberships` | `obtenerMiembros` |
| `setGroupArchived` | `archivarTrabajo` |
| `createGroup` | `crearTrabajo` |
| `joinGroup` | `unirseATrabajo` |
| `updateGroup` | `actualizarTrabajo` |
| `softDeleteGroup` | `eliminarTrabajo` |
| `fetchGroupActivity` | `obtenerActividadDelTrabajo` |
| `createField` | no se renombra: se borra en la verificación final (hoy sin uso) |
| `updateField` | no se renombra: se borra en la verificación final (hoy sin uso) |
| `createLot` | `crearLote` |
| `updateLot` | `actualizarLote` |
| `updateLotDetails` | `actualizarDatosLote` |
| `softDeleteLot` | `eliminarLote` |
| `createDestination` | `crearDestino` |
| `addLoad` | `agregarDescarga` |
| `closeDestination` | `cerrarDestino` |
| `updateDestination` | `actualizarDestino` |
| `softDeleteDestination` | `eliminarDestino` |
| `updateLoad` | `actualizarDescarga` |
| `updateLoadAttribution` | `asignarResponsableDescarga` |
| `setDestinationPinned` | `fijarDestino` |
| `reopenDestination` | `reactivarDestino` |
| `restoreDestination` | `restaurarDestino` |
| `softDeleteLoad` | `eliminarDescarga` |
| `addExternalLoad` | `agregarDescargaAjena` |
| `updateExternalLoad` | `actualizarDescargaAjena` |
| `softDeleteExternalLoad` | `eliminarDescargaAjena` |

### Componentes

| Actual | Propuesto |
|---|---|
| `AppController` | `ControladorApp` (se eliminó en la Etapa 9: lo reemplazan `RaizApp`, `ContextoApp` y las rutas de `app/rutas/`) |
| `AuthPage` | `PaginaAcceso` |
| `ResetPasswordPage` | `PaginaCambioClave` |
| `ProfileNamePage` | `PaginaNombrePerfil` |
| `ModeSelectionPage` | `PaginaModalidad` |
| `WorkMenuPage` | `PaginaTrabajos` |
| `DashboardPage` | `PaginaTablero` |
| `DestinationBrowser` | `BuscadorDestinos` |
| `DestinationCard` | `TarjetaDestino` |
| `DestinationHeading` | `EncabezadoDestino` |
| `DestinationManagement` | `GestionDestino` |
| `CapacitySummary` | `ResumenCapacidad` |
| `HumiditySummary` | `ResumenHumedad` |
| `NewDestinationForm` | `FormularioNuevoDestino` |
| `ReopenDestination` | `ReactivarDestino` |
| `LoadList` | `ListaDescargas` |
| `LotManagement` | `GestionLotes` |
| `LotSummary` | `ResumenLotes` |
| `WorkStructureManagement` | `GestionLotesDelCampo`  |
| `WorkSettings` | `AjustesTrabajo` |
| `AuditList` | `ListaBitacora`  |
| `ExternalLoadForm` | `FormularioDescargaAjena` |

### Componentes compartidos (`shared/ui`)

| Actual | Propuesto |
|---|---|
| `Brand` | `Marca` |
| `EmptyState` | `EstadoVacio` |
| `Feedback` | `Aviso` |
| `InstallHint` | `IndicacionInstalar` |
| (clases `.button`, `.panel`, `.tabs`, `.status-badge`) | `Boton`, `Panel`, `Pestanas`, `EtiquetaEstado` |

### Utilidades y constantes

| Actual | Propuesto |
|---|---|
| `messageFromError` | `mensajeDeError` |
| `formatKilos` | `formatearKilos` |
| `formatDate` | `formatearFecha` |
| `formatPeriod` | `formatearPeriodo` |
| `formatHumidityInput` | `formatearEntradaHumedad` |
| `parseHumidity` | `leerHumedad` |
| `humidityToInput` | `humedadAEntrada` |
| `formatHumidity` | `formatearHumedad` |
| `HUMIDITY_PATTERN` | `PATRON_HUMEDAD` |
| `HUMIDITY_ERROR` | `ERROR_HUMEDAD` |
| `normalizePlate` | `normalizarPatente` |
| `isArgentinePlate` | `esPatenteArgentina` |
| `isValidPlate` | `esPatenteValida` |
| `readStored` | `leerGuardado` |
| `writeStored` | `guardar` |
| `clearStored` | `borrarGuardados` |
| `getSupabaseClient` | `obtenerClienteSupabase` |
| `workLabel` | `etiquetaTrabajo` |
| `cerealOptions` | `opcionesCereal` |
| `destinationLabels` | `etiquetasDestino` |
| `modeLabels` | `etiquetasModalidad` |
