import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database, DestinationType } from '../../../lib/database.types'
import type {
  ChangeAudit,
  Destination,
  DestinationChanges,
  ExternalLoad,
  Field,
  GroupActivity,
  Load,
  Lot,
  WorkMember,
} from '../types'

type Client = SupabaseClient<Database>

export async function fetchGroupActivity(
  client: Client,
  groupId: string,
  pinnedFromGroupIds: string[] = [],
): Promise<GroupActivity> {
  const otherGroups = pinnedFromGroupIds.filter((id) => id !== groupId)
  const [
    destinationsResult,
    pinnedResult,
    fieldsResult,
    membersResult,
    auditResult,
    seasonsResult,
  ] = await Promise.all([
    client
      .from('destinations')
      .select('*')
      .eq('group_id', groupId)
      .order('created_at', { ascending: false }),
    // Destinos fijados en otros trabajos donde la persona es carrero.
    otherGroups.length > 0
      ? client
          .from('destinations')
          .select('*')
          .eq('pinned', true)
          .eq('status', 'activo')
          .is('deleted_at', null)
          .in('group_id', otherGroups)
      : Promise.resolve({ data: [] as Destination[], error: null }),
    client.from('fields').select('*').eq('group_id', groupId).order('created_at'),
    client.from('members').select('user_id, role').eq('group_id', groupId),
    client
      .from('change_audit')
      .select('*')
      .eq('group_id', groupId)
      .order('occurred_at', { ascending: false })
      .limit(100),
    client.from('seasons').select('id').eq('group_id', groupId).order('created_at'),
  ])

  if (destinationsResult.error) throw destinationsResult.error
  if (pinnedResult.error) throw pinnedResult.error
  if (fieldsResult.error) throw fieldsResult.error
  if (membersResult.error) throw membersResult.error
  if (auditResult.error) throw auditResult.error
  if (seasonsResult.error) throw seasonsResult.error

  const fields: Field[] = fieldsResult.data
  const fieldIds = fields.map((field) => field.id)
  let lots: Lot[] = []
  if (fieldIds.length > 0) {
    const { data, error } = await client
      .from('lots')
      .select('*')
      .in('field_id', fieldIds)
      .order('created_at', { ascending: true })
    if (error) throw error
    lots = data
  }

  const destinations: Destination[] = [...destinationsResult.data, ...pinnedResult.data]

  // Destinos de otros trabajos que recibieron descargas de lotes de este trabajo.
  if (lots.length > 0) {
    const knownIds = new Set(destinations.map((destination) => destination.id))
    const { data, error } = await client
      .from('loads')
      .select('destination_id')
      .in('lot_id', lots.map((lot) => lot.id))
      .is('deleted_at', null)
    if (error) throw error
    const missingIds = [...new Set(data.map((row) => row.destination_id))].filter(
      (id) => !knownIds.has(id),
    )
    if (missingIds.length > 0) {
      const { data: external, error: externalError } = await client
        .from('destinations')
        .select('*')
        .in('id', missingIds)
      if (externalError) throw externalError
      destinations.push(...external)
    }
  }

  let loads: Load[] = []
  if (destinations.length > 0) {
    const { data, error } = await client
      .from('loads')
      .select('*')
      .in('destination_id', destinations.map((destination) => destination.id))
      .order('date', { ascending: false })
    if (error) throw error
    loads = data.filter((load) => load.deleted_at === null)
  }

  // Lotes y campos de otros trabajos que aparecen en estas descargas, para poder
  // mostrar de qué campo y lote viene cada una.
  const ownLotIds = new Set(lots.map((lot) => lot.id))
  const foreignLotIds = [
    ...new Set(
      [...loads.map((load) => load.lot_id), ...destinations.map((destination) => destination.lot_id)],
    ),
  ].filter((id) => !ownLotIds.has(id))
  let foreignLots: Lot[] = []
  let foreignFields: Field[] = []
  if (foreignLotIds.length > 0) {
    const { data, error } = await client.from('lots').select('*').in('id', foreignLotIds)
    if (error) throw error
    foreignLots = data
    const foreignFieldIds = [...new Set(data.map((lot) => lot.field_id))]
    if (foreignFieldIds.length > 0) {
      const { data: fieldRows, error: fieldsError } = await client
        .from('fields')
        .select('*')
        .in('id', foreignFieldIds)
      if (fieldsError) throw fieldsError
      foreignFields = fieldRows
    }
  }

  // Si la base todavía no tiene la tabla de descargas ajenas (migración
  // pendiente), la app sigue funcionando sin ellas.
  let externalLoads: ExternalLoad[] = []
  const externalResult = await client
    .from('external_loads')
    .select('*')
    .eq('group_id', groupId)
    .is('deleted_at', null)
    .order('date', { ascending: false })
  if (externalResult.error) {
    if (!['PGRST205', '42P01'].includes(externalResult.error.code)) throw externalResult.error
  } else {
    externalLoads = externalResult.data
  }

  const audits = auditResult.data
  const userIds = [
    ...new Set(
      [
        ...loads.map((load) => load.created_by),
        ...destinations.map((destination) => destination.created_by),
        ...audits.map((entry) => entry.actor_id),
        ...membersResult.data.map((member) => member.user_id),
      ].filter((userId): userId is string => userId !== null),
    ),
  ]

  let profileNames: Record<string, string> = {}
  if (userIds.length > 0) {
    const { data: profiles, error } = await client
      .from('profiles')
      .select('id, full_name')
      .in('id', userIds)
    if (error) throw error
    profileNames = Object.fromEntries(
      profiles.map((profile) => [
        profile.id,
        profile.full_name?.trim() || 'Integrante del grupo',
      ]),
    )
  }

  const workMembers: WorkMember[] = membersResult.data.map((member) => ({
    userId: member.user_id,
    role: member.role,
    fullName: profileNames[member.user_id] ?? 'Integrante del grupo',
  }))

  return {
    destinations,
    loads,
    fields,
    lots,
    foreignLots,
    foreignFields,
    seasonId: seasonsResult.data[0]?.id ?? null,
    audits,
    workMembers,
    profileNames,
    externalLoads,
  }
}

