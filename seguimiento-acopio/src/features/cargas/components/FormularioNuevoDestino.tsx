import type { FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { Panel } from '@/shared/ui/Panel'
import type { TipoDestino } from '@/shared/types/dominio'
import { etiquetasDestino } from '../tipos'
import { normalizarPatente } from '@/shared/utils/patentes'
import {
  formatearEntradaHumedad,
  ERROR_HUMEDAD,
  PATRON_HUMEDAD,
} from '@/shared/utils/humedad'
import { unirClases } from '@/shared/utils/unirClases'
import { FormularioApilado } from '@/shared/ui/FormularioApilado'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './FormularioNuevoDestino.module.css'

type PropsFormularioNuevoDestino = {
  tipoDestino: TipoDestino
  nombreDestino: string
  capacidadCamion: string
  humedadInicial: string
  ocupado: boolean
  cargando: boolean
  puedeAbrir: boolean
  etiquetaLote: string
  alCambiarTipoDestino: (tipo: TipoDestino) => void
  alCambiarNombreDestino: (nombre: string) => void
  alCambiarCapacidadCamion: (valor: string) => void
  alCambiarHumedadInicial: (valor: string) => void
  alEnviar: (
    tipo: TipoDestino,
    nombre: string,
    capacidad: string,
    humedad: string,
  ) => void
}

export function FormularioNuevoDestino({
  tipoDestino,
  nombreDestino,
  capacidadCamion,
  humedadInicial,
  ocupado,
  cargando,
  puedeAbrir,
  etiquetaLote,
  alCambiarTipoDestino,
  alCambiarNombreDestino,
  alCambiarCapacidadCamion,
  alCambiarHumedadInicial,
  alEnviar,
}: PropsFormularioNuevoDestino) {
  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    alEnviar(tipoDestino, nombreDestino.trim(), capacidadCamion, humedadInicial)
  }

  const textoGuia =
    tipoDestino === 'camion'
      ? 'ABC123 o AA123BB'
      : tipoDestino === 'silo'
        ? 'Ej.: Silo 3'
        : 'Ej.: Bolsa 12'

  return (
    <Panel className={estilos.nuevo}>
      <p className={estilos.lote}>
        {etiquetaLote ? <>Lote: <strong>{etiquetaLote}</strong></> : 'Primero creá el campo y el lote acá abajo.'}
      </p>
      <FormularioApilado className={estilos.formulario} onSubmit={manejarEnvio}>
        <div className={estilos.tipos} role="group" aria-label="Tipo de destino">
          {(Object.keys(etiquetasDestino) as TipoDestino[]).map((tipo) => (
            <button
              key={tipo}
              className={unirClases(estilos.tipo, tipoDestino === tipo && estilos.elegido)}
              type="button"
              aria-pressed={tipoDestino === tipo}
              onClick={() => alCambiarTipoDestino(tipo)}
            >
              {etiquetasDestino[tipo]}
            </button>
          ))}
        </div>
        <label>
          {tipoDestino === 'camion' ? 'Patente' : 'Nombre o número'}
          <input
            autoCapitalize={tipoDestino === 'camion' ? 'characters' : undefined}
            autoComplete="off"
            maxLength={tipoDestino === 'camion' ? 10 : 120}
            minLength={tipoDestino === 'camion' ? 4 : undefined}
            placeholder={textoGuia}
            required
            value={nombreDestino}
            onChange={(evento) =>
              alCambiarNombreDestino(
                tipoDestino === 'camion'
                  ? normalizarPatente(evento.target.value)
                  : evento.target.value,
              )
            }
          />
          {tipoDestino === 'camion' && (
            <TextoSuave como="span" chico className={estilos.ayuda}>Formato sugerido: ABC123 o AA123BB. Si es de otro país, escribila como figura.</TextoSuave>
          )}
        </label>
        {tipoDestino === 'camion' && (
          <label>
            Límite de carga (kg)
            <input
              inputMode="decimal"
              min="0.01"
              placeholder="Ej.: 30000"
              required
              step="0.01"
              type="number"
              value={capacidadCamion}
              onChange={(evento) => alCambiarCapacidadCamion(evento.target.value)}
            />
          </label>
        )}
        {tipoDestino !== 'camion' && (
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
              onChange={(evento) => alCambiarHumedadInicial(formatearEntradaHumedad(evento.target.value))}
            />
          </label>
        )}
        <Boton variante="primaria" tamano="grande" disabled={ocupado || cargando || !puedeAbrir}>
          {ocupado ? 'Abriendo destino…' : cargando ? 'Cargando trabajo…' : !puedeAbrir ? 'Elegí un lote primero' : 'Abrir destino'}
        </Boton>
      </FormularioApilado>
    </Panel>
  )
}
