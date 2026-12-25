import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/shared/lib/database.types'
import type { DestinoReporte, PesadaReporte } from '../tipos'
import { aDestinoReporte, aPesadaReporte } from './mapeadores'

type Conexion = SupabaseClient<Database>

// La API de Supabase devuelve como mucho 1000 filas por pedido: se piden de a
// páginas hasta que llega una incompleta.
const FILAS_POR_PAGINA = 1000

async function leerTodas<Fila>(
  pedirPagina: (desde: number, hasta: number) => PromiseLike<{ data: Fila[] | null; error: unknown }>,
) {
  const filas: Fila[] = []
  for (let desde = 0; ; desde += FILAS_POR_PAGINA) {
    const { data: pagina, error } = await pedirPagina(desde, desde + FILAS_POR_PAGINA - 1)
    if (error) throw error
    filas.push(...(pagina ?? []))
    if (!pagina || pagina.length < FILAS_POR_PAGINA) return filas
  }
}

/** Todas las pesadas que la cuenta puede ver (las políticas RLS hacen el filtro). */
export async function obtenerPesadas(conexion: Conexion): Promise<PesadaReporte[]> {
  const filas = await leerTodas((desde, hasta) =>
    conexion
      .from('vista_pesadas')
      .select('*')
      .order('fecha', { ascending: false })
      .order('id')
      .range(desde, hasta),
  )
  return filas.map(aPesadaReporte)
}

/** Todos los destinos que la cuenta puede ver, con sus totales. */
export async function obtenerDestinos(conexion: Conexion): Promise<DestinoReporte[]> {
  const filas = await leerTodas((desde, hasta) =>
    conexion
      .from('vista_destinos')
      .select('*')
      .order('abierto_en', { ascending: false })
      .order('id')
      .range(desde, hasta),
  )
  return filas.map(aDestinoReporte)
}
