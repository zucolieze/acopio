import { useCallback, useEffect, useState } from 'react'
import type { ClienteSupabase } from '@/shared/lib/supabase'
import type { RolIntegrante } from '@/shared/types/dominio'
import { mensajeDeError } from '@/shared/utils/errores'
import {
  crearTrabajo as crearTrabajoEnRepositorio,
  obtenerMiembros,
  unirseATrabajo as unirseATrabajoEnRepositorio,
  archivarTrabajo,
  eliminarTrabajo as eliminarTrabajoEnRepositorio,
  actualizarTrabajo as actualizarTrabajoEnRepositorio,
} from '../model/repositorioTrabajos'
import type { Miembro } from '../tipos'

type Cliente = ClienteSupabase

export function useTrabajos(cliente: Cliente | null, usuarioId: string | undefined) {
  const [miembros, establecerMiembros] = useState<Miembro[]>([])
  const [cargando, establecerCargando] = useState(false)
  const [ocupado, establecerOcupado] = useState(false)
  const [error, setError] = useState('')
  const [aviso, establecerAviso] = useState('')

  const recargar = useCallback(async () => {
    if (!cliente || !usuarioId) {
      establecerMiembros([])
      return []
    }
    establecerCargando(true)
    try {
      const miembrosSiguientes = await obtenerMiembros(cliente, usuarioId)
      establecerMiembros(miembrosSiguientes)
      setError('')
      return miembrosSiguientes
    } catch (errorCargar) {
      setError(mensajeDeError(errorCargar))
      throw errorCargar
    } finally {
      establecerCargando(false)
    }
  }, [cliente, usuarioId])

  useEffect(() => {
    setError('')
    establecerAviso('')
    void recargar().catch(() => undefined)
    if (!cliente || !usuarioId) return

    const canal = cliente
      .channel(`group-memberships-${usuarioId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'groups' },
        () => void recargar().catch(() => undefined),
      )
      .subscribe()

    return () => {
      void cliente.removeChannel(canal)
    }
  }, [cliente, recargar, usuarioId])

  const crear = useCallback(
    async (nombre: string, rol: RolIntegrante) => {
      if (!cliente) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      setError('')
      establecerAviso('')
      try {
        const trabajoId = await crearTrabajoEnRepositorio(cliente, nombre, rol)
        await recargar()
        establecerAviso('Trabajo creado. Ya podés compartir el código de invitación.')
        return trabajoId
      } catch (errorCrear) {
        setError(mensajeDeError(errorCrear))
        return null
      } finally {
        establecerOcupado(false)
      }
    },
    [cliente, recargar],
  )

  const unirse = useCallback(
    async (codigoInvitacion: string, rol: RolIntegrante) => {
      if (!cliente) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      setError('')
      establecerAviso('')
      try {
        const trabajoId = await unirseATrabajoEnRepositorio(cliente, codigoInvitacion, rol)
        await recargar()
        establecerAviso('Te sumaste al trabajo.')
        return trabajoId
      } catch (errorUnirse) {
        setError(mensajeDeError(errorUnirse))
        return null
      } finally {
        establecerOcupado(false)
      }
    },
    [cliente, recargar],
  )

  const renombrar = useCallback(
    async (trabajoId: string, nombre: string) => {
      if (!cliente) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      setError('')
      establecerAviso('')
      try {
        await actualizarTrabajoEnRepositorio(cliente, trabajoId, nombre.trim())
        await recargar()
        establecerAviso('Trabajo actualizado. El cambio quedó registrado.')
        return true
      } catch (errorActualizar) {
        setError(mensajeDeError(errorActualizar))
        return false
      } finally {
        establecerOcupado(false)
      }
    },
    [cliente, recargar],
  )

  const eliminar = useCallback(
    async (trabajoId: string) => {
      if (!cliente) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      setError('')
      establecerAviso('')
      try {
        await eliminarTrabajoEnRepositorio(cliente, trabajoId)
        await recargar()
        establecerAviso('Trabajo eliminado del menú. El historial queda conservado.')
        return true
      } catch (errorEliminar) {
        setError(mensajeDeError(errorEliminar))
        return false
      } finally {
        establecerOcupado(false)
      }
    },
    [cliente, recargar],
  )

  const archivar = useCallback(
    async (trabajoId: string, archivado: boolean) => {
      if (!cliente) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      setError('')
      establecerAviso('')
      try {
        await archivarTrabajo(cliente, trabajoId, archivado)
        await recargar()
        establecerAviso(archivado ? 'Trabajo archivado.' : 'Trabajo recuperado del archivo.')
        return true
      } catch (errorArchivar) {
        setError(mensajeDeError(errorArchivar))
        return false
      } finally {
        establecerOcupado(false)
      }
    },
    [cliente, recargar],
  )

  return {
    miembros,
    cargando,
    ocupado,
    error,
    setError,
    aviso,
    establecerAviso,
    recargar,
    crear,
    unirse,
    renombrar,
    eliminar,
    archivar,
  }
}
