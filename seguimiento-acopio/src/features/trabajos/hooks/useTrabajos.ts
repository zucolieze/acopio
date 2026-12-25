import { useCallback, useEffect, useState } from 'react'
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ClienteSupabase } from '@/shared/lib/supabase'
import type { RolIntegrante } from '@/shared/types/dominio'
import { useAccionServidor } from '@/shared/hooks/useAccionServidor'
import { useErrorVisible } from '@/shared/hooks/useErrorVisible'
import { mensajeDeError } from '@/shared/utils/errores'
import {
  crearTrabajo as crearTrabajoEnRepositorio,
  obtenerMiembros,
  unirseATrabajo as unirseATrabajoEnRepositorio,
  archivarTrabajo,
  eliminarTrabajo as eliminarTrabajoEnRepositorio,
  actualizarTrabajo as actualizarTrabajoEnRepositorio,
} from '../model/repositorioTrabajos'
import { escucharCambiosDeTrabajos } from '../model/tiempoReal'
import type { Miembro } from '../tipos'
import { clavesTrabajos } from './clavesTrabajos'

type Conexion = ClienteSupabase

const SIN_MIEMBROS: Miembro[] = []

export function useTrabajos(conexion: Conexion | null, usuarioId: string | undefined) {
  const clienteConsultas = useQueryClient()
  const claveMiembros = clavesTrabajos.miembros(usuarioId)

  const consulta = useQuery({
    queryKey: claveMiembros,
    queryFn: conexion && usuarioId ? () => obtenerMiembros(conexion, usuarioId) : skipToken,
  })
  const miembros = consulta.data ?? SIN_MIEMBROS

  const { error, establecerError } = useErrorVisible(consulta.error, consulta.errorUpdatedAt)
  const [aviso, establecerAviso] = useState('')
  const { ejecutarAccion, ocupado } = useAccionServidor(clavesTrabajos.todo)

  // Al cambiar de persona se descartan los mensajes de la anterior.
  const [usuarioAnterior, establecerUsuarioAnterior] = useState(usuarioId)
  if (usuarioAnterior !== usuarioId) {
    establecerUsuarioAnterior(usuarioId)
    establecerError('')
    establecerAviso('')
  }

  // Realtime: cuando cambia un trabajo se vuelve a pedir la lista.
  useEffect(() => {
    if (!conexion || !usuarioId) return
    return escucharCambiosDeTrabajos(conexion, usuarioId, () => {
      void clienteConsultas.invalidateQueries({ queryKey: clavesTrabajos.miembros(usuarioId) })
    })
  }, [clienteConsultas, conexion, usuarioId])

  /**
   * Corre una acción sobre los trabajos: limpia los mensajes, guarda, espera la
   * lista nueva y muestra `aviso`. Devuelve null si falló.
   */
  const accionar = useCallback(
    async <T>(accion: (conexionActiva: Conexion) => Promise<T>, avisoAlTerminar: string) => {
      if (!conexion) throw new Error('No se pudo conectar con la base de datos.')
      establecerError('')
      establecerAviso('')
      try {
        const resultado = await ejecutarAccion('trabajos', () => accion(conexion))
        establecerAviso(avisoAlTerminar)
        return { resultado }
      } catch (errorAccion) {
        establecerError(mensajeDeError(errorAccion))
        return null
      }
    },
    [conexion, ejecutarAccion, establecerError],
  )

  const crear = useCallback(
    async (nombre: string, rol: RolIntegrante) =>
      (
        await accionar(
          (conexionActiva) => crearTrabajoEnRepositorio(conexionActiva, nombre, rol),
          'Trabajo creado. Ya podés compartir el código de invitación.',
        )
      )?.resultado ?? null,
    [accionar],
  )

  const unirse = useCallback(
    async (codigoInvitacion: string, rol: RolIntegrante) =>
      (
        await accionar(
          (conexionActiva) => unirseATrabajoEnRepositorio(conexionActiva, codigoInvitacion, rol),
          'Te sumaste al trabajo.',
        )
      )?.resultado ?? null,
    [accionar],
  )

  const renombrar = useCallback(
    async (trabajoId: string, nombre: string) =>
      (await accionar(
        (conexionActiva) => actualizarTrabajoEnRepositorio(conexionActiva, trabajoId, nombre.trim()),
        'Trabajo actualizado. El cambio quedó registrado.',
      )) !== null,
    [accionar],
  )

  const eliminar = useCallback(
    async (trabajoId: string) =>
      (await accionar(
        (conexionActiva) => eliminarTrabajoEnRepositorio(conexionActiva, trabajoId),
        'Trabajo eliminado del menú. El historial queda conservado.',
      )) !== null,
    [accionar],
  )

  const archivar = useCallback(
    async (trabajoId: string, archivado: boolean) =>
      (await accionar(
        (conexionActiva) => archivarTrabajo(conexionActiva, trabajoId, archivado),
        archivado ? 'Trabajo archivado.' : 'Trabajo recuperado del archivo.',
      )) !== null,
    [accionar],
  )

  return {
    miembros,
    cargando: consulta.isLoading,
    // Las rutas esperan la primera respuesta (datos o error) antes de decidir
    // que alguien no participa de un trabajo.
    listo: Boolean(usuarioId) && !consulta.isPending,
    ocupado: ocupado !== '',
    error,
    establecerError,
    aviso,
    establecerAviso,
    crear,
    unirse,
    renombrar,
    eliminar,
    archivar,
  }
}
