import type { FormEvent } from 'react'
import { Aviso } from '@/shared/ui/Aviso'
import { Boton } from '@/shared/ui/Boton'
import { EncabezadoDestino } from './EncabezadoDestino'
import type { Destino, Descarga } from '../tipos'
import { formatearKilos } from '@/shared/utils/formato'
import {
  formatearEntradaHumedad,
  ERROR_HUMEDAD,
  PATRON_HUMEDAD,
  formatearHumedad,
  leerHumedad,
} from '@/shared/utils/humedad'
import { RecuadroDestino } from './RecuadroDestino'
import { unirClases } from '@/shared/utils/unirClases'
import estilos from './TarjetaDestino.module.css'

type PropsTarjetaDestino = {
  destino: Destino
  ubicacion: string
  /** Si el destino es de otro trabajo (fijado), de cuál. */
  origen?: string
  /** Fijar o soltar el destino entre los trabajos del carrero. */
  fijacion?: { fijado: boolean; alAlternar: () => void }
  loteDeCarga: string
  cerealMezclado: string
  registros: Descarga[]
  esCarrero: boolean
  ocupado: boolean
  kilos: string
  humedadCierre: string
  alCambiarKilos: (valor: string) => void
  alCambiarHumedadCierre: (valor: string) => void
  alAgregarDescarga: (kilos: string) => void
  alCerrar: (humedad: string) => void
  alEliminar: () => void
  /** Kilos de descargas ajenas que suman a este destino. */
  kilosExtra?: number
}

export function TarjetaDestino({
  destino,
  ubicacion,
  origen,
  fijacion,
  loteDeCarga,
  cerealMezclado,
  registros,
  esCarrero,
  ocupado,
  kilos,
  humedadCierre,
  alCambiarKilos,
  alCambiarHumedadCierre,
  alAgregarDescarga,
  alCerrar,
  alEliminar,
  kilosExtra = 0,
}: PropsTarjetaDestino) {
  const total = registros.reduce((suma, registro) => suma + registro.kilos, 0) + kilosExtra
  const estaVacio = registros.length === 0 && kilosExtra === 0
  const limiteAlcanzado =
    destino.capacidadKilos !== null && total >= destino.capacidadKilos

  function manejarAgregarDescarga(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    alAgregarDescarga(kilos)
  }

  function manejarCerrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    alCerrar(humedadCierre)
  }

  return (
    <RecuadroDestino>
      <EncabezadoDestino
        destino={destino}
        registros={registros}
        kilosExtra={kilosExtra}
        compacto={esCarrero}
        accion={
          fijacion && (
            <button
              className={unirClases(estilos.fijar, fijacion.fijado && estilos.fijado)}
              type="button"
              disabled={ocupado}
              aria-pressed={fijacion.fijado}
              title={fijacion.fijado ? 'Quitar de mis otros trabajos' : 'Fijar en todos mis trabajos'}
              onClick={fijacion.alAlternar}
            >
              <IconoFijar />
              <span>{fijacion.fijado ? 'Fijado' : 'Fijar'}</span>
            </button>
          )
        }
      />
      {/* El carrero ve lo justo para cargar; el detalle queda en las otras pestañas. */}
      {!esCarrero && <p className={estilos.lote}>{ubicacion}</p>}
      {!esCarrero && origen && <p className={estilos.origen}>{origen}</p>}
      {esCarrero && (
        <>
          <form className={estilos.carga} onSubmit={manejarAgregarDescarga}>
            <label>
              Kilos de esta descarga{loteDeCarga ? ` · ${loteDeCarga}` : ''}
              <input
                inputMode="decimal"
                min="0.01"
                placeholder="Ej.: 12500"
                required
                step="0.01"
                type="number"
                value={kilos}
                onChange={(evento) => alCambiarKilos(evento.target.value)}
              />
            </label>
            {cerealMezclado && (
              <Aviso variante="error" className={estilos.advertencia}>
                {cerealMezclado}
              </Aviso>
            )}
            <Boton
              variante="primaria" tamano="grande"
              disabled={ocupado || Boolean(cerealMezclado)}
            >
              {ocupado ? 'Guardando…' : 'Guardar descarga'}
            </Boton>
          </form>
        </>
      )}
      {destino.tipo === 'camion' && (
        <ResumenCapacidad destino={destino} total={total} />
      )}
      {esCarrero && estaVacio && (
        <Boton
          variante="peligro" tamano="grande" className={estilos.eliminarVacio}
          type="button"
          disabled={ocupado}
          onClick={alEliminar}
        >
          Eliminar {destino.tipo === 'camion' ? 'camión' : 'destino'} (no
          tiene descargas)
        </Boton>
      )}
      {esCarrero && !estaVacio && destino.tipo !== 'camion' && (
        <form className={estilos.cierreConHumedad} onSubmit={manejarCerrar}>
          <label>
            Humedad de cierre (%)
            <input
              autoComplete="off"
              inputMode="decimal"
              maxLength={4}
              pattern={PATRON_HUMEDAD}
              placeholder="Ej.: 13.2"
              required
              title={ERROR_HUMEDAD}
              type="text"
              value={humedadCierre}
              onChange={(evento) => alCambiarHumedadCierre(formatearEntradaHumedad(evento.target.value))}
            />
          </label>
          <Boton
            variante="peligro"
            type="submit"
            disabled={ocupado || leerHumedad(humedadCierre) === null}
          >
            Cerrar silo con humedad
          </Boton>
        </form>
      )}
      {/* Se puede eliminar cualquier destino en cualquier momento, tenga o no descargas. */}
      {esCarrero && !estaVacio && (
        <div className={estilos.acciones}>
          {destino.tipo === 'camion' && (
            <Boton
              variante={limiteAlcanzado ? 'peligro' : 'enlace'}
              tamano={limiteAlcanzado ? 'grande' : undefined}
              className={unirClases(estilos.cerrar, limiteAlcanzado && estilos.urgente)}
              type="button"
              disabled={ocupado}
              onClick={() => alCerrar('')}
            >
              Cerrar camión
            </Boton>
          )}
          <Boton
            variante="enlacePeligro"
            className={estilos.eliminar}
            type="button"
            disabled={ocupado}
            onClick={alEliminar}
          >
            Eliminar {destino.tipo === 'camion' ? 'camión' : 'destino'}
          </Boton>
        </div>
      )}
    </RecuadroDestino>
  )
}

