import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'

type Conexion = SupabaseClient<Database>

/**
 * Avisa cuando cambia algo de la actividad de un trabajo: destinos, descargas,
 * lotes, campos, descargas ajenas o la bitácora. `alCambiarConexion` recibe si
 * la suscripción está activa ("En vivo"). Devuelve la función que la cierra.
 */
export function escucharActividadDelTrabajo(
  conexion: Conexion,
  trabajoId: string,
  alCambiar: () => void,
  alCambiarConexion: (enVivo: boolean) => void,
) {
  const delTrabajo = `trabajo_id=eq.${trabajoId}`
  const canal = conexion
    .channel(`actividad-trabajo-${trabajoId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'destinos', filter: delTrabajo }, alCambiar)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'descargas' }, alCambiar)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bitacora_cambios', filter: delTrabajo }, alCambiar)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lotes' }, alCambiar)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'campos' }, alCambiar)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'descargas_ajenas', filter: delTrabajo }, alCambiar)
    .subscribe((estado) => alCambiarConexion(estado === 'SUBSCRIBED'))

  return () => {
    void conexion.removeChannel(canal)
  }
}
