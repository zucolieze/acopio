import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ClienteSupabase } from '@/shared/lib/supabase'
import type { TipoDestino } from '@/shared/types/dominio'
import { mensajeDeError } from '@/shared/utils/errores'
import { ERROR_HUMEDAD, leerHumedad } from '@/shared/utils/humedad'
import { leerGuardado, guardar } from '@/shared/utils/almacenamiento'
import { esPatenteValida, normalizarPatente } from '@/shared/utils/patentes'
import {
  actualizarDescargaAjena as actualizarDescargaAjenaEnRepositorio,
  agregarDescargaAjena as agregarDescargaAjenaEnRepositorio,
  eliminarDescargaAjena as eliminarDescargaAjenaEnRepositorio,
  agregarDescarga as agregarDescargaEnRepositorio,
  cerrarDestino as cerrarDestinoEnRepositorio,
  crearDestino as crearDestinoEnRepositorio,
  crearLote as crearLoteEnRepositorio,
  obtenerActividadDelTrabajo,
  eliminarDestino as eliminarDestinoEnRepositorio,
  restaurarDestino as restaurarDestinoEnRepositorio,
  reactivarDestino as reactivarDestinoEnRepositorio,
  fijarDestino as fijarDestinoEnRepositorio,
  eliminarDescarga as eliminarDescargaEnRepositorio,
  eliminarLote as eliminarLoteEnRepositorio,
  actualizarDestino as actualizarDestinoEnRepositorio,
  actualizarDescarga as actualizarDescargaEnRepositorio,
  asignarResponsableDescarga,
  actualizarLote as actualizarLoteEnRepositorio,
  actualizarDatosLote as actualizarDatosLoteEnRepositorio,
} from '../model/repositorioCargas'
import type {
  Destino,
  Campo,
  DatosDescargaAjena,
  Descarga,
  DescargaAjena,
  Lote,
  CambiosLote,
  Pestana,
  IntegranteDelTrabajo,
} from '../tipos'

type Conexion = ClienteSupabase

