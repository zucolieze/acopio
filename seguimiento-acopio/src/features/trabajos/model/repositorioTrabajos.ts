import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'
import { aRol, aRolEnBase } from '@/shared/lib/mapeoRoles'
import type { RolIntegrante } from '@/shared/types/dominio'
import { formatearPeriodo } from '@/shared/utils/formato'
import type { Miembro } from '../tipos'

type Cliente = SupabaseClient<Database>

export async function obtenerMiembros(
  cliente: Cliente,
  usuarioId: string,
): Promise<Miembro[]> {
  const { data: filasIntegrantes, error: errorIntegrantes } = await cliente
    .from('members')
    .select('group_id, role')
    .eq('user_id', usuarioId)

  if (errorIntegrantes) throw errorIntegrantes
  if (filasIntegrantes.length === 0) return []

  const { data: trabajos, error: errorTrabajos } = await cliente
    .from('groups')
    .select('id, name, invite_code, deleted_at, created_at, archived_at')
    .in('id', filasIntegrantes.map((integrante) => integrante.group_id))

  if (errorTrabajos) throw errorTrabajos

  const trabajosPorId = new Map(trabajos.map((trabajo) => [trabajo.id, trabajo]))
  return filasIntegrantes.flatMap((integrante) => {
    const trabajo = trabajosPorId.get(integrante.group_id)
    return trabajo && trabajo.deleted_at === null
      ? [{
          trabajoId: trabajo.id,
          nombreTrabajo: trabajo.name,
          periodo: formatearPeriodo(trabajo.created_at),
          codigoInvitacion: trabajo.invite_code,
          rol: aRol(integrante.role),
          archivado: trabajo.archived_at !== null,
        }]
      : []
  })
}

export async function archivarTrabajo(cliente: Cliente, trabajoId: string, archivado: boolean) {
  const { error } = await cliente.rpc('set_group_archived', {
    p_group_id: trabajoId,
    p_archived: archivado,
  })
  if (error) throw error
}

export async function crearTrabajo(
  cliente: Cliente,
  nombre: string,
  rol: RolIntegrante,
) {
  const { data: datos, error } = await cliente.rpc('create_group', {
    p_name: nombre,
    p_role: aRolEnBase(rol),
  })

  if (error) throw error
  if (!datos) throw new Error('No se pudo crear el trabajo.')
  return datos
}

export async function unirseATrabajo(
  cliente: Cliente,
  codigoInvitacion: string,
  rol: RolIntegrante,
) {
  const { data: datos, error } = await cliente.rpc('join_group', {
    p_invite_code: codigoInvitacion,
    p_role: aRolEnBase(rol),
  })

  if (error) throw error
  if (!datos) throw new Error('No se pudo ingresar al trabajo.')
  return datos
}

export async function actualizarTrabajo(
  cliente: Cliente,
  trabajoId: string,
  nombre: string,
) {
  const { data: datos, error } = await cliente
    .from('groups')
    .update({ name: nombre })
    .eq('id', trabajoId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el trabajo o no tenés permiso para editarlo.')
}

export async function eliminarTrabajo(cliente: Cliente, trabajoId: string) {
  const { data: datos, error } = await cliente
    .from('groups')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', trabajoId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!datos) throw new Error('No se encontró el trabajo o ya fue eliminado.')
}