function IconoFijar() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M15 3a1 1 0 0 1 .7 1.7L14.4 6l2.3 4.6 1.6.4a1 1 0 0 1 .5 1.7L15.4 16l3.3 3.3a1 1 0 0 1-1.4 1.4L14 17.4l-3.3 3.4a1 1 0 0 1-1.7-.5l-.4-1.6L4 16.4a1 1 0 0 1-.2-1.7l.1-.1L8 10.5 12.3 4.3A1 1 0 0 1 13 4z"
      />
    </svg>
  )
}

export function ResumenCapacidad({
  destino,
  total,
}: {
  destino: Destino
  total: number
}) {
  if (destino.capacidadKilos === null) {
    return <p className={estilos.limite}>No hay un límite configurado.</p>
  }

  const diferencia = total - destino.capacidadKilos
  const estado = diferencia < 0 ? estilos.faltan : diferencia > 0 ? estilos.excedido : estilos.justo
  const etiqueta =
    diferencia < 0
      ? `Faltan ${formatearKilos(Math.abs(diferencia))} kg para el límite`
      : diferencia > 0
        ? `Se pasó ${formatearKilos(diferencia)} kg del límite`
        : 'Llegó justo al límite'

  return (
    <p className={unirClases(estilos.limite, estado)}>
      Límite: {formatearKilos(destino.capacidadKilos)} kg · {etiqueta}
    </p>
  )
}

export function ResumenHumedad({ destino }: { destino: Destino }) {
  // El promedio usa todas las lecturas: las de etapas anteriores (cuando el
  // destino se reactivó) y las actuales.
  const anteriores = destino.historialHumedad ?? []
  const lecturas = [
    ...anteriores.flatMap((etapa) => [etapa.inicial, etapa.cierre]),
    destino.humedadInicial,
    destino.humedadCierre,
  ].filter((valor): valor is number => valor !== null)
  const promedio =
    destino.humedadCierre !== null && lecturas.length > 0
      ? lecturas.reduce((suma, valor) => suma + valor, 0) / lecturas.length
      : null

  return (
    <dl className={estilos.humedad}>
      <div>
        <dt>Humedad inicial</dt>
        <dd>
          {destino.humedadInicial === null
            ? 'Sin dato'
            : formatearHumedad(destino.humedadInicial)}
          {destino.humedadInicialEn
            ? ` · ${new Date(destino.humedadInicialEn).toLocaleString('es-AR')}`
            : ''}
        </dd>
      </div>
      <div>
        <dt>Humedad de cierre</dt>
        <dd>
          {destino.humedadCierre === null
            ? 'Pendiente'
            : formatearHumedad(destino.humedadCierre)}
          {destino.humedadCierreEn
            ? ` · ${new Date(destino.humedadCierreEn).toLocaleString('es-AR')}`
            : ''}
        </dd>
      </div>
      {anteriores.map((etapa, indice) => (
        <div key={indice}>
          <dt>Etapa anterior {indice + 1}</dt>
          <dd>
            {etapa.inicial === null ? 'Sin dato' : formatearHumedad(etapa.inicial)} →{' '}
            {etapa.cierre === null ? 'Sin cierre' : formatearHumedad(etapa.cierre)}
          </dd>
        </div>
      ))}
      <div>
        <dt>Promedio</dt>
        <dd>{promedio === null ? 'Pendiente' : formatearHumedad(promedio)}</dd>
      </div>
    </dl>
  )
}