type ExternalLoadValues = {
  lotId: string
  destinationId: string | null
  countsInDestination: boolean
  ownerName: string | null
  kg: number
  date: string
}

export async function addExternalLoad(client: Client, values: ExternalLoadValues) {
  const { error } = await client.from('external_loads').insert({
    lot_id: values.lotId,
    destination_id: values.destinationId,
    counts_in_destination: values.countsInDestination,
    owner_name: values.ownerName,
    kg: values.kg,
    date: values.date,
  })
  if (error) throw error
}

export async function updateExternalLoad(
  client: Client,
  externalLoadId: string,
  values: ExternalLoadValues,
) {
  const { data, error } = await client
    .from('external_loads')
    .update({
      lot_id: values.lotId,
      destination_id: values.destinationId,
      counts_in_destination: values.countsInDestination,
      owner_name: values.ownerName,
      kg: values.kg,
      date: values.date,
    })
    .eq('id', externalLoadId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró la descarga ajena o no tenés permiso para editarla.')
}

export async function softDeleteExternalLoad(client: Client, externalLoadId: string) {
  const { data, error } = await client
    .from('external_loads')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', externalLoadId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró la descarga ajena o ya fue eliminada.')
}

export async function createField(
  client: Client,
  groupId: string,
  seasonId: string,
  name: string,
) {
  const { data, error } = await client
    .from('fields')
    .insert({ group_id: groupId, season_id: seasonId, name })
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function updateField(client: Client, fieldId: string, name: string) {
  const { data, error } = await client
    .from('fields')
    .update({ name })
    .eq('id', fieldId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el campo o no tenés permiso para editarlo.')
}

export async function createLot(
  client: Client,
  fieldId: string,
  name: string,
  cereal: string,
) {
  const { data, error } = await client
    .from('lots')
    .insert({ field_id: fieldId, name, cereal })
    .select('id')
    .single()
  if (error) throw error
  return data.id
}

export async function updateLot(client: Client, lotId: string, name: string) {
  const { data, error } = await client
    .from('lots')
    .update({ name })
    .eq('id', lotId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el lote o no tenés permiso para editarlo.')
}

export async function updateLotDetails(
  client: Client,
  lotId: string,
  changes: { cereal?: string; hectares?: number | null },
) {
  const { data, error } = await client
    .from('lots')
    .update(changes)
    .eq('id', lotId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el lote o no tenés permiso para editarlo.')
}

export async function softDeleteLot(client: Client, lotId: string) {
  const { data, error } = await client
    .from('lots')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', lotId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el lote o ya fue eliminado.')
}

export async function createDestination(
  client: Client,
  groupId: string,
  userId: string,
  lotId: string,
  destinationType: DestinationType,
  name: string,
  capacityKg: number | null,
  openingHumidity: number | null,
) {
  const { error } = await client.from('destinations').insert({
    group_id: groupId,
    created_by: userId,
    lot_id: lotId,
    destination_type: destinationType,
    name,
    capacity_kg: capacityKg,
    opening_humidity: openingHumidity,
    opening_humidity_at: openingHumidity === null ? null : new Date().toISOString(),
  })
  if (error) throw error
}

export async function addLoad(
  client: Client,
  destinationId: string,
  userId: string,
  kg: number,
  lotId: string,
) {
  const { error } = await client.from('loads').insert({
    destination_id: destinationId,
    lot_id: lotId,
    created_by: userId,
    kg,
  })
  if (error) throw error
}

export async function closeDestination(
  client: Client,
  destinationId: string,
  closingHumidity: number | null,
  closedFromGroupId: string,
) {
  const closingHumidityAt = closingHumidity === null ? null : new Date().toISOString()
  const { data, error } = await client
    .from('destinations')
    .update({
      status: 'cerrado',
      closed_at: new Date().toISOString(),
      closing_humidity: closingHumidity,
      closing_humidity_at: closingHumidityAt,
      closed_from_group_id: closedFromGroupId,
    })
    .eq('id', destinationId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el destino o ya fue cerrado.')
}

export async function updateDestination(
  client: Client,
  destinationId: string,
  changes: DestinationChanges,
) {
  const { data, error } = await client
    .from('destinations')
    .update(changes)
    .eq('id', destinationId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el destino o no tenés permiso para editarlo.')
}

export async function softDeleteDestination(client: Client, destinationId: string) {
  const { data, error } = await client
    .from('destinations')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', destinationId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el destino o ya fue eliminado.')
}

export async function updateLoad(
  client: Client,
  loadId: string,
  kg: number,
  date: string,
) {
  const { data, error } = await client
    .from('loads')
    .update({ kg, date })
    .eq('id', loadId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró la pesada o no tenés permiso para editarla.')
}

export async function updateLoadAttribution(
  client: Client,
  loadId: string,
  userId: string | null,
) {
  const { error } = await client.rpc('set_load_attribution', {
    p_load_id: loadId,
    p_created_by: userId,
  })
  if (error) throw error
}

export async function setDestinationPinned(
  client: Client,
  destinationId: string,
  pinned: boolean,
) {
  const { data, error } = await client
    .from('destinations')
    .update({ pinned })
    .eq('id', destinationId)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró el destino o no tenés permiso para cambiarlo.')
}

export async function reopenDestination(
  client: Client,
  destinationId: string,
  openingHumidity: number | null,
) {
  const { error } = await client.rpc('reopen_destination', {
    p_destination_id: destinationId,
    p_opening_humidity: openingHumidity,
  })
  if (error) throw error
}

export async function restoreDestination(client: Client, destinationId: string) {
  const { error } = await client.rpc('restore_destination', {
    p_destination_id: destinationId,
  })
  if (error) throw error
}

export async function softDeleteLoad(client: Client, loadId: string) {
  const { data, error } = await client
    .from('loads')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', loadId)
    .is('deleted_at', null)
    .select('id')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('No se encontró la pesada o ya fue eliminada.')
}

export type { ChangeAudit, Destination, Load, Lot }
