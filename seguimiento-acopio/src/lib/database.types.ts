export type MemberRole = 'proveedor' | 'cliente' | 'admin'
export type DestinationType = 'camion' | 'silo' | 'silobolsa'
export type DestinationStatus = 'activo' | 'cerrado'

type TableDefinition<
  Row,
  Required extends keyof Row = never,
  InsertOverrides extends Partial<Row> = {},
> = {
  Row: Row
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>> & InsertOverrides
  Update: Partial<Row>
  Relationships: []
}

type Profile = {
  id: string
  full_name: string | null
  updated_at: string
}

type Group = {
  id: string
  name: string
  invite_code: string
  created_by: string | null
  created_at: string
  deleted_at: string | null
  archived_at: string | null
}

type Season = {
  id: string
  group_id: string
  name: string
  year: number
  created_at: string
}

type Field = {
  id: string
  group_id: string
  season_id: string
  name: string
  created_at: string
}

type Lot = {
  id: string
  field_id: string
  name: string
  cereal: string | null
  hectares: number | null
  created_at: string
  deleted_at: string | null
}

type Member = {
  id: string
  group_id: string
  user_id: string
  role: MemberRole
  created_at: string
}

export type HumiditySession = {
  opening: number | null
  opening_at: string | null
  closing: number | null
  closing_at: string | null
  closed_at: string | null
}

type Destination = {
  id: string
  group_id: string
  pinned: boolean
  closed_from_group_id: string | null
  humidity_history: HumiditySession[]
  destination_type: DestinationType
  name: string
  status: DestinationStatus
  created_by: string | null
  created_at: string
  closed_at: string | null
  lot_id: string
  capacity_kg: number | null
  opening_humidity: number | null
  opening_humidity_at: string | null
  closing_humidity: number | null
  closing_humidity_at: string | null
  deleted_at: string | null
}

type Load = {
  id: string
  destination_id: string
  lot_id: string
  date: string
  kg: number
  created_by: string | null
  created_at: string
  deleted_at: string | null
}

type ExternalLoad = {
  id: string
  group_id: string
  lot_id: string
  destination_id: string | null
  counts_in_destination: boolean
  owner_name: string | null
  kg: number
  date: string
  created_by: string | null
  created_at: string
  deleted_at: string | null
}

type ChangeAudit = {
  id: string
  group_id: string
  destination_id: string | null
  entity_type: 'trabajo' | 'campo' | 'lote' | 'destino' | 'carga'
  entity_id: string
  action: 'editar' | 'eliminar'
  actor_id: string | null
  occurred_at: string
  changes: Record<string, { antes: unknown; despues: unknown }>
  kg_delta: number | null
}

export type Database = {
  public: {
    Tables: {
      profiles: TableDefinition<Profile, 'id'>
      groups: TableDefinition<Group, 'name'>
      members: TableDefinition<Member, 'group_id' | 'user_id' | 'role'>
      seasons: TableDefinition<Season, 'group_id' | 'name' | 'year'>
      fields: TableDefinition<Field, 'group_id' | 'season_id' | 'name'>
      lots: TableDefinition<
        Lot,
        'field_id' | 'name',
        { cereal: string | null }
      >
      destinations: TableDefinition<
        Destination,
        'group_id' | 'destination_type' | 'name' | 'lot_id',
        { created_by: string }
      >
      loads: TableDefinition<
        Load,
        'destination_id' | 'kg',
        { created_by: string }
      >
      external_loads: TableDefinition<ExternalLoad, 'lot_id' | 'kg'>
      change_audit: TableDefinition<ChangeAudit, 'group_id' | 'entity_type' | 'entity_id' | 'action' | 'changes'>
    }
    Views: Record<string, never>
    Functions: {
      create_group: {
        Args: { p_name: string; p_role?: MemberRole }
        Returns: string
      }
      join_group: {
        Args: { p_invite_code: string; p_role: MemberRole }
        Returns: string
      }
      restore_destination: {
        Args: { p_destination_id: string }
        Returns: undefined
      }
      set_group_archived: {
        Args: { p_group_id: string; p_archived: boolean }
        Returns: undefined
      }
      reopen_destination: {
        Args: { p_destination_id: string; p_opening_humidity?: number | null }
        Returns: undefined
      }
      set_load_attribution: {
        Args: { p_load_id: string; p_created_by: string | null }
        Returns: undefined
      }
    }
    Enums: {
      member_role: MemberRole
      destination_type: DestinationType
      destination_status: DestinationStatus
    }
    CompositeTypes: Record<string, never>
  }
}
