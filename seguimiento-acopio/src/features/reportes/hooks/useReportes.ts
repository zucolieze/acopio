import { skipToken, useQuery } from '@tanstack/react-query'
import type { ClienteSupabase } from '@/shared/lib/supabase'
import { mensajeDeError } from '@/shared/utils/errores'
import { obtenerDestinos, obtenerPesadas } from '../model/repositorioReportes'
import type { DestinoReporte, PesadaReporte } from '../tipos'
import { clavesReportes } from './clavesReportes'

const SIN_PESADAS: PesadaReporte[] = []
const SIN_DESTINOS: DestinoReporte[] = []

/**
 * Lee las vistas de reportes. No escucha Realtime: se vuelve a pedir al abrir
 * la pantalla, al volver a la pestaña del navegador o con "Actualizar".
 */
export function useReportes(conexion: ClienteSupabase | null, usuarioId: string | undefined) {
  const listo = conexion && usuarioId
  const consultaPesadas = useQuery({
    queryKey: clavesReportes.pesadas(usuarioId),
    queryFn: listo ? () => obtenerPesadas(conexion) : skipToken,
  })
  const consultaDestinos = useQuery({
    queryKey: clavesReportes.destinos(usuarioId),
    queryFn: listo ? () => obtenerDestinos(conexion) : skipToken,
  })

  const errorConsulta = consultaPesadas.error ?? consultaDestinos.error

  return {
    pesadas: consultaPesadas.data ?? SIN_PESADAS,
    destinos: consultaDestinos.data ?? SIN_DESTINOS,
    cargando: consultaPesadas.isLoading || consultaDestinos.isLoading,
    actualizando: consultaPesadas.isFetching || consultaDestinos.isFetching,
    error: errorConsulta ? mensajeDeError(errorConsulta) : '',
    actualizar: () => {
      void consultaPesadas.refetch()
      void consultaDestinos.refetch()
    },
  }
}
