import { useCallback, useEffect, useMemo, useState } from 'react'
import { skipToken, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ClienteSupabase } from '@/shared/lib/supabase'
import type { TipoDestino } from '@/shared/types/dominio'
import { useAccionServidor } from '@/shared/hooks/useAccionServidor'
import { useErrorVisible } from '@/shared/hooks/useErrorVisible'
import { mensajeDeError } from '@/shared/utils/errores'
import { ERROR_HUMEDAD, leerHumedad } from '@/shared/utils/humedad'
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
import { escucharActividadDelTrabajo } from '../model/tiempoReal'
import type {
  ActividadDelTrabajo,
  Destino,
  DatosDescargaAjena,
  Descarga,
  DescargaAjena,
  Lote,
  CambiosLote,
  Pestana,
} from '../tipos'
import { clavesCargas } from './clavesCargas'

type Conexion = ClienteSupabase

const ACTIVIDAD_VACIA: ActividadDelTrabajo = {
  destinos: [],
  descargas: [],
  campos: [],
  lotes: [],
  lotesAjenos: [],
  camposAjenos: [],
  campaniaId: null,
  integrantes: [],
  bitacora: [],
  nombresPerfiles: {},
  descargasAjenas: [],
}

export function useCargas(
  conexion: Conexion | null,
  trabajoId: string,
  usuarioId: string | undefined,
  /** Trabajos (separados por coma) donde la persona es carrero: de ahí se traen los destinos fijados. */
  claveTrabajosConFijados: string,
  /** La pestaña vive en la URL: después de algunas acciones se pide ir a otra. */
  navegarAPestana: (trabajoId: string, pestana: Pestana) => void,
) {
  const clienteConsultas = useQueryClient()

  const consulta = useQuery({
    queryKey: clavesCargas.actividad(trabajoId, claveTrabajosConFijados),
    queryFn:
      conexion && trabajoId
        ? () =>
            obtenerActividadDelTrabajo(
              conexion,
              trabajoId,
              claveTrabajosConFijados ? claveTrabajosConFijados.split(',') : [],
            )
        : skipToken,
    // Si solo cambian los trabajos con destinos fijados, se sigue mostrando lo
    // anterior mientras llega lo nuevo. Otro trabajo arranca vacío.
    placeholderData: (anterior, consultaAnterior) =>
      consultaAnterior?.queryKey[1] === trabajoId ? anterior : undefined,
  })
  const {
    destinos,
    descargas,
    campos,
    lotes,
    lotesAjenos,
    camposAjenos,
    integrantes: integrantesTrabajo,
    bitacora,
    nombresPerfiles,
    descargasAjenas,
  } = consulta.data ?? ACTIVIDAD_VACIA

  const { error, establecerError } = useErrorVisible(consulta.error, consulta.errorUpdatedAt)
  const [aviso, establecerAviso] = useState('')
  const { ejecutarAccion, ocupado } = useAccionServidor(clavesCargas.todo)

  // Campo y lote elegidos. Si lo elegido ya no está (por ejemplo, se eliminó
  // el lote), se usa el primero que quede.
  const [campoElegidoId, establecerCampoElegidoId] = useState('')
  const [loteElegidoId, establecerLoteElegidoId] = useState('')
  const campoActivoId = campos.some((campo) => campo.id === campoElegidoId)
    ? campoElegidoId
    : (campos[0]?.id ?? '')
  const loteActivoId = lotes.some((lote) => lote.id === loteElegidoId && lote.eliminadoEn === null)
    ? loteElegidoId
    : (lotes.find((lote) => lote.eliminadoEn === null && lote.campoId === campoActivoId)?.id ??
      lotes.find((lote) => lote.eliminadoEn === null)?.id ??
      '')

  const [nombreLoteNuevo, establecerNombreLoteNuevo] = useState('')
  const [cerealLoteNuevo, establecerCerealLoteNuevo] = useState('')
  const [tipoDestino, establecerTipoDestino] =
    useState<TipoDestino>('camion')
  const [nombreDestino, establecerNombreDestino] = useState('')
  const [capacidadCamion, establecerCapacidadCamion] = useState('')
  const [humedadInicial, establecerHumedadInicial] = useState('')
  const [humedadCierre, establecerHumedadCierre] = useState<Record<string, string>>({})
  const [kilosDescarga, establecerKilosDescarga] = useState<Record<string, string>>({})
  const [historialExpandido, establecerHistorialExpandido] = useState<string | null>(null)
  const [enVivo, establecerEnVivo] = useState(false)

  // Al cambiar de trabajo se olvida lo elegido y los mensajes del anterior.
  const [trabajoAnterior, establecerTrabajoAnterior] = useState(trabajoId)
  if (trabajoAnterior !== trabajoId) {
    establecerTrabajoAnterior(trabajoId)
    establecerCampoElegidoId('')
    establecerLoteElegidoId('')
    establecerError('')
    establecerAviso('')
  }

  // Realtime: cualquier cambio en la actividad del trabajo invalida sus
  // consultas, y TanStack Query las vuelve a pedir.
  useEffect(() => {
    if (!conexion || !trabajoId) return
    let montado = true
    const dejarDeEscuchar = escucharActividadDelTrabajo(
      conexion,
      trabajoId,
      () => void clienteConsultas.invalidateQueries({ queryKey: clavesCargas.trabajo(trabajoId) }),
      (conectado) => {
        if (montado) establecerEnVivo(conectado)
      },
    )
    return () => {
      montado = false
      establecerEnVivo(false)
      dejarDeEscuchar()
    }
  }, [clienteConsultas, conexion, trabajoId])

  const establecerPestana = useCallback(
    (siguiente: Pestana) => {
      if (trabajoId) navegarAPestana(trabajoId, siguiente)
    },
    [trabajoId, navegarAPestana],
  )

  /**
   * Corre una acción de la feature: guarda con la función de `model/`, espera
   * los datos nuevos y muestra el aviso. Devuelve null si falló (el error queda
   * a la vista). `clave` marca qué está ocupado mientras tanto.
   */
  const accionar = useCallback(
    async <T>(
      clave: string,
      accion: (conexionActiva: Conexion) => Promise<T>,
      avisoAlTerminar: string,
    ) => {
      if (!conexion) return null
      establecerError('')
      try {
        const resultado = await ejecutarAccion(clave, () => accion(conexion))
        establecerAviso(avisoAlTerminar)
        return { resultado }
      } catch (errorAccion) {
        establecerError(mensajeDeError(errorAccion))
        return null
      }
    },
    [conexion, ejecutarAccion, establecerError],
  )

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

    establecerAviso('')
    const creado = await accionar(
      'lot',
      (conexionActiva) =>
        crearLoteEnRepositorio(conexionActiva, campoActivoId, nombre, cerealLoteNuevo),
      `Lote “${nombre}” creado. Ahora abrí el primer destino.`,
    )
    if (!creado) return
    establecerNombreLoteNuevo('')
    establecerCerealLoteNuevo('')
    establecerLoteElegidoId(creado.resultado)
    establecerPestana('nuevo')
  }, [accionar, campoActivoId, conexion, campos, cerealLoteNuevo, nombreLoteNuevo, establecerError, establecerPestana])

  const elegirLote = useCallback(
    (loteId: string) => {
      const lote = lotes.find((elemento) => elemento.id === loteId)
      if (lote) establecerCampoElegidoId(lote.campoId)
      establecerLoteElegidoId(loteId)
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

      establecerAviso('')
      const creado = await accionar(
        'destination',
        (conexionActiva) =>
          crearDestinoEnRepositorio(
            conexionActiva,
            trabajoId,
            usuarioId,
            loteActivoId,
            tipo,
            etiquetaDestino,
            capacidad,
            humedadInicial,
          ),
        'Destino abierto. Ya podés cargar kilos.',
      )
      if (!creado) return
      establecerNombreDestino('')
      establecerCapacidadCamion('')
      establecerHumedadInicial('')
      establecerPestana('activos')
    },
    [accionar, loteActivoId, conexion, trabajoId, establecerError, establecerPestana, usuarioId],
  )

  const editarLote = useCallback(
    async (lote: Lote, nombre: string) => {
      const nombreRecortado = nombre.trim()
      if (!nombreRecortado) {
        establecerError('Ingresá el nombre del lote.')
        return
      }
      await accionar(
        lote.id,
        (conexionActiva) => actualizarLoteEnRepositorio(conexionActiva, lote.id, nombreRecortado),
        'Lote actualizado. El cambio quedó registrado.',
      )
    },
    [accionar, establecerError],
  )

  const actualizarDatosLote = useCallback(
    async (lote: Lote, cambios: CambiosLote) => {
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
      await accionar(
        lote.id,
        (conexionActiva) => actualizarDatosLoteEnRepositorio(conexionActiva, lote.id, pendientes),
        'Lote actualizado. El cambio quedó registrado.',
      )
    },
    [accionar, establecerError],
  )

  const eliminarLote = useCallback(
    async (lote: Lote) => {
      if (
        lotes.filter(
          (elemento) => elemento.campoId === lote.campoId && elemento.eliminadoEn === null,
        ).length <= 1
      ) {
        establecerError('El campo debe conservar al menos un lote activo.')
        return
      }
      // Si era el lote elegido, queda elegido el primero activo del campo.
      await accionar(
        lote.id,
        (conexionActiva) => eliminarLoteEnRepositorio(conexionActiva, lote.id),
        'Lote eliminado del selector. El historial queda conservado.',
      )
    },
    [accionar, lotes, establecerError],
  )

  const actualizarResponsableDescarga = useCallback(
    async (descarga: Descarga, responsableId: string | null) => {
      if (descarga.creadoPor === responsableId) return
      await accionar(
        descarga.id,
        (conexionActiva) => asignarResponsableDescarga(conexionActiva, descarga.id, responsableId),
        'Responsable actualizado. El cambio quedó registrado.',
      )
    },
    [accionar],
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

      const guardada = await accionar(
        destinoId,
        (conexionActiva) =>
          agregarDescargaEnRepositorio(conexionActiva, destinoId, usuarioId, kilos, loteActivoId),
        'Descarga guardada.',
      )
      if (guardada) establecerKilosDescarga((valores) => ({ ...valores, [destinoId]: '' }))
    },
    [accionar, loteActivoId, conexion, destinos, lotesAjenos, lotes, establecerError, usuarioId],
  )

  const cerrar = useCallback(
    async (destino: Destino, humedadTexto: string) => {
      const humedad =
        destino.tipo === 'camion' ? null : leerHumedad(humedadTexto)
      if (destino.tipo !== 'camion' && humedad === null) {
        establecerError(ERROR_HUMEDAD)
        return
      }
      await accionar(
        destino.id,
        (conexionActiva) => cerrarDestinoEnRepositorio(conexionActiva, destino.id, humedad, trabajoId),
        'Destino cerrado y guardado en el historial.',
      )
    },
    [accionar, trabajoId, establecerError],
  )

  const editarDescarga = useCallback(
    async (descarga: Descarga, kilosTexto: string, fecha: string) => {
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
      await accionar(
        descarga.id,
        (conexionActiva) => actualizarDescargaEnRepositorio(conexionActiva, descarga.id, kilos, fechaLeida),
        'Descarga actualizada. El cambio quedó registrado en el historial.',
      )
    },
    [accionar, establecerError],
  )

  const eliminarDescarga = useCallback(
    async (descarga: Descarga) => {
      await accionar(
        descarga.id,
        (conexionActiva) => eliminarDescargaEnRepositorio(conexionActiva, descarga.id),
        'Descarga eliminada del historial; el movimiento quedó guardado.',
      )
    },
    [accionar],
  )

  const editarDestino = useCallback(
    async (
      destino: Destino,
      cambios: Parameters<typeof actualizarDestinoEnRepositorio>[2],
    ) => {
      await accionar(
        destino.id,
        (conexionActiva) => actualizarDestinoEnRepositorio(conexionActiva, destino.id, cambios),
        'Destino actualizado. Los cambios quedaron registrados.',
      )
    },
    [accionar],
  )

  const eliminarDestino = useCallback(
    async (destino: Destino) => {
      await accionar(
        destino.id,
        (conexionActiva) => eliminarDestinoEnRepositorio(conexionActiva, destino.id),
        'Destino eliminado del trabajo; el movimiento quedó guardado.',
      )
    },
    [accionar],
  )

  const establecerFijado = useCallback(
    async (destino: Destino, fijado: boolean) => {
      await accionar(
        destino.id,
        (conexionActiva) => fijarDestinoEnRepositorio(conexionActiva, destino.id, fijado),
        fijado
          ? 'Destino fijado: ahora aparece en todos tus trabajos.'
          : 'El destino ya no aparece en tus otros trabajos.',
      )
    },
    [accionar],
  )

  const reactivarDestino = useCallback(
    async (destino: Destino, humedadInicial: number | null) => {
      const reactivado = await accionar(
        destino.id,
        (conexionActiva) => reactivarDestinoEnRepositorio(conexionActiva, destino.id, humedadInicial),
        'Destino reactivado: ya aparece en Activos como un destino nuevo.',
      )
      if (reactivado) establecerPestana('activos')
    },
    [accionar, establecerPestana],
  )

  const restaurarDestino = useCallback(
    async (destino: Destino) => {
      await accionar(
        destino.id,
        (conexionActiva) => restaurarDestinoEnRepositorio(conexionActiva, destino.id),
        'Destino restaurado.',
      )
    },
    [accionar],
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
      const guardada = await accionar(
        existente?.id ?? datos.loteId,
        (conexionActiva) =>
          existente
            ? actualizarDescargaAjenaEnRepositorio(conexionActiva, existente.id, valores)
            : agregarDescargaAjenaEnRepositorio(conexionActiva, valores),
        existente ? 'Descarga ajena actualizada.' : 'Descarga ajena sumada al lote.',
      )
      return guardada !== null
    },
    [accionar, conexion, establecerError],
  )

  const eliminarDescargaAjena = useCallback(
    async (descargaAjena: DescargaAjena) => {
      await accionar(
        descargaAjena.id,
        (conexionActiva) => eliminarDescargaAjenaEnRepositorio(conexionActiva, descargaAjena.id),
        'Descarga ajena eliminada.',
      )
    },
    [accionar],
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
    loteActivoId,
    establecerLoteActivoId: establecerLoteElegidoId,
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
    cargando: consulta.isLoading,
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
