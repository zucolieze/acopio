import { useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { FormularioApilado } from '@/shared/ui/FormularioApilado'
import type { DatosDescargaAjena, DescargaAjena, Destino, Lote } from '../tipos'
import { etiquetasDestino } from '../tipos'
import estilos from './FormularioDescargaAjena.module.css'

type PropsFormularioDescargaAjena = {
  lote: Lote
  /** null: descarga ajena nueva; si no, la que se corrige. */
  existente: DescargaAjena | null
  /** Destinos del trabajo (activos o cerrados) con el mismo cereal que el lote. */
  opcionesDestino: Destino[]
  ocupado: boolean
  alGuardar: (existente: DescargaAjena | null, datos: DatosDescargaAjena) => Promise<boolean>
  alCerrar: () => void
}

// Formulario para sumar o corregir una descarga ajena de un lote.
export function FormularioDescargaAjena({
  lote,
  existente,
  opcionesDestino,
  ocupado,
  alGuardar,
  alCerrar,
}: PropsFormularioDescargaAjena) {
  const [kilos, establecerKilos] = useState(existente ? String(existente.kilos) : '')
  const [fecha, establecerFecha] = useState(aValorLocal(existente?.fecha ?? new Date()))
  const [destinoId, establecerDestinoId] = useState(existente?.destinoId ?? '')
  const [sumaAlDestino, establecerSumaAlDestino] = useState(existente ? existente.sumaAlDestino : true)
  const [duenio, establecerDuenio] = useState(existente?.duenio ?? '')

  return (
    <FormularioApilado
      className={estilos.formulario}
      onSubmit={(evento) => {
        evento.preventDefault()
        void alGuardar(existente, { loteId: lote.id, kilos, fecha, destinoId, sumaAlDestino, duenio }).then(
          (guardado) => {
            if (guardado) alCerrar()
          },
        )
      }}
    >
      <label>
        Kilos (el total de las descargas ajenas)
        <input
          inputMode="decimal"
          min="0.01"
          placeholder="Ej.: 30000"
          required
          step="0.01"
          type="number"
          value={kilos}
          onChange={(evento) => establecerKilos(evento.target.value)}
        />
      </label>
      <label>
        Fecha y hora
        <input type="datetime-local" value={fecha} onChange={(evento) => establecerFecha(evento.target.value)} />
      </label>
      <label>
        Destino (opcional)
        <select value={destinoId} onChange={(evento) => establecerDestinoId(evento.target.value)}>
          <option value="">Sin destino</option>
          {opcionesDestino.map((destino) => (
            <option key={destino.id} value={destino.id}>
              {etiquetasDestino[destino.tipo]} {destino.nombre}
              {destino.estado === 'cerrado' ? ' (cerrado)' : ''}
            </option>
          ))}
        </select>
      </label>
      {destinoId && (
        <label className={estilos.casilla}>
          <input
            type="checkbox"
            checked={sumaAlDestino}
            onChange={(evento) => establecerSumaAlDestino(evento.target.checked)}
          />
          Sumar también al total del destino (si no, solo suma al lote)
        </label>
      )}
      <label>
        De quién es (opcional)
        <input
          maxLength={120}
          placeholder="Ej.: Juan"
          value={duenio}
          onChange={(evento) => establecerDuenio(evento.target.value)}
        />
      </label>
      <div className={estilos.acciones}>
        <Boton variante="secundaria" tamano="chico" type="submit" disabled={ocupado}>
          {ocupado ? 'Guardando…' : existente ? 'Guardar cambios' : 'Sumar al lote'}
        </Boton>
        <Boton variante="enlace" type="button" onClick={alCerrar}>
          Cancelar
        </Boton>
      </div>
    </FormularioApilado>
  )
}

function aValorLocal(fecha: Date) {
  const fechaLocal = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000)
  return fechaLocal.toISOString().slice(0, 16)
}
