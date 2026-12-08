import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ClienteSupabase } from '@/shared/lib/supabase'
import type { TipoDestino } from '@/shared/types/dominio'
import { mensajeDeError } from '@/shared/utils/errores'
import { ERROR_HUMEDAD, leerHumedad } from '@/shared/utils/humedad'
import { leerGuardado, guardar } from '@/shared/utils/almacenamiento'
import { esPatenteValida, normalizarPatente } from '@/shared/utils/patentes'
import {
  addLoad as addLoadToRepository,
  closeDestination as closeDestinationInRepository,
  createDestination as createDestinationInRepository,
  createLot as createLotInRepository,
  fetchGroupActivity,
  softDeleteDestination as softDeleteDestinationInRepository,
  restoreDestination as restoreDestinationInRepository,
  reopenDestination as reopenDestinationInRepository,
  setDestinationPinned as setDestinationPinnedInRepository,
  softDeleteLoad as softDeleteLoadInRepository,
  softDeleteLot as softDeleteLotInRepository,
  updateDestination as updateDestinationInRepository,
  updateLoad as updateLoadInRepository,
  updateLoadAttribution,
  updateLot as updateLotInRepository,
  updateLotDetails as updateLotDetailsInRepository,
} from '../model/loadsRepository'
import type { Destino, Campo, Descarga, Lote, CambiosLote, Tab, IntegranteDelTrabajo } from '../types'

type Client = ClienteSupabase

