import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

/** Conexión tipada con Supabase; las features lo reciben y se lo pasan a `model/`. */
export type ClienteSupabase = SupabaseClient<Database>

let clienteSupabase: ReturnType<typeof createClient<Database>> | undefined

export function obtenerClienteSupabase() {
  if (clienteSupabase) {
    return clienteSupabase
  }

  const urlSupabase = import.meta.env.VITE_SUPABASE_URL
  const claveAnonimaSupabase = import.meta.env.VITE_SUPABASE_ANON_KEY

  if (!urlSupabase || !claveAnonimaSupabase) {
    throw new Error(
      'Faltan VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY. Configuralas en seguimiento-acopio/.env.local.',
    )
  }

  clienteSupabase = createClient<Database>(urlSupabase, claveAnonimaSupabase)
  return clienteSupabase
}
