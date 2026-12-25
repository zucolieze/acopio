import { useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import type { CambiosLote, DatosDescargaAjena, Descarga, DescargaAjena, Destino, Lote } from '../tipos'
import { FilaAcciones } from './FilaAcciones'
import { FormularioDescargaAjena } from './FormularioDescargaAjena'
import estilos from './ResumenLotes.module.css'

type PropsResumenLotes = {
  lotes: Lote[]
  destinos: Destino[]
  descargasPorDestino: Map<string, Descarga[]>
  puedeEditarHectareas: boolean
  ocupado: string
  alActualizarLote: (lote: Lote, cambios: CambiosLote) => void
  /** Descargas ajenas del trabajo (las carga el observador). */
  descargasAjenas: DescargaAjena[]
  alGuardarDescargaAjena: (existente: DescargaAjena | null, datos: DatosDescargaAjena) => Promise<boolean>
  alEliminarDescargaAjena: (descargaAjena: DescargaAjena) => void
  /** Campo (trabajo) al que pertenecen los lotes. */
  nombreCampo: string
  nombresDestinos: Map<string, string>
  nombresPerfiles: Record<string, string>
}

type ItemLote = {
  lote: Lote
  destinos: number
  descargas: Descarga[]
  descargasAjenas: DescargaAjena[]
  kilos: number
}

// Agrupa las descargas por el lote del que vienen (un mismo destino puede tener
// descargas de varios lotes) y calcula el rendimiento si el lote tiene hectáreas.
// Las descargas ajenas siempre suman al lote.
export function ResumenLotes({
  lotes,
  destinos,
  descargasPorDestino,
  puedeEditarHectareas,
  ocupado,
  alActualizarLote,
  descargasAjenas,
  alGuardarDescargaAjena,
  alEliminarDescargaAjena,
  nombreCampo,
  nombresDestinos,
  nombresPerfiles,
}: PropsResumenLotes) {
  const descargas = destinos.flatMap(
    (destino) => descargasPorDestino.get(destino.id) ?? [],
  )
  const filas: ItemLote[] = lotes
    .map((lote) => {
      const descargasLote = descargas.filter((descarga) => descarga.loteId === lote.id)
      const ajenasLote = descargasAjenas.filter((descargaAjena) => descargaAjena.loteId === lote.id)
      const idsDestinos = new Set(descargasLote.map((descarga) => descarga.destinoId))
      for (const destino of destinos) {
        if (destino.loteId === lote.id) idsDestinos.add(destino.id)
      }
      for (const descargaAjena of ajenasLote) {
        if (descargaAjena.destinoId && descargaAjena.sumaAlDestino) idsDestinos.add(descargaAjena.destinoId)
      }
      return {
        lote,
        destinos: idsDestinos.size,
        descargas: descargasLote,
        descargasAjenas: ajenasLote,
        kilos:
          descargasLote.reduce((suma, descarga) => suma + descarga.kilos, 0) +
          ajenasLote.reduce((suma, descargaAjena) => suma + descargaAjena.kilos, 0),
      }
    })
    .filter(
      (fila) =>
        fila.lote.eliminadoEn === null || fila.descargas.length > 0 || fila.descargasAjenas.length > 0,
    )

  if (filas.length === 0) {
    return <TextoSuave chico>Todavía no hay lotes en este trabajo.</TextoSuave>
  }

  const porCereal = new Map<string, number>()
  for (const fila of filas) {
    const cereal = fila.lote.cereal ?? 'Sin cereal'
    porCereal.set(cereal, (porCereal.get(cereal) ?? 0) + fila.kilos)
  }

  // Destinos a los que se puede asignar una descarga ajena de cada lote: los de
  // este trabajo (activos o cerrados) con el mismo cereal.
  const lotesPorId = new Map(lotes.map((lote) => [lote.id, lote]))
  function opcionesDestino(lote: Lote) {
    return destinos.filter((destino) => {
      const loteDestino = lotesPorId.get(destino.loteId)
      return (
        loteDestino !== undefined &&
        destino.eliminadoEn === null &&
        (loteDestino.cereal ?? '') === (lote.cereal ?? '')
      )
    })
  }

  return (
    <section className={estilos.resumen} aria-labelledby="lot-summary-title">
      <h2 id="lot-summary-title">Campo: {nombreCampo}</h2>
      <ul className={estilos.lista}>
        {filas.map((fila) => (
          <ItemResumenLote
            key={fila.lote.id}
            fila={fila}
            puedeEditarHectareas={puedeEditarHectareas}
            ocupado={ocupado}
            alActualizarLote={alActualizarLote}
            opcionesDestino={opcionesDestino(fila.lote)}
            alGuardarDescargaAjena={alGuardarDescargaAjena}
            alEliminarDescargaAjena={alEliminarDescargaAjena}
            nombresDestinos={nombresDestinos}
            nombresPerfiles={nombresPerfiles}
          />
        ))}
      </ul>
      <p className={estilos.totales}>
        Total por cereal:{' '}
        {[...porCereal.entries()]
          .map(([cereal, kilos]) => `${cereal} ${formatearKilos(kilos)} kg`)
          .join(' · ')}
      </p>
    </section>
  )
}

function ItemResumenLote({
  fila,
  puedeEditarHectareas,
  ocupado,
  alActualizarLote,
  opcionesDestino,
  alGuardarDescargaAjena,
  alEliminarDescargaAjena,
  nombresDestinos,
  nombresPerfiles,
}: {
  fila: ItemLote
  puedeEditarHectareas: boolean
  ocupado: string
  alActualizarLote: PropsResumenLotes['alActualizarLote']
  opcionesDestino: Destino[]
  alGuardarDescargaAjena: PropsResumenLotes['alGuardarDescargaAjena']
  alEliminarDescargaAjena: PropsResumenLotes['alEliminarDescargaAjena']
  nombresDestinos: Map<string, string>
  nombresPerfiles: Record<string, string>
}) {
  const [editando, establecerEditando] = useState(false)
  const [hectareas, establecerHectareas] = useState(
    fila.lote.hectareas === null ? '' : String(fila.lote.hectareas),
  )
  // null: cerrado; 'nueva': sumando una descarga ajena; id: corrigiendo esa descarga ajena
  const [formularioAjena, establecerFormularioAjena] = useState<string | null>(null)
  const loteOcupado = ocupado === fila.lote.id
  const kilosPorHectarea = fila.lote.hectareas ? fila.kilos / fila.lote.hectareas : null
  const cantidadDescargas = fila.descargas.length + fila.descargasAjenas.length

  return (
    <li className={estilos.item}>
      <div className={estilos.encabezado}>
        <span>
          Lote: <strong>{fila.lote.nombre}</strong>
          {fila.lote.eliminadoEn ? ' (eliminado)' : ''}
        </span>
        <span className={estilos.cereal}>{fila.lote.cereal ?? 'Sin cereal'}</span>
      </div>
      <dl className={estilos.datos}>
        <div>
          <dt>Kilos</dt>
          <dd>{formatearKilos(fila.kilos)} kg</dd>
        </div>
        <div>
          <dt>Destinos</dt>
          <dd>{fila.destinos}</dd>
        </div>
        <div>
          <dt>Descargas</dt>
          <dd>{cantidadDescargas}</dd>
        </div>
        <div>
          <dt>Rendimiento</dt>
          <dd>
            {kilosPorHectarea === null
              ? 'Faltan las hectáreas'
              : `${formatearKilos(kilosPorHectarea)} kg/ha · ${(kilosPorHectarea / 100).toFixed(1)} qq/ha`}
          </dd>
        </div>
      </dl>
      {cantidadDescargas > 0 && (
        <details className={estilos.descargas}>
          <summary>Ver descargas ({cantidadDescargas})</summary>
          <ul>
            {fila.descargas.map((descarga) => (
              <li key={descarga.id}>
                <span>
                  {formatearFecha(descarga.fecha)} · {nombresDestinos.get(descarga.destinoId) ?? 'Destino'}
                  {descarga.creadoPor ? ` · ${nombresPerfiles[descarga.creadoPor] ?? 'Sin nombre'}` : ''}
                </span>
                <strong>{formatearKilos(descarga.kilos)} kg</strong>
              </li>
            ))}
            {fila.descargasAjenas.map((descargaAjena) =>
              formularioAjena === descargaAjena.id ? (
                <li key={descargaAjena.id}>
                  <FormularioDescargaAjena
                    lote={fila.lote}
                    existente={descargaAjena}
                    opcionesDestino={opcionesDestino}
                    ocupado={ocupado === descargaAjena.id}
                    alGuardar={alGuardarDescargaAjena}
                    alCerrar={() => establecerFormularioAjena(null)}
                  />
                </li>
              ) : (
                <li key={descargaAjena.id}>
                  <span>
                    <span className={estilos.ajena}>Ajena</span>
                    {' · '}
                    {formatearFecha(descargaAjena.fecha)}
                    {descargaAjena.duenio ? ` · ${descargaAjena.duenio}` : ''}
                    {descargaAjena.destinoId
                      ? ` · ${nombresDestinos.get(descargaAjena.destinoId) ?? 'Destino'}${
                          descargaAjena.sumaAlDestino ? '' : ' (solo suma al lote)'
                        }`
                      : ' · Sin destino'}
                    {puedeEditarHectareas && (
                      <span className={estilos.accionesAjena}>
                        <Boton
                          variante="enlace"
                          type="button"
                          disabled={ocupado === descargaAjena.id}
                          onClick={() => establecerFormularioAjena(descargaAjena.id)}
                        >
                          Editar
                        </Boton>
                        <Boton
                          variante="enlacePeligro"
                          type="button"
                          disabled={ocupado === descargaAjena.id}
                          onClick={() => alEliminarDescargaAjena(descargaAjena)}
                        >
                          Eliminar
                        </Boton>
                      </span>
                    )}
                  </span>
                  <strong>{formatearKilos(descargaAjena.kilos)} kg</strong>
                </li>
              ),
            )}
          </ul>
        </details>
      )}
      {puedeEditarHectareas && !editando && formularioAjena !== 'nueva' && (
        <FilaAcciones>
          <Boton
            variante="enlace" className={estilos.editar}
            type="button"
            disabled={loteOcupado}
            onClick={() => {
              establecerHectareas(fila.lote.hectareas === null ? '' : String(fila.lote.hectareas))
              establecerEditando(true)
            }}
          >
            {fila.lote.hectareas ? `Hectáreas: ${fila.lote.hectareas} · Cambiar` : 'Cargar hectáreas'}
          </Boton>
          <Boton
            variante="enlace" className={estilos.editar}
            type="button"
            disabled={loteOcupado}
            onClick={() => establecerFormularioAjena('nueva')}
          >
            Sumar descargas ajenas
          </Boton>
        </FilaAcciones>
      )}
      {puedeEditarHectareas && formularioAjena === 'nueva' && (
        <FormularioDescargaAjena
          lote={fila.lote}
          existente={null}
          opcionesDestino={opcionesDestino}
          ocupado={loteOcupado}
          alGuardar={alGuardarDescargaAjena}
          alCerrar={() => establecerFormularioAjena(null)}
        />
      )}
      {puedeEditarHectareas && editando && (
        <form
          className={estilos.formulario}
          onSubmit={(evento) => {
            evento.preventDefault()
            const valor = hectareas.trim() ? Number(hectareas.replace(',', '.')) : null
            alActualizarLote(fila.lote, { hectareas: valor })
            establecerEditando(false)
          }}
        >
          <label>
            Hectáreas del lote
            <input
              inputMode="decimal"
              min="0.01"
              placeholder="Ej.: 45"
              step="0.01"
              type="number"
              value={hectareas}
              onChange={(evento) => establecerHectareas(evento.target.value)}
            />
          </label>
          <Boton variante="secundaria" tamano="chico" type="submit" disabled={loteOcupado}>
            Guardar
          </Boton>
          <Boton variante="enlace" type="button" onClick={() => establecerEditando(false)}>
            Cancelar
          </Boton>
        </form>
      )}
    </li>
  )
}
