import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'
import { aRol, aRolEnBase } from '@/shared/lib/mapeoRoles'
import type { RolIntegrante } from '@/shared/types/dominio'
import { formatearPeriodo } from '@/shared/utils/formato'
import type { Miembro } from '../types'

type Client = SupabaseClient<Database>

export async function fetchMemberships(
  client: Client,
  userId: string,
): Promise<Miembro[]> {
  const { data: memberRows, error: membersError } = await client
    .from('members')
    .select('group_id, role')
    .eq('user_id', userId)

  if (membersError) throw membersError
  if (memberRows.length === 0) return []

  const { data: groups, error: groupsError } = await client
    .from('groups')
    .select('id, name, invite_code, deleted_at, created_at, archived_at')
    .in('id', memberRows.map((member) => member.group_id))

  if (groupsError) throw groupsError

  const groupsById = new Map(groups.map((group) => [group.id, group]))
  return memberRows.flatMap((member) => {
    const group = groupsById.get(member.group_id)
    return group && group.deleted_at === null
      ? [{
          trabajoId: group.id,
          nombreTrabajo: group.name,
          periodo: formatearPeriodo(group.created_at),
          codigoInvitacion: group.invite_code,
          rol: aRol(member.role),
          archivado: group.archived_at !== null,
        }]
      : []
  })
}

export async function setGroupArchived(client: Client, groupId: string, archived: boolean) {
  const { error } = await client.rpc('set_group_archived', {
    p_group_id: groupId,
    p_archived: archived,
  })
  if (error) throw error
}

export async function createGroup(
  client: Client,
  name: string,
  rol: RolIntegrante,
) {
  const { data, error } = await client.rpc('create_group', {
    p_name: name,
    p_role: aRolEnBase(rol),
  })

  if (error) throw error
  if (!data) throw new Error('No se pudo crear el trabajo.')
  return data
}

export async function joinGroup(
  client: Client,
  inviteCode: string,
  rol: RolIntegrante,
) {
  const { data, error } = await client.rpc('join_group', {
    p_invite_code: inviteCode,
    p_role: aRolEnBase(rol),
  })

  if (error) throw error
  if (!data) throw new Error('No se pudo ingresar al trabajo.')
  return data
}

export async function updateGroup(
  client: Client,
  groupId: string,
  name: string,
) {
  const { data, error } = await client
    .from('groups')
    .update({ name })
    .eq('id', groupId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el trabajo o no tenés permiso para editarlo.')
}

export async function softDeleteGroup(client: Client, groupId: string) {
  const { data, error } = await client
    .from('groups')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', groupId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el trabajo o ya fue eliminado.')
}
