import { useState } from 'react'
import type { FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import type { CambiosDestino, Destino, Lote } from '../tipos'
import type { TipoDestino } from '@/shared/types/dominio'
import { opcionesCereal, etiquetasDestino } from '../tipos'
import { esPatenteArgentina, normalizarPatente } from '@/shared/utils/patentes'
import {
  formatearEntradaHumedad,
  humedadAEntrada,
  ERROR_HUMEDAD,
  PATRON_HUMEDAD,
  leerHumedad,
} from '@/shared/utils/humedad'
import { FilaAcciones } from './FilaAcciones'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './GestionDestino.module.css'

type PropsGestionDestino = {
  destino: Destino
  lotes: Lote[]
  ocupado: boolean
  alGuardar: (cambios: CambiosDestino) => void
  alCambiarCerealLote: (lote: Lote, cereal: string) => void
  alEliminar: () => void
}

export function GestionDestino({
  destino,
  lotes,
  ocupado,
  alGuardar,
  alCambiarCerealLote,
  alEliminar,
}: PropsGestionDestino) {
  const [editando, establecerEditando] = useState(false)
  const [nombre, establecerNombre] = useState(destino.nombre)
  const [loteId, establecerLoteId] = useState(destino.loteId)
  const [cereal, establecerCereal] = useState(
    lotes.find((lote) => lote.id === destino.loteId)?.cereal ?? '',
  )
  const [tipo, establecerTipo] = useState<TipoDestino>(destino.tipo)
  const [capacidad, establecerCapacidad] = useState(
    destino.capacidadKilos === null ? '' : String(destino.capacidadKilos),
  )
  const [humedadInicial, establecerHumedadInicial] = useState(
    humedadAEntrada(destino.humedadInicial),
  )
  const [fechaHumedadInicial, establecerFechaHumedadInicial] = useState(
    destino.humedadInicialEn ? aValorLocal(destino.humedadInicialEn) : '',
  )
  const [humedadCierre, establecerHumedadCierre] = useState(
    humedadAEntrada(destino.humedadCierre),
  )
  const [fechaHumedadCierre, establecerFechaHumedadCierre] = useState(
    destino.humedadCierreEn ? aValorLocal(destino.humedadCierreEn) : '',
  )
  const [fechaCierre, establecerFechaCierre] = useState(
    destino.cerradoEn ? aValorLocal(destino.cerradoEn) : '',
  )

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (
      tipo === 'camion' &&
      nombre !== destino.nombre &&
      !esPatenteArgentina(nombre) &&
      !window.confirm(
        `La patente ${nombre} no tiene el formato argentino (ABC123 o AA123BB). ¿Es de otro país y la querés guardar así?`,
      )
    ) {
      return
    }
    const cambios: CambiosDestino = {
      loteId,
      tipo,
      nombre: nombre.trim(),
      capacidadKilos: tipo === 'camion' ? leerNumeroOpcional(capacidad) : null,
      humedadInicial:
        tipo === 'camion' ? null : leerHumedad(humedadInicial),
      humedadInicialEn:
        tipo === 'camion' || !fechaHumedadInicial ? null : new Date(fechaHumedadInicial),
      humedadCierre:
        tipo === 'camion' ? null : leerHumedad(humedadCierre),
      humedadCierreEn:
        tipo === 'camion' || !fechaHumedadCierre ? null : new Date(fechaHumedadCierre),
      cerradoEn: fechaCierre ? new Date(fechaCierre) : null,
    }
    alGuardar(cambios)
    const lote = lotes.find((elemento) => elemento.id === loteId)
    if (lote && cereal && cereal !== lote.cereal) alCambiarCerealLote(lote, cereal)
    establecerEditando(false)
  }

  return (
    <div className={estilos.gestion}>
      <FilaAcciones>
        <Boton
          variante="enlace"
          type="button"
          onClick={() => establecerEditando((actual) => !actual)}
          disabled={ocupado}
        >
          {editando ? 'Cancelar edición' : 'Editar destino'}
        </Boton>
        <Boton
          variante="enlacePeligro"
          type="button"
          onClick={alEliminar}
          disabled={ocupado || destino.eliminadoEn !== null}
        >
          Eliminar destino
        </Boton>
      </FilaAcciones>
      {editando && (
        <form className={estilos.edicion} onSubmit={manejarEnvio}>
          <label>
            {tipo === 'camion' ? 'Patente' : 'Nombre'}
            <input
              autoCapitalize={tipo === 'camion' ? 'characters' : undefined}
              maxLength={tipo === 'camion' ? 10 : 120}
              minLength={tipo === 'camion' ? 4 : undefined}
              required
              value={nombre}
              onChange={(evento) =>
                establecerNombre(
                  tipo === 'camion'
                    ? normalizarPatente(evento.target.value)
                    : evento.target.value,
                )
              }
            />
          </label>
          <label>
            Lote
            <select
              required
              value={loteId}
              onChange={(evento) => {
                establecerLoteId(evento.target.value)
                establecerCereal(lotes.find((lote) => lote.id === evento.target.value)?.cereal ?? '')
              }}
            >
              {lotes.map((lote) => (
                <option
                  key={lote.id}
                  value={lote.id}
                  disabled={lote.eliminadoEn !== null && lote.id !== destino.loteId}
                >
                  {lote.nombre}{lote.cereal ? ` · ${lote.cereal}` : ''}
                  {lote.eliminadoEn ? ' (eliminado)' : ''}
                </option>
              ))}
            </select>
          </label>
          <label>
            Cereal del lote
            <select value={cereal} onChange={(evento) => establecerCereal(evento.target.value)}>
              {!cereal && <option value="">Sin cereal</option>}
              {opcionesCereal.map((opcion) => (
                <option key={opcion} value={opcion}>{opcion}</option>
              ))}
            </select>
            <TextoSuave como="span" chico>
              Cambia el cereal de todo el lote. No se permite si quedaría mezclado en un destino.
            </TextoSuave>
          </label>
          <label>
            Tipo de destino
            <select
              value={tipo}
              onChange={(evento) => {
                const tipoSiguiente = evento.target.value as TipoDestino
                establecerTipo(tipoSiguiente)
                if (tipoSiguiente === 'camion') {
                  establecerNombre((actual) =>
                    normalizarPatente(actual),
                  )
                }
              }}
            >
              {(Object.keys(etiquetasDestino) as TipoDestino[]).map((valor) => (
                <option key={valor} value={valor}>{etiquetasDestino[valor]}</option>
              ))}
            </select>
          </label>
          {tipo === 'camion' ? (
            <label>
              Límite de carga (kg)
              <input
                inputMode="decimal"
                min="0.01"
                required
                step="0.01"
                type="number"
                value={capacidad}
                onChange={(evento) => establecerCapacidad(evento.target.value)}
              />
            </label>
          ) : (
            <>
              <label>
                Humedad inicial (%)
                <input
                  autoComplete="off"
                  inputMode="decimal"
                  maxLength={4}
                  pattern={PATRON_HUMEDAD}
                  placeholder="Ej.: 14.5"
                  required
                  title={ERROR_HUMEDAD}
                  type="text"
                  value={humedadInicial}
                  onChange={(evento) => establecerHumedadInicial(formatearEntradaHumedad(evento.target.value))}
                />
              </label>
              <label>
                Fecha y hora de humedad inicial
                <input
                  required
                  type="datetime-local"
                  value={fechaHumedadInicial}
                  onChange={(evento) => establecerFechaHumedadInicial(evento.target.value)}
                />
              </label>
              {destino.estado === 'cerrado' && (
                <>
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
                      onChange={(evento) => establecerHumedadCierre(formatearEntradaHumedad(evento.target.value))}
                    />
                  </label>
                  <label>
                    Fecha y hora de humedad de cierre
                    <input
                      required
                      type="datetime-local"
                      value={fechaHumedadCierre}
                      onChange={(evento) => establecerFechaHumedadCierre(evento.target.value)}
                    />
                  </label>
                </>
              )}
            </>
          )}
          {destino.estado === 'cerrado' && (
            <label>
              Fecha y hora de cierre
              <input
                required
                type="datetime-local"
                value={fechaCierre}
                onChange={(evento) => establecerFechaCierre(evento.target.value)}
              />
            </label>
          )}
          <Boton variante="secundaria" type="submit" disabled={ocupado}>
            Guardar cambios
          </Boton>
        </form>
      )}
    </div>
  )
}

function leerNumeroOpcional(valor: string) {
  if (!valor.trim()) return null
  const numero = Number(valor.replace(',', '.'))
  return Number.isFinite(numero) ? numero : null
}

function aValorLocal(fecha: Date) {
  const fechaLocal = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000)
  return fechaLocal.toISOString().slice(0, 16)
}
