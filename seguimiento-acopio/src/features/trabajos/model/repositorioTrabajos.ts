import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'
import type { RolIntegrante } from '@/shared/types/dominio'
import { formatearPeriodo } from '@/shared/utils/formato'
import type { Miembro } from '../tipos'

type Conexion = SupabaseClient<Database>

export async function obtenerMiembros(
  conexion: Conexion,
  usuarioId: string,
): Promise<Miembro[]> {
  const { data: filasIntegrantes, error: errorIntegrantes } = await conexion
    .from('integrantes')
    .select('trabajo_id, rol')
    .eq('usuario_id', usuarioId)

  if (errorIntegrantes) throw errorIntegrantes
  if (filasIntegrantes.length === 0) return []

  const { data: trabajos, error: errorTrabajos } = await conexion
    .from('trabajos')
    .select('id, nombre, codigo_invitacion, eliminado_en, creado_en, archivado_en')
    .in('id', filasIntegrantes.map((integrante) => integrante.trabajo_id))

  if (errorTrabajos) throw errorTrabajos

  const trabajosPorId = new Map(trabajos.map((trabajo) => [trabajo.id, trabajo]))
  return filasIntegrantes.flatMap((integrante) => {
    const trabajo = trabajosPorId.get(integrante.trabajo_id)
    return trabajo && trabajo.eliminado_en === null
      ? [{
          trabajoId: trabajo.id,
          nombreTrabajo: trabajo.nombre,
          periodo: formatearPeriodo(trabajo.creado_en),
          codigoInvitacion: trabajo.codigo_invitacion,
          rol: integrante.rol,
          archivado: trabajo.archivado_en !== null,
        }]
      : []
  })
}

export async function archivarTrabajo(conexion: Conexion, trabajoId: string, archivado: boolean) {
  const { error } = await conexion.rpc('archivar_trabajo', {
    p_trabajo_id: trabajoId,
    p_archivado: archivado,
  })
  if (error) throw error
}

export async function crearTrabajo(
  conexion: Conexion,
  nombre: string,
  rol: RolIntegrante,
) {
  const { data: datos, error } = await conexion.rpc('crear_trabajo', {
    p_nombre: nombre,
    p_rol: rol,
  })

  if (error) throw error
  if (!datos) throw new Error('No se pudo crear el trabajo.')
  return datos
}

export async function unirseATrabajo(
  conexion: Conexion,
  codigoInvitacion: string,
  rol: RolIntegrante,
) {
  const { data: datos, error } = await conexion.rpc('unirse_a_trabajo', {
    p_codigo_invitacion: codigoInvitacion,
    p_rol: rol,
  })

  if (error) throw error
  if (!datos) throw new Error('No se pudo ingresar al trabajo.')
  return datos
}

export async function actualizarTrabajo(
  conexion: Conexion,
  trabajoId: string,
  nombre: string,
) {
  const { data: datos, error } = await conexion
    .from('trabajos')
    .update({ nombre })
    .eq('id', trabajoId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el trabajo o no tenés permiso para editarlo.')
}

export async function eliminarTrabajo(conexion: Conexion, trabajoId: string) {
  const { data: datos, error } = await conexion
    .from('trabajos')
    .update({ eliminado_en: new Date().toISOString() })
    .eq('id', trabajoId)
    .is('eliminado_en', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el trabajo o ya fue eliminado.')
}
