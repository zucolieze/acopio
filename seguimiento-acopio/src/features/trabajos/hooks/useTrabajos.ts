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

type Conexion = ClienteSupabase

export function useTrabajos(conexion: Conexion | null, usuarioId: string | undefined) {
  const [miembros, establecerMiembros] = useState<Miembro[]>([])
  const [cargando, establecerCargando] = useState(false)
  // Para qué usuario ya terminó la primera carga: las rutas esperan esto antes
  // de decidir que alguien no participa de un trabajo.
  const [cargadoPara, establecerCargadoPara] = useState<string | null>(null)
  const [ocupado, establecerOcupado] = useState(false)
  const [error, establecerError] = useState('')
  const [aviso, establecerAviso] = useState('')

  const recargar = useCallback(async () => {
    if (!conexion || !usuarioId) {
      establecerMiembros([])
      return []
    }
    establecerCargando(true)
    try {
      const miembrosSiguientes = await obtenerMiembros(conexion, usuarioId)
      establecerMiembros(miembrosSiguientes)
      establecerError('')
      return miembrosSiguientes
    } catch (errorCargar) {
      establecerError(mensajeDeError(errorCargar))
      throw errorCargar
    } finally {
      establecerCargando(false)
      establecerCargadoPara(usuarioId)
    }
  }, [conexion, usuarioId])

  useEffect(() => {
    establecerError('')
    establecerAviso('')
    void recargar().catch(() => undefined)
    if (!conexion || !usuarioId) return

    const canal = conexion
      .channel(`group-memberships-${usuarioId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trabajos' },
        () => void recargar().catch(() => undefined),
      )
      .subscribe()

    return () => {
      void conexion.removeChannel(canal)
    }
  }, [conexion, recargar, usuarioId])

  const crear = useCallback(
    async (nombre: string, rol: RolIntegrante) => {
      if (!conexion) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      establecerError('')
      establecerAviso('')
      try {
        const trabajoId = await crearTrabajoEnRepositorio(conexion, nombre, rol)
        await recargar()
        establecerAviso('Trabajo creado. Ya podés compartir el código de invitación.')
        return trabajoId
      } catch (errorCrear) {
        establecerError(mensajeDeError(errorCrear))
        return null
      } finally {
        establecerOcupado(false)
      }
    },
    [conexion, recargar],
  )

  const unirse = useCallback(
    async (codigoInvitacion: string, rol: RolIntegrante) => {
      if (!conexion) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      establecerError('')
      establecerAviso('')
      try {
        const trabajoId = await unirseATrabajoEnRepositorio(conexion, codigoInvitacion, rol)
        await recargar()
        establecerAviso('Te sumaste al trabajo.')
        return trabajoId
      } catch (errorUnirse) {
        establecerError(mensajeDeError(errorUnirse))
        return null
      } finally {
        establecerOcupado(false)
      }
    },
    [conexion, recargar],
  )

  const renombrar = useCallback(
    async (trabajoId: string, nombre: string) => {
      if (!conexion) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      establecerError('')
      establecerAviso('')
      try {
        await actualizarTrabajoEnRepositorio(conexion, trabajoId, nombre.trim())
        await recargar()
        establecerAviso('Trabajo actualizado. El cambio quedó registrado.')
        return true
      } catch (errorActualizar) {
        establecerError(mensajeDeError(errorActualizar))
        return false
      } finally {
        establecerOcupado(false)
      }
    },
    [conexion, recargar],
  )

  const eliminar = useCallback(
    async (trabajoId: string) => {
      if (!conexion) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      establecerError('')
      establecerAviso('')
      try {
        await eliminarTrabajoEnRepositorio(conexion, trabajoId)
        await recargar()
        establecerAviso('Trabajo eliminado del menú. El historial queda conservado.')
        return true
      } catch (errorEliminar) {
        establecerError(mensajeDeError(errorEliminar))
        return false
      } finally {
        establecerOcupado(false)
      }
    },
    [conexion, recargar],
  )

  const archivar = useCallback(
    async (trabajoId: string, archivado: boolean) => {
      if (!conexion) throw new Error('No se pudo conectar con la base de datos.')
      establecerOcupado(true)
      establecerError('')
      establecerAviso('')
      try {
        await archivarTrabajo(conexion, trabajoId, archivado)
        await recargar()
        establecerAviso(archivado ? 'Trabajo archivado.' : 'Trabajo recuperado del archivo.')
        return true
      } catch (errorArchivar) {
        establecerError(mensajeDeError(errorArchivar))
        return false
      } finally {
        establecerOcupado(false)
      }
    },
    [conexion, recargar],
  )

  return {
    miembros,
    cargando,
    listo: Boolean(usuarioId) && cargadoPara === usuarioId,
    ocupado,
    error,
    establecerError,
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
