import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { Panel } from '@/shared/ui/Panel'
import { opcionesCereal } from '../tipos'
import type { Destino, Lote, CambiosLote } from '../tipos'
import { GestionLotes } from './GestionLotes'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import { unirClases } from '@/shared/utils/unirClases'
import estilos from './GestionLotesDelCampo.module.css'

type PropsGestionLotesDelCampo = {
  lotes: Lote[]
  destinos: Destino[]
  loteActivoId: string
  nombreLoteNuevo: string
  cerealLoteNuevo: string
  ocupado: string
  alCambiarNombreLoteNuevo: (valor: string) => void
  alCambiarCerealLoteNuevo: (valor: string) => void
  alCrearLote: () => void
  alRenombrarLote: (lote: Lote, nombre: string) => void
  alActualizarLote: (lote: Lote, cambios: CambiosLote) => void
  alEliminarLote: (lote: Lote) => void
}

export function GestionLotesDelCampo(props: PropsGestionLotesDelCampo) {
  const lotes = props.lotes.filter((lote) => lote.eliminadoEn === null)
  const [abierto, establecerAbierto] = useState(!props.loteActivoId)
  const loteAnteriorId = useRef(props.loteActivoId)
  const [agregarAbierto, establecerAgregarAbierto] = useState(false)
  const cantidadLotes = lotes.length
  const cantidadLotesAnterior = useRef(cantidadLotes)

  useEffect(() => {
    if (cantidadLotes > cantidadLotesAnterior.current) establecerAgregarAbierto(false)
    cantidadLotesAnterior.current = cantidadLotes
  }, [cantidadLotes])

  useEffect(() => {
    if (!loteAnteriorId.current && props.loteActivoId) establecerAbierto(false)
    if (!props.loteActivoId) establecerAbierto(true)
    loteAnteriorId.current = props.loteActivoId
  }, [props.loteActivoId])

  function enviarLote(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    props.alCrearLote()
  }

  const formularioLote = (etiqueta: string) => (
    <form className={unirClases(estilos.crear, estilos.crearLote)} onSubmit={enviarLote}>
      <label>
        {etiqueta}
        <input
          maxLength={120}
          placeholder="Ej.: Lote 1"
          required
          value={props.nombreLoteNuevo}
          onChange={(evento) => props.alCambiarNombreLoteNuevo(evento.target.value)}
        />
      </label>
      <label>
        Cereal del lote
        <select
          required
          value={props.cerealLoteNuevo}
          onChange={(evento) => props.alCambiarCerealLoteNuevo(evento.target.value)}
        >
          <option value="">Elegí un cereal</option>
          {opcionesCereal.map((cereal) => (
            <option key={cereal} value={cereal}>{cereal}</option>
          ))}
        </select>
      </label>
      <Boton
        variante="primaria"
        type="submit"
        disabled={props.ocupado === 'lot'}
      >
        {props.ocupado === 'lot' ? 'Creando…' : 'Crear lote'}
      </Boton>
    </form>
  )

  const resumen = lotes.length > 0 ? `Lotes del campo (${lotes.length})` : 'Creá el primer lote'

  return (
    <Panel
      como="details"
      className={estilos.estructura}
      open={abierto}
      onToggle={(evento) => establecerAbierto(evento.currentTarget.open)}
    >
      <summary>{resumen}</summary>
      <div className={estilos.contenido}>
        {lotes.length === 0 && (
          <>
            <TextoSuave>
              Para abrir un destino primero necesitás un lote. Poné su nombre y qué
              cereal tiene.
            </TextoSuave>
            {formularioLote('Nombre del lote')}
          </>
        )}

        {lotes.length > 0 && (
          <>
            <details
              className={estilos.otroLote}
              open={agregarAbierto}
              onToggle={(evento) => establecerAgregarAbierto(evento.currentTarget.open)}
            >
              <summary>Agregar otro lote</summary>
              {formularioLote('Nombre del lote')}
            </details>
            <GestionLotes
              className={estilos.administracion}
              lotes={lotes}
              destinos={props.destinos}
              ocupado={props.ocupado}
              alRenombrar={props.alRenombrarLote}
              alActualizar={props.alActualizarLote}
              alEliminar={props.alEliminarLote}
            />
          </>
        )}
      </div>
    </Panel>
  )
}
