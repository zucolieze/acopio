import { useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import {
  formatearEntradaHumedad,
  ERROR_HUMEDAD,
  PATRON_HUMEDAD,
  leerHumedad,
} from '@/shared/utils/humedad'
import type { Destino } from '../tipos'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './ReactivarDestino.module.css'

type PropsReactivarDestino = {
  destino: Destino
  ocupado: boolean
  alReactivar: (destino: Destino, humedadInicial: number | null) => void
}

// Reactivar un destino cerrado: vuelve a Activos como un destino nuevo. Los
// silos y silobolsas piden una humedad inicial nueva; las anteriores se guardan.
export function ReactivarDestino({ destino, ocupado, alReactivar }: PropsReactivarDestino) {
  const [abierto, establecerAbierto] = useState(false)
  const [humedad, establecerHumedad] = useState('')
  const necesitaHumedad = destino.tipo !== 'camion'
  const leido = leerHumedad(humedad)

  if (!abierto) {
    return (
      <Boton
        variante="secundaria" className={estilos.reactivar}
        type="button"
        disabled={ocupado}
        onClick={() => establecerAbierto(true)}
      >
        Reactivar destino
      </Boton>
    )
  }

  return (
    <form
      className={estilos.formulario}
      onSubmit={(evento) => {
        evento.preventDefault()
        if (necesitaHumedad && leido === null) return
        alReactivar(destino, necesitaHumedad ? leido : null)
        establecerAbierto(false)
        establecerHumedad('')
      }}
    >
      <TextoSuave chico>
        {necesitaHumedad
          ? 'El destino vuelve a Activos como uno nuevo. Cargá la humedad inicial de esta nueva etapa; las humedades anteriores se conservan para el promedio.'
          : 'El camión vuelve a Activos como un destino nuevo.'}
      </TextoSuave>
      {necesitaHumedad && (
        <label>
          Humedad inicial nueva (%)
          <input
            autoComplete="off"
            inputMode="decimal"
            maxLength={4}
            pattern={PATRON_HUMEDAD}
            placeholder="Ej.: 14.5"
            required
            title={ERROR_HUMEDAD}
            type="text"
            value={humedad}
            onChange={(evento) => establecerHumedad(formatearEntradaHumedad(evento.target.value))}
          />
        </label>
      )}
      <div className={estilos.acciones}>
        <Boton
          variante="primaria"
          type="submit"
          disabled={ocupado || (necesitaHumedad && leido === null)}
        >
          {ocupado ? 'Reactivando…' : 'Reactivar'}
        </Boton>
        <Boton variante="enlace" type="button" onClick={() => establecerAbierto(false)}>
          Cancelar
        </Boton>
      </div>
    </form>
  )
}