export function useLoads(
  client: Client | null,
  groupId: string,
  userId: string | undefined,
  /** Trabajos (separados por coma) donde la persona es carrero: de ahí se traen los destinos fijados. */
  pinnedFromGroupKey = '',
) {
  const [destinations, setDestinations] = useState<Destino[]>([])
  const [loads, setLoads] = useState<Descarga[]>([])
  const [fields, setFields] = useState<Campo[]>([])
  const [lots, setLots] = useState<Lote[]>([])
  const [foreignLots, setForeignLots] = useState<Lote[]>([])
  const [foreignFields, setForeignFields] = useState<Campo[]>([])
  const [workMembers, setWorkMembers] = useState<IntegranteDelTrabajo[]>([])
  const [audits, setAudits] = useState<Awaited<ReturnType<typeof fetchGroupActivity>>['bitacora']>([])
  const [profileNames, setProfileNames] = useState<Record<string, string>>({})
  const [activeLotId, setActiveLotId] = useState('')
  const [activeFieldId, setActiveFieldId] = useState('')
  const [newLotName, setNewLotName] = useState('')
  const [newLotCereal, setNewLotCereal] = useState('')
  const [tab, setTabState] = useState<Tab>('activos')
  const [destinationType, setDestinationType] =
    useState<TipoDestino>('camion')
  const [destinationName, setDestinationName] = useState('')
  const [truckCapacity, setTruckCapacity] = useState('')
  const [openingHumidity, setOpeningHumidity] = useState('')
  const [closingHumidity, setClosingHumidity] = useState<Record<string, string>>({})
  const [loadKilos, setLoadKilos] = useState<Record<string, string>>({})
  const [expandedHistory, setExpandedHistory] = useState<string | null>(null)
  const [busy, setBusy] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [live, setLive] = useState(false)

  const setTab = useCallback(
    (next: Tab) => {
      setTabState(next)
      if (groupId) guardar(`tab:${groupId}`, next)
    },
    [groupId],
  )

  const refresh = useCallback(async () => {
    if (!client || !groupId) return
    try {
      const activity = await fetchGroupActivity(client, groupId, pinnedFromGroupKey ? pinnedFromGroupKey.split(',') : [])
      setDestinations(activity.destinos)
      setLoads(activity.descargas)
      setFields(activity.campos)
      setLots(activity.lotes)
      setForeignLots(activity.lotesAjenos)
      setForeignFields(activity.camposAjenos)
      setWorkMembers(activity.integrantes)
      setAudits(activity.bitacora)
      setProfileNames(activity.nombresPerfiles)
      setActiveFieldId((current) =>
        activity.campos.some((field) => field.id === current)
          ? current
          : (activity.campos[0]?.id ?? ''),
      )
      setActiveLotId((current) =>
        activity.lotes.some((lot) => lot.id === current && lot.eliminadoEn === null)
          ? current
          : (activity.lotes.find((lot) => lot.eliminadoEn === null)?.id ?? ''),
      )
      setError('')
    } catch (refreshError) {
      setError(mensajeDeError(refreshError))
      throw refreshError
    }
  }, [client, groupId, pinnedFromGroupKey])

  useEffect(() => {
    setDestinations([])
    setLoads([])
    setFields([])
    setLots([])
    setForeignLots([])
    setForeignFields([])
    setWorkMembers([])
    setAudits([])
    setProfileNames({})
    setActiveFieldId('')
    setActiveLotId('')
    setTabState(leerGuardado<Tab>(`tab:${groupId}`) ?? 'activos')
    setLoading(false)
    setError('')
    setNotice('')
    if (!client || !groupId) return
    let mounted = true
    setLoading(true)

    void fetchGroupActivity(client, groupId, pinnedFromGroupKey ? pinnedFromGroupKey.split(',') : [])
      .then((activity) => {
        if (!mounted) return
        setDestinations(activity.destinos)
        setLoads(activity.descargas)
        setFields(activity.campos)
        setLots(activity.lotes)
        setForeignLots(activity.lotesAjenos)
        setForeignFields(activity.camposAjenos)
        setWorkMembers(activity.integrantes)
        setAudits(activity.bitacora)
        setProfileNames(activity.nombresPerfiles)
        const firstField = activity.campos[0]
        const firstLot = activity.lotes.find(
          (lot) => lot.eliminadoEn === null && lot.campoId === firstField?.id,
        )
        setActiveFieldId(firstField?.id ?? '')
        setActiveLotId(firstLot?.id ?? '')
        setLoading(false)
      })
      .catch((loadError: unknown) => {
        if (mounted) {
          setError(mensajeDeError(loadError))
          setLoading(false)
        }
      })

    const channel = client
      .channel(`group-activity-${groupId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'destinations',
          filter: `group_id=eq.${groupId}`,
        },
        () => void refresh().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'loads' },
        () => void refresh().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'change_audit',
          filter: `group_id=eq.${groupId}`,
        },
        () => void refresh().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'lots' },
        () => void refresh().catch(() => undefined),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'fields' },
        () => void refresh().catch(() => undefined),
      )
      .subscribe((status) => {
        if (mounted) setLive(status === 'SUBSCRIBED')
      })

    return () => {
      mounted = false
      setLive(false)
      void client.removeChannel(channel)
    }
  }, [client, groupId, pinnedFromGroupKey, refresh])

  const createLot = useCallback(async () => {
    if (!client) return
    if (!activeFieldId || !fields.some((field) => field.id === activeFieldId)) {
      setError('Elegí un campo antes de crear un lote.')
      return
    }
    const name = newLotName.trim()
    if (!name) {
      setError('Ingresá el nombre del lote.')
      return
    }

    if (!newLotCereal) {
      setError('Elegí el cereal del lote.')
      return
    }

    setBusy('lot')
    setError('')
    setNotice('')
    try {
      const lotId = await createLotInRepository(
        client,
        activeFieldId,
        name,
        newLotCereal,
      )
      setNewLotName('')
      setNewLotCereal('')
      await refresh()
      setActiveLotId(lotId)
      setTab('nuevo')
      setNotice(`Lote “${name}” creado. Ahora abrí el primer destino.`)
    } catch (createError) {
      setError(mensajeDeError(createError))
    } finally {
      setBusy('')
    }
  }, [activeFieldId, client, fields, newLotCereal, newLotName, refresh, setTab])

  const selectLot = useCallback(
    (lotId: string) => {
      const lot = lots.find((item) => item.id === lotId)
      if (lot) setActiveFieldId(lot.campoId)
      setActiveLotId(lotId)
    },
    [lots],
  )

  const create = useCallback(
    async (
      type: TipoDestino,
      name: string,
      capacityKg: string,
      humidity: string,
    ) => {
      if (!client || !userId || !groupId) return
      const destinationLabel = type === 'camion' ? normalizarPatente(name) : name.trim()
      if (type === 'camion' && !esPatenteValida(destinationLabel)) {
        setError('La patente tiene que tener entre 4 y 10 letras o números, sin espacios.')
        return
      }
      if (!activeLotId) {
        setError('Elegí un lote antes de abrir un destino.')
        return
      }
      const capacity = type === 'camion' ? Number(capacityKg.replace(',', '.')) : null
      const initialHumidity = type === 'camion' ? null : leerHumedad(humidity)
      if (type === 'camion' && (!Number.isFinite(capacity) || (capacity ?? 0) <= 0)) {
        setError('Ingresá un límite de kilos mayor a cero para el camión.')
        return
      }
      if (type !== 'camion' && initialHumidity === null) {
        setError(ERROR_HUMEDAD)
        return
      }

      setBusy('destination')
      setError('')
      setNotice('')
      try {
        await createDestinationInRepository(
          client,
          groupId,
          userId,
          activeLotId,
          type,
          destinationLabel,
          capacity,
          initialHumidity,
        )
        setDestinationName('')
        setTruckCapacity('')
        setOpeningHumidity('')
        setTab('activos')
        setNotice('Destino abierto. Ya podés cargar kilos.')
        await refresh()
      } catch (createError) {
        setError(mensajeDeError(createError))
      } finally {
        setBusy('')
      }
    },
    [activeLotId, client, groupId, refresh, setTab, userId],
  )

  const editLot = useCallback(
    async (lot: Lote, name: string) => {
      if (!client) return
      const trimmedName = name.trim()
      if (!trimmedName) {
        setError('Ingresá el nombre del lote.')
        return
      }
      setBusy(lot.id)
      setError('')
      try {
        await updateLotInRepository(client, lot.id, trimmedName)
        setNotice('Lote actualizado. El cambio quedó registrado.')
        await refresh()
      } catch (editError) {
        setError(mensajeDeError(editError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const updateLotDetails = useCallback(
    async (lot: Lote, changes: CambiosLote) => {
      if (!client) return
      const pending: CambiosLote = {}
      if (changes.cereal && changes.cereal !== lot.cereal) pending.cereal = changes.cereal
      if (changes.hectareas !== undefined && changes.hectareas !== lot.hectareas) {
        if (changes.hectareas !== null && !(changes.hectareas > 0)) {
          setError('Las hectáreas tienen que ser un número mayor a cero.')
          return
        }
        pending.hectareas = changes.hectareas
      }
      if (Object.keys(pending).length === 0) return
      setBusy(lot.id)
      setError('')
      try {
        await updateLotDetailsInRepository(client, lot.id, pending)
        setNotice('Lote actualizado. El cambio quedó registrado.')
        await refresh()
      } catch (editError) {
        setError(mensajeDeError(editError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const deleteLot = useCallback(
    async (lot: Lote) => {
      if (!client) return
      if (
        lots.filter(
          (item) => item.campoId === lot.campoId && item.eliminadoEn === null,
        ).length <= 1
      ) {
        setError('El campo debe conservar al menos un lote activo.')
        return
      }
      setBusy(lot.id)
      setError('')
      try {
        await softDeleteLotInRepository(client, lot.id)
        if (lot.id === activeLotId) {
          const replacement = lots.find(
            (item) => item.id !== lot.id && item.campoId === activeFieldId && item.eliminadoEn === null,
          )
          setActiveLotId(replacement?.id ?? '')
        }
        setNotice('Lote eliminado del selector. El historial queda conservado.')
        await refresh()
      } catch (deleteError) {
        setError(mensajeDeError(deleteError))
      } finally {
        setBusy('')
      }
    },
    [activeFieldId, activeLotId, client, lots, refresh],
  )

  const updateLoadOwner = useCallback(
    async (load: Descarga, ownerId: string | null) => {
      if (!client) return
      if (load.creadoPor === ownerId) return
      setBusy(load.id)
      setError('')
      try {
        await updateLoadAttribution(client, load.id, ownerId)
        setNotice('Responsable actualizado. El cambio quedó registrado.')
        await refresh()
      } catch (updateError) {
        setError(mensajeDeError(updateError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const add = useCallback(
    async (destinationId: string, rawKilos: string) => {
      if (!client || !userId) return
      if (!activeLotId) {
        setError('Elegí arriba de qué lote es esta descarga.')
        return
      }
      const destination = destinations.find((item) => item.id === destinationId)
      const allLots = [...lots, ...foreignLots]
      const destinationCereal = allLots.find((lot) => lot.id === destination?.loteId)?.cereal ?? null
      const loadCereal = allLots.find((lot) => lot.id === activeLotId)?.cereal ?? null
      if (destination && destinationCereal !== loadCereal) {
        setError('No se pueden mezclar cereales en un mismo destino. Elegí arriba un lote del mismo cereal.')
        return
      }
      const kilos = Number(rawKilos.replace(',', '.'))
      if (!Number.isFinite(kilos) || kilos <= 0) {
        setError('Ingresá una cantidad de kilos mayor a cero.')
        return
      }

      setBusy(destinationId)
      setError('')
      try {
        await addLoadToRepository(client, destinationId, userId, kilos, activeLotId)
        setLoadKilos((values) => ({ ...values, [destinationId]: '' }))
        setNotice('Descarga guardada.')
        await refresh()
      } catch (addError) {
        setError(mensajeDeError(addError))
      } finally {
        setBusy('')
      }
    },
    [activeLotId, client, destinations, foreignLots, lots, refresh, userId],
  )

  const close = useCallback(
    async (destination: Destino, rawHumidity: string) => {
      if (!client) return
      const humidity =
        destination.tipo === 'camion' ? null : leerHumedad(rawHumidity)
      if (destination.tipo !== 'camion' && humidity === null) {
        setError(ERROR_HUMEDAD)
        return
      }
      setBusy(destination.id)
      setError('')
      try {
        await closeDestinationInRepository(client, destination.id, humidity, groupId)
        setNotice('Destino cerrado y guardado en el historial.')
        await refresh()
      } catch (closeError) {
        setError(mensajeDeError(closeError))
      } finally {
        setBusy('')
      }
    },
    [client, groupId, refresh],
  )

  const editLoad = useCallback(
    async (load: Descarga, kilos: string, date: string) => {
      if (!client) return
      const kg = Number(kilos.replace(',', '.'))
      const parsedDate = new Date(date)
      if (!Number.isFinite(kg) || kg <= 0) {
        setError('Ingresá una cantidad de kilos mayor a cero.')
        return
      }
      if (!date || Number.isNaN(parsedDate.getTime())) {
        setError('Ingresá una fecha y hora válidas.')
        return
      }
      setBusy(load.id)
      setError('')
      try {
        await updateLoadInRepository(client, load.id, kg, parsedDate)
        setNotice('Descarga actualizada. El cambio quedó registrado en el historial.')
        await refresh()
      } catch (editError) {
        setError(mensajeDeError(editError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const deleteLoad = useCallback(
    async (load: Descarga) => {
      if (!client) return
      setBusy(load.id)
      setError('')
      try {
        await softDeleteLoadInRepository(client, load.id)
        setNotice('Descarga eliminada del historial; el movimiento quedó guardado.')
        await refresh()
      } catch (deleteError) {
        setError(mensajeDeError(deleteError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const editDestination = useCallback(
    async (
      destination: Destino,
      changes: Parameters<typeof updateDestinationInRepository>[2],
    ) => {
      if (!client) return
      setBusy(destination.id)
      setError('')
      try {
        await updateDestinationInRepository(client, destination.id, changes)
        setNotice('Destino actualizado. Los cambios quedaron registrados.')
        await refresh()
      } catch (editError) {
        setError(mensajeDeError(editError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const deleteDestination = useCallback(
    async (destination: Destino) => {
      if (!client) return
      setBusy(destination.id)
      setError('')
      try {
        await softDeleteDestinationInRepository(client, destination.id)
        setNotice('Destino eliminado del trabajo; el movimiento quedó guardado.')
        await refresh()
      } catch (deleteError) {
        setError(mensajeDeError(deleteError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const setPinned = useCallback(
    async (destination: Destino, pinned: boolean) => {
      if (!client) return
      setBusy(destination.id)
      setError('')
      try {
        await setDestinationPinnedInRepository(client, destination.id, pinned)
        setNotice(
          pinned
            ? 'Destino fijado: ahora aparece en todos tus trabajos.'
            : 'El destino ya no aparece en tus otros trabajos.',
        )
        await refresh()
      } catch (pinError) {
        setError(mensajeDeError(pinError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const reopenDestination = useCallback(
    async (destination: Destino, openingHumidity: number | null) => {
      if (!client) return
      setBusy(destination.id)
      setError('')
      try {
        await reopenDestinationInRepository(client, destination.id, openingHumidity)
        await refresh()
        setTab('activos')
        setNotice('Destino reactivado: ya aparece en Activos como un destino nuevo.')
      } catch (reopenError) {
        setError(mensajeDeError(reopenError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh, setTab],
  )

  const restoreDestination = useCallback(
    async (destination: Destino) => {
      if (!client) return
      setBusy(destination.id)
      setError('')
      try {
        await restoreDestinationInRepository(client, destination.id)
        setNotice('Destino restaurado.')
        await refresh()
      } catch (restoreError) {
        setError(mensajeDeError(restoreError))
      } finally {
        setBusy('')
      }
    },
    [client, refresh],
  )

  const loadsByDestination = useMemo(() => {
    const byDestination = new Map<string, Descarga[]>()
    for (const load of loads) {
      const destinationLoads = byDestination.get(load.destinoId) ?? []
      destinationLoads.push(load)
      byDestination.set(load.destinoId, destinationLoads)
    }
    return byDestination
  }, [loads])

  const lotsById = useMemo(
    () => new Map([...foreignLots, ...lots].map((lot) => [lot.id, lot])),
    [foreignLots, lots],
  )
  const fieldsById = useMemo(
    () => new Map([...foreignFields, ...fields].map((field) => [field.id, field])),
    [fields, foreignFields],
  )
  const ownLotIds = useMemo(() => new Set(lots.map((lot) => lot.id)), [lots])
  const deletedDestinationIds = useMemo(
    () =>
      new Set(
        destinations
          .filter((destination) => destination.eliminadoEn !== null)
          .map((destination) => destination.id),
      ),
    [destinations],
  )

  return {
    destinations,
    loads,
    fields,
    lots,
    workMembers,
    lotsById,
    fieldsById,
    setPinned,
    audits,
    profileNames,
    loadsByDestination,
    // Solo cuentan los kilos de los lotes de este trabajo y de los destinos que
    // están en el historial: los destinos eliminados no suman.
    totalKilos: loads
      .filter(
        (load) =>
          ownLotIds.has(load.loteId) && !deletedDestinationIds.has(load.destinoId),
      )
      .reduce((total, load) => total + load.kilos, 0),
    // Los destinos de otros trabajos aparecen activos solo si están fijados.
    activeDestinations: destinations.filter(
      (destination) =>
        destination.estado === 'activo' &&
        destination.eliminadoEn === null &&
        (destination.trabajoId === groupId || destination.fijado),
    ),
    closedDestinations: destinations.filter(
      (destination) =>
        destination.estado === 'cerrado' && destination.eliminadoEn === null,
    ),
    deletedDestinations: destinations.filter(
      (destination) => destination.eliminadoEn !== null && destination.trabajoId === groupId,
    ),
    activeLots: lots.filter((lot) => lot.eliminadoEn === null),
    tab,
    setTab,
    activeLotId,
    setActiveLotId,
    activeFieldId,
    newLotName,
    setNewLotName,
    newLotCereal,
    setNewLotCereal,
    destinationType,
    setDestinationType,
    destinationName,
    setDestinationName,
    truckCapacity,
    setTruckCapacity,
    openingHumidity,
    setOpeningHumidity,
    closingHumidity,
    setClosingHumidity,
    loadKilos,
    setLoadKilos,
    expandedHistory,
    setExpandedHistory,
    busy,
    loading,
    error,
    setError,
    notice,
    setNotice,
    live,
    createLot,
    editLot,
    selectLot,
    updateLotDetails,
    deleteLot,
    create,
    add,
    close,
    editLoad,
    updateLoadOwner,
    deleteLoad,
    editDestination,
    deleteDestination,
    restoreDestination,
    reopenDestination,
  }
}
