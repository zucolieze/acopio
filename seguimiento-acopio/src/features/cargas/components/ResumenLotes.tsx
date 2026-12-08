import { useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import type { Destino, Descarga, Lote, CambiosLote } from '../tipos'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './ResumenLotes.module.css'

type PropsResumenLotes = {
  lotes: Lote[]
  destinos: Destino[]
  descargasPorDestino: Map<string, Descarga[]>
  puedeEditarHectareas: boolean
  ocupado: string
  alActualizarLote: (lote: Lote, cambios: CambiosLote) => void
  /** Campo (trabajo) al que pertenecen los lotes. */
  nombreCampo: string
  nombresDestinos: Map<string, string>
  nombresPerfiles: Record<string, string>
}

type ItemLote = {
  lote: Lote
  destinos: number
  descargas: Descarga[]
  kilos: number
}

// Agrupa las descargas por el lote del que vienen (un mismo destino puede tener
// descargas de varios lotes) y calcula el rendimiento si el lote tiene hectáreas.
export function ResumenLotes({
  lotes,
  destinos,
  descargasPorDestino,
  puedeEditarHectareas,
  ocupado,
  alActualizarLote,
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
      const idsDestinos = new Set(descargasLote.map((descarga) => descarga.destinoId))
      for (const destino of destinos) {
        if (destino.loteId === lote.id) idsDestinos.add(destino.id)
      }
      return {
        lote,
        destinos: idsDestinos.size,
        descargas: descargasLote,
        kilos: descargasLote.reduce((suma, descarga) => suma + descarga.kilos, 0),
      }
    })
    .filter((fila) => fila.lote.eliminadoEn === null || fila.descargas.length > 0)

  if (filas.length === 0) {
    return <TextoSuave chico>Todavía no hay lotes en este trabajo.</TextoSuave>
  }

  const porCereal = new Map<string, number>()
  for (const fila of filas) {
    const cereal = fila.lote.cereal ?? 'Sin cereal'
    porCereal.set(cereal, (porCereal.get(cereal) ?? 0) + fila.kilos)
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
            ocupado={ocupado === fila.lote.id}
            alActualizarLote={alActualizarLote}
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
  nombresDestinos,
  nombresPerfiles,
}: {
  fila: ItemLote
  puedeEditarHectareas: boolean
  ocupado: boolean
  alActualizarLote: PropsResumenLotes['alActualizarLote']
  nombresDestinos: Map<string, string>
  nombresPerfiles: Record<string, string>
}) {
  const [editando, establecerEditando] = useState(false)
  const [hectareas, establecerHectareas] = useState(
    fila.lote.hectareas === null ? '' : String(fila.lote.hectareas),
  )
  const kilosPorHectarea = fila.lote.hectareas ? fila.kilos / fila.lote.hectareas : null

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
          <dd>{fila.descargas.length}</dd>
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
      {fila.descargas.length > 0 && (
        <details className={estilos.descargas}>
          <summary>Ver descargas ({fila.descargas.length})</summary>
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
          </ul>
        </details>
      )}
      {puedeEditarHectareas && !editando && (
        <Boton
          variante="enlace" className={estilos.editar}
          type="button"
          disabled={ocupado}
          onClick={() => {
            establecerHectareas(fila.lote.hectareas === null ? '' : String(fila.lote.hectareas))
            establecerEditando(true)
          }}
        >
          {fila.lote.hectareas ? `Hectáreas: ${fila.lote.hectareas} · Cambiar` : 'Cargar hectáreas'}
        </Boton>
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
          <Boton variante="secundaria" tamano="chico" type="submit" disabled={ocupado}>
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
