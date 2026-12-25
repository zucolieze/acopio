-- Descargas ajenas: kilos que cosechó gente que todavía no usa la app.
-- Se cargan desde el observador sobre un lote; el destino es opcional y, si se
-- elige, se decide si los kilos suman también al total del destino o solo al
-- lote. Es una tabla aparte para no tocar las reglas de las descargas comunes.

create table public.external_loads (
  id uuid primary key default gen_random_uuid(),
  -- Se completa solo a partir del lote (ver el disparador de abajo).
  group_id uuid not null references public.groups (id) on delete restrict,
  lot_id uuid not null references public.lots (id) on delete restrict,
  destination_id uuid references public.destinations (id) on delete restrict,
  counts_in_destination boolean not null default false,
  owner_name text check (owner_name is null or char_length(owner_name) between 1 and 120),
  kg numeric(12, 2) not null check (kg > 0),
  date timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint external_loads_destination_to_count
    check (destination_id is not null or counts_in_destination = false)
);

create index external_loads_group_id_idx on public.external_loads (group_id);
create index external_loads_lot_id_idx on public.external_loads (lot_id);
create index external_loads_destination_id_idx on public.external_loads (destination_id);

-- Un destino no puede mezclar cereales: ahora también cuentan las descargas
-- ajenas que suman a ese destino.
create or replace function public.destination_cereal_conflict(
  p_destination_id uuid,
  p_extra_lot_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select count(distinct coalesce(lot.cereal, '')) > 1
  from public.lots as lot
  where lot.id in (
    select d.lot_id from public.destinations as d where d.id = p_destination_id
    union
    select l.lot_id from public.loads as l
    where l.destination_id = p_destination_id and l.deleted_at is null
    union
    select e.lot_id from public.external_loads as e
    where e.destination_id = p_destination_id
      and e.counts_in_destination
      and e.deleted_at is null
    union
    select p_extra_lot_id where p_extra_lot_id is not null
  );
$$;

create function public.validate_external_load()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.group_id := public.lot_group_id(new.lot_id);
  if new.group_id is null then
    raise exception 'No se encontró el lote elegido.';
  end if;

  new.owner_name := nullif(btrim(coalesce(new.owner_name, '')), '');

  if new.destination_id is null then
    new.counts_in_destination := false;
  elsif not exists (
    select 1 from public.destinations as d
    where d.id = new.destination_id and d.group_id = new.group_id
  ) then
    raise exception 'El destino elegido no pertenece a este trabajo.';
  end if;

  if tg_op = 'UPDATE' then
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;

  if new.deleted_at is null
    and new.counts_in_destination
    and exists (
      select 1
      from public.destinations as d
      join public.lots as destination_lot on destination_lot.id = d.lot_id
      join public.lots as load_lot on load_lot.id = new.lot_id
      where d.id = new.destination_id
        and coalesce(destination_lot.cereal, '') <> coalesce(load_lot.cereal, '')
    )
  then
    raise exception 'No se pueden mezclar cereales: este destino tiene otro cereal que el lote.';
  end if;

  return new;
end;
$$;

create trigger validate_external_load_before_write
  before insert or update on public.external_loads
  for each row execute function public.validate_external_load();

alter table public.external_loads enable row level security;

create policy "Members can view external loads in their groups"
  on public.external_loads for select to authenticated
  using (public.is_group_member(group_id));

create policy "Work members can add external loads"
  on public.external_loads for insert to authenticated
  with check (
    public.has_role_for_group(public.lot_group_id(lot_id), 'cliente')
    or public.has_role_for_group(public.lot_group_id(lot_id), 'proveedor')
  );

create policy "Work members can update external loads"
  on public.external_loads for update to authenticated
  using (
    public.has_role_for_group(group_id, 'cliente')
    or public.has_role_for_group(group_id, 'proveedor')
  )
  with check (
    public.has_role_for_group(public.lot_group_id(lot_id), 'cliente')
    or public.has_role_for_group(public.lot_group_id(lot_id), 'proveedor')
  );

revoke all on public.external_loads from public, anon, authenticated;
grant select, insert on public.external_loads to authenticated;
grant update (lot_id, destination_id, counts_in_destination, owner_name, kg, date, deleted_at)
  on public.external_loads to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'external_loads'
  ) then
    alter publication supabase_realtime add table public.external_loads;
  end if;
end;
$$;
