import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'

type Conexion = SupabaseClient<Database>

/**
 * Avisa cuando cambia algún trabajo (nombre, archivo, eliminación). Devuelve la
 * función que cierra la suscripción.
 */
export function escucharCambiosDeTrabajos(
  conexion: Conexion,
  usuarioId: string,
  alCambiar: () => void,
) {
  const canal = conexion
    .channel(`trabajos-de-usuario-${usuarioId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'trabajos' }, alCambiar)
    .subscribe()

  return () => {
    void conexion.removeChannel(canal)
  }
}