export function useCargas(
  conexion: Conexion | null,
  trabajoId: string,
  usuarioId: string | undefined,
  /** Trabajos (separados por coma) donde la persona es carrero: de ahí se traen los destinos fijados. */
  claveTrabajosConFijados = '',
) {
  const [destinos, establecerDestinos] = useState<Destino[]>([])
  const [descargas, establecerDescargas] = useState<Descarga[]>([])
  const [campos, establecerCampos] = useState<Campo[]>([])
  const [lotes, establecerLotes] = useState<Lote[]>([])
  const [lotesAjenos, establecerLotesAjenos] = useState<Lote[]>([])
  const [camposAjenos, establecerCamposAjenos] = useState<Campo[]>([])
  const [integrantesTrabajo, establecerIntegrantesTrabajo] = useState<IntegranteDelTrabajo[]>([])
  const [bitacora, establecerBitacora] = useState<Awaited<ReturnType<typeof obtenerActividadDelTrabajo>>['bitacora']>([])
  const [nombresPerfiles, establecerNombresPerfiles] = useState<Record<string, string>>({})
  const [descargasAjenas, establecerDescargasAjenas] = useState<DescargaAjena[]>([])
  const [loteActivoId, establecerLoteActivoId] = useState('')
  const [campoActivoId, establecerCampoActivoId] = useState('')
  const [nombreLoteNuevo, establecerNombreLoteNuevo] = useState('')
  const [cerealLoteNuevo, establecerCerealLoteNuevo] = useState('')
  const [pestana, establecerEstadoPestana] = useState<Pestana>('activos')
  const [tipoDestino, establecerTipoDestino] =
    useState<TipoDestino>('camion')
  const [nombreDestino, establecerNombreDestino] = useState('')
  const [capacidadCamion, establecerCapacidadCamion] = useState('')
  const [humedadInicial, establecerHumedadInicial] = useState('')
  const [humedadCierre, establecerHumedadCierre] = useState<Record<string, string>>({})
  const [kilosDescarga, establecerKilosDescarga] = useState<Record<string, string>>({})
  const [historialExpandido, establecerHistorialExpandido] = useState<string | null>(null)
  const [ocupado, establecerOcupado] = useState('')
  const [cargando, establecerCargando] = useState(false)
  const [error, establecerError] = useState('')
  const [aviso, establecerAviso] = useState('')
  const [enVivo, establecerEnVivo] = useState(false)

  const establecerPestana = useCallback(
    (siguiente: Pestana) => {
      establecerEstadoPestana(siguiente)
      if (trabajoId) guardar(`tab:${trabajoId}`, siguiente)
    },
    [trabajoId],
  )

  const recargar = useCallback(async () => {
    if (!conexion || !trabajoId) return
    try {
      const actividad = await obtenerActividadDelTrabajo(conexion, trabajoId, claveTrabajosConFijados ? claveTrabajosConFijados.split(',') : [])
      establecerDestinos(actividad.destinos)
      establecerDescargas(actividad.descargas)
      establecerCampos(actividad.campos)
      establecerLotes(actividad.lotes)
      establecerLotesAjenos(actividad.lotesAjenos)
      establecerCamposAjenos(actividad.camposAjenos)
      establecerIntegrantesTrabajo(actividad.integrantes)
      establecerBitacora(actividad.bitacora)
      establecerNombresPerfiles(actividad.nombresPerfiles)
      establecerDescargasAjenas(actividad.descargasAjenas)
      establecerCampoActivoId((actual) =>
        actividad.campos.some((campo) => campo.id === actual)
          ? actual
          : (actividad.campos[0]?.id ?? ''),
      )
      establecerLoteActivoId((actual) =>
        actividad.lotes.some((lote) => lote.id === actual && lote.eliminadoEn === null)
          ? actual
          : (actividad.lotes.find((lote) => lote.eliminadoEn === null)?.id ?? ''),
      )
      establecerError('')
    } catch (errorRecargar) {
      establecerError(mensajeDeError(errorRecargar))
      throw errorRecargar
    }
  }, [conexion, trabajoId, claveTrabajosConFijados])

  useEffect(() => {
    establecerDestinos([])
    establecerDescargas([])
    establecerCampos([])
    establecerLotes([])
    establecerLotesAjenos([])
    establecerCamposAjenos([])
    establecerIntegrantesTrabajo([])
    establecerBitacora([])
    establecerNombresPerfiles({})
    establecerDescargasAjenas([])
    establecerCampoActivoId('')
    establecerLoteActivoId('')
    establecerEstadoPestana(leerGuardado<Pestana>(`tab:${trabajoId}`) ?? 'activos')
    establecerCargando(false)
    establecerError('')
    establecerAviso('')
    if (!conexion || !trabajoId) return
    let montado = true
    establecerCargando(true)

    void obtenerActividadDelTrabajo(conexion, trabajoId, claveTrabajosConFijados ? claveTrabajosConFijados.split(',') : [])
      .then((actividad) => {
        if (!montado) return
        establecerDestinos(actividad.destinos)
        establecerDescargas(actividad.descargas)
        establecerCampos(actividad.campos)
        establecerLotes(actividad.lotes)
        establecerLotesAjenos(actividad.lotesAjenos)
        establecerCamposAjenos(actividad.camposAjenos)
        establecerIntegrantesTrabajo(actividad.integrantes)
        establecerBitacora(actividad.bitacora)
        establecerNombresPerfiles(actividad.nombresPerfiles)
        establecerDescargasAjenas(actividad.descargasAjenas)
        const primerCampo = actividad.campos[0]
        const primerLote = actividad.lotes.find(
          (lote) => lote.eliminadoEn === null && lote.campoId === primerCampo?.id,
        )
        establecerCampoActivoId(primerCampo?.id ?? '')
        establecerLoteActivoId(primerLote?.id ?? '')
        establecerCargando(false)
      })
      .catch((errorCargar: unknown) => {
        if (montado) {
          establecerError(mensajeDeError(errorCargar))
          establecerCargando(false)
        }
      })

    const canal = conexion
      .channel(`group-activity-${trabajoId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'destinos',
          filter: `trabajo_id=eq.${trabajoId}`,
        },
        () => void recargar().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'descargas' },
        () => void recargar().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'bitacora_cambios',
          filter: `trabajo_id=eq.${trabajoId}`,
        },
        () => void recargar().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lotes' },
        () => void recargar().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campos' },
        () => void recargar().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'descargas_ajenas',
          filter: `trabajo_id=eq.${trabajoId}`,
        },
        () => void recargar().catch(() => undefined),
      )
      .subscribe((estado) => {
        if (montado) establecerEnVivo(estado === 'SUBSCRIBED')
      })

    return () => {
      montado = false
      establecerEnVivo(false)
      void conexion.removeChannel(canal)
    }
  }, [conexion, trabajoId, claveTrabajosConFijados, recargar])

  const crearLote = useCallback(async () => {
    if (!conexion) return
    if (!campoActivoId || !campos.some((campo) => campo.id === campoActivoId)) {
      establecerError('Elegí un campo antes de crear un lote.')
      return
    }
    const nombre = nombreLoteNuevo.trim()
    if (!nombre) {
      establecerError('Ingresá el nombre del lote.')
      return
    }

    if (!cerealLoteNuevo) {
      establecerError('Elegí el cereal del lote.')
      return
    }

    establecerOcupado('lot')
    establecerError('')
    establecerAviso('')
    try {
      const loteId = await crearLoteEnRepositorio(
        conexion,
        campoActivoId,
        nombre,
        cerealLoteNuevo,
      )
      establecerNombreLoteNuevo('')
      establecerCerealLoteNuevo('')
      await recargar()
      establecerLoteActivoId(loteId)
      establecerPestana('nuevo')
      establecerAviso(`Lote “${nombre}” creado. Ahora abrí el primer destino.`)
    } catch (errorCrear) {
      establecerError(mensajeDeError(errorCrear))
    } finally {
      establecerOcupado('')
    }
  }, [campoActivoId, conexion, campos, cerealLoteNuevo, nombreLoteNuevo, recargar, establecerPestana])

  const elegirLote = useCallback(
    (loteId: string) => {
      const lote = lotes.find((elemento) => elemento.id === loteId)
      if (lote) establecerCampoActivoId(lote.campoId)
      establecerLoteActivoId(loteId)
    },
    [lotes],
  )

  const crear = useCallback(
    async (
      tipo: TipoDestino,
      nombre: string,
      capacidadKilos: string,
      humedad: string,
    ) => {
      if (!conexion || !usuarioId || !trabajoId) return
      const etiquetaDestino = tipo === 'camion' ? normalizarPatente(nombre) : nombre.trim()
      if (tipo === 'camion' && !esPatenteValida(etiquetaDestino)) {
        establecerError('La patente tiene que tener entre 4 y 10 letras o números, sin espacios.')
        return
      }
      if (!loteActivoId) {
        establecerError('Elegí un lote antes de abrir un destino.')
        return
      }
      const capacidad = tipo === 'camion' ? Number(capacidadKilos.replace(',', '.')) : null
      const humedadInicial = tipo === 'camion' ? null : leerHumedad(humedad)
      if (tipo === 'camion' && (!Number.isFinite(capacidad) || (capacidad ?? 0) <= 0)) {
        establecerError('Ingresá un límite de kilos mayor a cero para el camión.')
        return
      }
      if (tipo !== 'camion' && humedadInicial === null) {
        establecerError(ERROR_HUMEDAD)
        return
      }

      establecerOcupado('destination')
      establecerError('')
      establecerAviso('')
      try {
        await crearDestinoEnRepositorio(
          conexion,
          trabajoId,
          usuarioId,
          loteActivoId,
          tipo,
          etiquetaDestino,
          capacidad,
          humedadInicial,
        )
        establecerNombreDestino('')
        establecerCapacidadCamion('')
        establecerHumedadInicial('')
        establecerPestana('activos')
        establecerAviso('Destino abierto. Ya podés cargar kilos.')
        await recargar()
      } catch (errorCrear) {
        establecerError(mensajeDeError(errorCrear))
      } finally {
        establecerOcupado('')
      }
    },
    [loteActivoId, conexion, trabajoId, recargar, establecerPestana, usuarioId],
  )

  const editarLote = useCallback(
    async (lote: Lote, nombre: string) => {
      if (!conexion) return
      const nombreRecortado = nombre.trim()
      if (!nombreRecortado) {
        establecerError('Ingresá el nombre del lote.')
        return
      }
      establecerOcupado(lote.id)
      establecerError('')
      try {
        await actualizarLoteEnRepositorio(conexion, lote.id, nombreRecortado)
        establecerAviso('Lote actualizado. El cambio quedó registrado.')
        await recargar()
      } catch (errorEditar) {
        establecerError(mensajeDeError(errorEditar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const actualizarDatosLote = useCallback(
    async (lote: Lote, cambios: CambiosLote) => {
      if (!conexion) return
      const pendientes: CambiosLote = {}
      if (cambios.cereal && cambios.cereal !== lote.cereal) pendientes.cereal = cambios.cereal
      if (cambios.hectareas !== undefined && cambios.hectareas !== lote.hectareas) {
        if (cambios.hectareas !== null && !(cambios.hectareas > 0)) {
          establecerError('Las hectáreas tienen que ser un número mayor a cero.')
          return
        }
        pendientes.hectareas = cambios.hectareas
      }
      if (Object.keys(pendientes).length === 0) return
      establecerOcupado(lote.id)
      establecerError('')
      try {
        await actualizarDatosLoteEnRepositorio(conexion, lote.id, pendientes)
        establecerAviso('Lote actualizado. El cambio quedó registrado.')
        await recargar()
      } catch (errorEditar) {
        establecerError(mensajeDeError(errorEditar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const eliminarLote = useCallback(
    async (lote: Lote) => {
      if (!conexion) return
      if (
        lotes.filter(
          (elemento) => elemento.campoId === lote.campoId && elemento.eliminadoEn === null,
        ).length <= 1
      ) {
        establecerError('El campo debe conservar al menos un lote activo.')
        return
      }
      establecerOcupado(lote.id)
      establecerError('')
      try {
        await eliminarLoteEnRepositorio(conexion, lote.id)
        if (lote.id === loteActivoId) {
          const reemplazo = lotes.find(
            (elemento) => elemento.id !== lote.id && elemento.campoId === campoActivoId && elemento.eliminadoEn === null,
          )
          establecerLoteActivoId(reemplazo?.id ?? '')
        }
        establecerAviso('Lote eliminado del selector. El historial queda conservado.')
        await recargar()
      } catch (errorEliminar) {
        establecerError(mensajeDeError(errorEliminar))
      } finally {
        establecerOcupado('')
      }
    },
    [campoActivoId, loteActivoId, conexion, lotes, recargar],
  )

  const actualizarResponsableDescarga = useCallback(
    async (descarga: Descarga, responsableId: string | null) => {
      if (!conexion) return
      if (descarga.creadoPor === responsableId) return
      establecerOcupado(descarga.id)
      establecerError('')
      try {
        await asignarResponsableDescarga(conexion, descarga.id, responsableId)
        establecerAviso('Responsable actualizado. El cambio quedó registrado.')
        await recargar()
      } catch (errorActualizar) {
        establecerError(mensajeDeError(errorActualizar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const agregar = useCallback(
    async (destinoId: string, kilosTexto: string) => {
      if (!conexion || !usuarioId) return
      if (!loteActivoId) {
        establecerError('Elegí arriba de qué lote es esta descarga.')
        return
      }
      const destino = destinos.find((elemento) => elemento.id === destinoId)
      const todosLosLotes = [...lotes, ...lotesAjenos]
      const cerealDestino = todosLosLotes.find((lote) => lote.id === destino?.loteId)?.cereal ?? null
      const cerealDescarga = todosLosLotes.find((lote) => lote.id === loteActivoId)?.cereal ?? null
      if (destino && cerealDestino !== cerealDescarga) {
        establecerError('No se pueden mezclar cereales en un mismo destino. Elegí arriba un lote del mismo cereal.')
        return
      }
      const kilos = Number(kilosTexto.replace(',', '.'))
      if (!Number.isFinite(kilos) || kilos <= 0) {
        establecerError('Ingresá una cantidad de kilos mayor a cero.')
        return
      }

      establecerOcupado(destinoId)
      establecerError('')
      try {
        await agregarDescargaEnRepositorio(conexion, destinoId, usuarioId, kilos, loteActivoId)
        establecerKilosDescarga((valores) => ({ ...valores, [destinoId]: '' }))
        establecerAviso('Descarga guardada.')
        await recargar()
      } catch (errorAgregar) {
        establecerError(mensajeDeError(errorAgregar))
      } finally {
        establecerOcupado('')
      }
    },
    [loteActivoId, conexion, destinos, lotesAjenos, lotes, recargar, usuarioId],
  )

  const cerrar = useCallback(
    async (destino: Destino, humedadTexto: string) => {
      if (!conexion) return
      const humedad =
        destino.tipo === 'camion' ? null : leerHumedad(humedadTexto)
      if (destino.tipo !== 'camion' && humedad === null) {
        establecerError(ERROR_HUMEDAD)
        return
      }
      establecerOcupado(destino.id)
      establecerError('')
      try {
        await cerrarDestinoEnRepositorio(conexion, destino.id, humedad, trabajoId)
        establecerAviso('Destino cerrado y guardado en el historial.')
        await recargar()
      } catch (errorCerrar) {
        establecerError(mensajeDeError(errorCerrar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, trabajoId, recargar],
  )

  const editarDescarga = useCallback(
    async (descarga: Descarga, kilosTexto: string, fecha: string) => {
      if (!conexion) return
      const kilos = Number(kilosTexto.replace(',', '.'))
      const fechaLeida = new Date(fecha)
      if (!Number.isFinite(kilos) || kilos <= 0) {
        establecerError('Ingresá una cantidad de kilos mayor a cero.')
        return
      }
      if (!fecha || Number.isNaN(fechaLeida.getTime())) {
        establecerError('Ingresá una fecha y hora válidas.')
        return
      }
      establecerOcupado(descarga.id)
      establecerError('')
      try {
        await actualizarDescargaEnRepositorio(conexion, descarga.id, kilos, fechaLeida)
        establecerAviso('Descarga actualizada. El cambio quedó registrado en el historial.')
        await recargar()
      } catch (errorEditar) {
        establecerError(mensajeDeError(errorEditar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const eliminarDescarga = useCallback(
    async (descarga: Descarga) => {
      if (!conexion) return
      establecerOcupado(descarga.id)
      establecerError('')
      try {
        await eliminarDescargaEnRepositorio(conexion, descarga.id)
        establecerAviso('Descarga eliminada del historial; el movimiento quedó guardado.')
        await recargar()
      } catch (errorEliminar) {
        establecerError(mensajeDeError(errorEliminar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const editarDestino = useCallback(
    async (
      destino: Destino,
      cambios: Parameters<typeof actualizarDestinoEnRepositorio>[2],
    ) => {
      if (!conexion) return
      establecerOcupado(destino.id)
      establecerError('')
      try {
        await actualizarDestinoEnRepositorio(conexion, destino.id, cambios)
        establecerAviso('Destino actualizado. Los cambios quedaron registrados.')
        await recargar()
      } catch (errorEditar) {
        establecerError(mensajeDeError(errorEditar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const eliminarDestino = useCallback(
    async (destino: Destino) => {
      if (!conexion) return
      establecerOcupado(destino.id)
      establecerError('')
      try {
        await eliminarDestinoEnRepositorio(conexion, destino.id)
        establecerAviso('Destino eliminado del trabajo; el movimiento quedó guardado.')
        await recargar()
      } catch (errorEliminar) {
        establecerError(mensajeDeError(errorEliminar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const establecerFijado = useCallback(
    async (destino: Destino, fijado: boolean) => {
      if (!conexion) return
      establecerOcupado(destino.id)
      establecerError('')
      try {
        await fijarDestinoEnRepositorio(conexion, destino.id, fijado)
        establecerAviso(
          fijado
            ? 'Destino fijado: ahora aparece en todos tus trabajos.'
            : 'El destino ya no aparece en tus otros trabajos.',
        )
        await recargar()
      } catch (errorFijar) {
        establecerError(mensajeDeError(errorFijar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const reactivarDestino = useCallback(
    async (destino: Destino, humedadInicial: number | null) => {
      if (!conexion) return
      establecerOcupado(destino.id)
      establecerError('')
      try {
        await reactivarDestinoEnRepositorio(conexion, destino.id, humedadInicial)
        await recargar()
        establecerPestana('activos')
        establecerAviso('Destino reactivado: ya aparece en Activos como un destino nuevo.')
      } catch (errorReactivar) {
        establecerError(mensajeDeError(errorReactivar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar, establecerPestana],
  )

  const restaurarDestino = useCallback(
    async (destino: Destino) => {
      if (!conexion) return
      establecerOcupado(destino.id)
      establecerError('')
      try {
        await restaurarDestinoEnRepositorio(conexion, destino.id)
        establecerAviso('Destino restaurado.')
        await recargar()
      } catch (errorRestaurar) {
        establecerError(mensajeDeError(errorRestaurar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  // Guarda una descarga ajena nueva (existente = null) o corrige una existente.
  const guardarDescargaAjena = useCallback(
    async (existente: DescargaAjena | null, datos: DatosDescargaAjena) => {
      if (!conexion) return false
      const kilos = Number(datos.kilos.replace(',', '.'))
      if (!Number.isFinite(kilos) || kilos <= 0) {
        establecerError('Ingresá una cantidad de kilos mayor a cero.')
        return false
      }
      const fecha = datos.fecha ? new Date(datos.fecha) : new Date()
      if (Number.isNaN(fecha.getTime())) {
        establecerError('Ingresá una fecha y hora válidas.')
        return false
      }
      const valores = {
        loteId: datos.loteId,
        destinoId: datos.destinoId || null,
        sumaAlDestino: Boolean(datos.destinoId) && datos.sumaAlDestino,
        duenio: datos.duenio.trim() || null,
        kilos,
        fecha,
      }
      establecerOcupado(existente?.id ?? datos.loteId)
      establecerError('')
      try {
        if (existente) await actualizarDescargaAjenaEnRepositorio(conexion, existente.id, valores)
        else await agregarDescargaAjenaEnRepositorio(conexion, valores)
        establecerAviso(existente ? 'Descarga ajena actualizada.' : 'Descarga ajena sumada al lote.')
        await recargar()
        return true
      } catch (errorGuardar) {
        establecerError(mensajeDeError(errorGuardar))
        return false
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  const eliminarDescargaAjena = useCallback(
    async (descargaAjena: DescargaAjena) => {
      if (!conexion) return
      establecerOcupado(descargaAjena.id)
      establecerError('')
      try {
        await eliminarDescargaAjenaEnRepositorio(conexion, descargaAjena.id)
        establecerAviso('Descarga ajena eliminada.')
        await recargar()
      } catch (errorEliminar) {
        establecerError(mensajeDeError(errorEliminar))
      } finally {
        establecerOcupado('')
      }
    },
    [conexion, recargar],
  )

  // Kilos de descargas ajenas que suman al total de cada destino.
  const kilosAjenosPorDestino = useMemo(() => {
    const porDestino = new Map<string, number>()
    for (const descargaAjena of descargasAjenas) {
      if (!descargaAjena.destinoId || !descargaAjena.sumaAlDestino) continue
      porDestino.set(descargaAjena.destinoId, (porDestino.get(descargaAjena.destinoId) ?? 0) + descargaAjena.kilos)
    }
    return porDestino
  }, [descargasAjenas])

  const descargasPorDestino = useMemo(() => {
    const porDestino = new Map<string, Descarga[]>()
    for (const descarga of descargas) {
      const descargasDestino = porDestino.get(descarga.destinoId) ?? []
      descargasDestino.push(descarga)
      porDestino.set(descarga.destinoId, descargasDestino)
    }
    return porDestino
  }, [descargas])

  const lotesPorId = useMemo(
    () => new Map([...lotesAjenos, ...lotes].map((lote) => [lote.id, lote])),
    [lotesAjenos, lotes],
  )
  const camposPorId = useMemo(
    () => new Map([...camposAjenos, ...campos].map((campo) => [campo.id, campo])),
    [campos, camposAjenos],
  )
  const idsLotesPropios = useMemo(() => new Set(lotes.map((lote) => lote.id)), [lotes])
  const idsDestinosEliminados = useMemo(
    () =>
      new Set(
        destinos
          .filter((destino) => destino.eliminadoEn !== null)
          .map((destino) => destino.id),
      ),
    [destinos],
  )

  return {
    destinos,
    descargas,
    campos,
    lotes,
    integrantesTrabajo,
    lotesPorId,
    camposPorId,
    establecerFijado,
    bitacora,
    nombresPerfiles,
    descargasPorDestino,
    descargasAjenas,
    kilosAjenosPorDestino,
    guardarDescargaAjena,
    eliminarDescargaAjena,
    // Solo cuentan los kilos de los lotes de este trabajo y de los destinos que
    // están en el historial: los destinos eliminados no suman.
    kilosTotales: descargas
      .filter(
        (descarga) =>
          idsLotesPropios.has(descarga.loteId) && !idsDestinosEliminados.has(descarga.destinoId),
      )
      .reduce((total, descarga) => total + descarga.kilos, 0) +
      // Las descargas ajenas cuentan en el campo salvo que sumen a un destino eliminado.
      descargasAjenas
        .filter(
          (descargaAjena) =>
            idsLotesPropios.has(descargaAjena.loteId) &&
            !(
              descargaAjena.sumaAlDestino &&
              descargaAjena.destinoId &&
              idsDestinosEliminados.has(descargaAjena.destinoId)
            ),
        )
        .reduce((total, descargaAjena) => total + descargaAjena.kilos, 0),
    // Los destinos de otros trabajos aparecen activos solo si están fijados.
    destinosActivos: destinos.filter(
      (destino) =>
        destino.estado === 'activo' &&
        destino.eliminadoEn === null &&
        (destino.trabajoId === trabajoId || destino.fijado),
    ),
    destinosCerrados: destinos.filter(
      (destino) =>
        destino.estado === 'cerrado' && destino.eliminadoEn === null,
    ),
    destinosEliminados: destinos.filter(
      (destino) => destino.eliminadoEn !== null && destino.trabajoId === trabajoId,
    ),
    activeLots: lotes.filter((lote) => lote.eliminadoEn === null),
    pestana,
    establecerPestana,
    loteActivoId,
    establecerLoteActivoId,
    campoActivoId,
    nombreLoteNuevo,
    establecerNombreLoteNuevo,
    cerealLoteNuevo,
    establecerCerealLoteNuevo,
    tipoDestino,
    establecerTipoDestino,
    nombreDestino,
    establecerNombreDestino,
    capacidadCamion,
    establecerCapacidadCamion,
    humedadInicial,
    establecerHumedadInicial,
    humedadCierre,
    establecerHumedadCierre,
    kilosDescarga,
    establecerKilosDescarga,
    historialExpandido,
    establecerHistorialExpandido,
    ocupado,
    cargando,
    error,
    establecerError,
    aviso,
    establecerAviso,
    enVivo,
    crearLote,
    editarLote,
    elegirLote,
    actualizarDatosLote,
    eliminarLote,
    crear,
    agregar,
    cerrar,
    editarDescarga,
    actualizarResponsableDescarga,
    eliminarDescarga,
    editarDestino,
    eliminarDestino,
    restaurarDestino,
    reactivarDestino,
  }
}
