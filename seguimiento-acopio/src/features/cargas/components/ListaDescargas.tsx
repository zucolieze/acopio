import { useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import type { Descarga, IntegranteDelTrabajo } from '../tipos'
import { FilaAcciones } from './FilaAcciones'
import estilos from './ListaDescargas.module.css'

type PropsListaDescargas = {
  registros: Descarga[]
  nombresPerfiles: Record<string, string>
  nombresLotes?: Map<string, string>
  puedeEditar?: boolean
  puedeCambiarResponsable?: boolean
  integrantesTrabajo?: IntegranteDelTrabajo[]
  ocupadoId?: string
  alEditar?: (descarga: Descarga, kilos: string, fecha: string) => void
  alCambiarResponsable?: (descarga: Descarga, usuarioId: string | null) => void
  alEliminar?: (descarga: Descarga) => void
}

export function ListaDescargas({
  registros,
  nombresPerfiles,
  nombresLotes,
  puedeEditar = false,
  puedeCambiarResponsable = false,
  integrantesTrabajo = [],
  ocupadoId = '',
  alEditar,
  alCambiarResponsable,
  alEliminar,
}: PropsListaDescargas) {
  if (registros.length === 0) {
    return <p className={estilos.vacio}>Todavía no se cargaron descargas.</p>
  }

  return (
    <ul className={estilos.lista}>
      {registros.map((registro) => (
        <ItemDescarga
          key={registro.id}
          registro={registro}
          nombrePerfil={
            registro.creadoPor
              ? nombresPerfiles[registro.creadoPor] ?? 'Integrante del grupo'
              : 'Integrante del grupo'
          }
          nombreLote={nombresLotes?.get(registro.loteId)}
          puedeEditar={puedeEditar}
          puedeCambiarResponsable={puedeCambiarResponsable}
          integrantesTrabajo={integrantesTrabajo}
          ocupado={ocupadoId === registro.id}
          alEditar={alEditar}
          alCambiarResponsable={alCambiarResponsable}
          alEliminar={alEliminar}
        />
      ))}
    </ul>
  )
}

function ItemDescarga({
  registro,
  nombrePerfil,
  nombreLote,
  puedeEditar,
  puedeCambiarResponsable,
  integrantesTrabajo,
  ocupado,
  alEditar,
  alCambiarResponsable,
  alEliminar,
}: {
  registro: Descarga
  nombrePerfil: string
  nombreLote?: string
  puedeEditar: boolean
  puedeCambiarResponsable: boolean
  integrantesTrabajo: IntegranteDelTrabajo[]
  ocupado: boolean
  alEditar?: PropsListaDescargas['alEditar']
  alCambiarResponsable?: PropsListaDescargas['alCambiarResponsable']
  alEliminar?: PropsListaDescargas['alEliminar']
}) {
  const [editando, establecerEditando] = useState(false)
  const [cambiandoResponsable, establecerCambiandoResponsable] = useState(false)
  const [kilos, establecerKilos] = useState(String(registro.kilos))
  const [fecha, establecerFecha] = useState(aValorLocal(registro.fecha))

  function enviarEdicion(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    alEditar?.(registro, kilos, fecha)
    establecerEditando(false)
  }

  return (
    <li className={estilos.descarga}>
      <div className={estilos.detalle}>
        <time dateTime={registro.fecha.toISOString()}>{formatearFecha(registro.fecha)}</time>
        <span>Cargó {nombrePerfil}</span>
        {nombreLote && <span className={estilos.lote}>Lote: {nombreLote}</span>}
      </div>
      <strong>{formatearKilos(registro.kilos)} kg</strong>
      {puedeCambiarResponsable && !cambiandoResponsable && (
        <Boton
          variante="enlace" className={estilos.cambiarResponsable}
          type="button"
          disabled={ocupado}
          onClick={() => establecerCambiandoResponsable(true)}
        >
          Cambiar responsable
        </Boton>
      )}
      {puedeCambiarResponsable && cambiandoResponsable && (
        <div className={estilos.responsable}>
          <button
            className={estilos.cerrarResponsable}
            type="button"
            aria-expanded="true"
            onClick={() => establecerCambiandoResponsable(false)}
          >
            Responsable de la descarga <span aria-hidden="true">▲</span>
          </button>
          <select
            aria-label="Responsable de la descarga"
            value={registro.creadoPor ?? ''}
            disabled={ocupado}
            onChange={(evento) => {
              alCambiarResponsable?.(registro, evento.target.value || null)
              establecerCambiandoResponsable(false)
            }}
          >
            <option value="">Sin asignar</option>
            {integrantesTrabajo.map((integrante) => (
              <option key={integrante.usuarioId} value={integrante.usuarioId}>
                {integrante.nombreCompleto} · {etiquetaRol(integrante.rol)}
              </option>
            ))}
          </select>
        </div>
      )}
      {puedeEditar && (
        <FilaAcciones className={estilos.accionesDescarga}>
          <Boton
            variante="enlace"
            type="button"
            disabled={ocupado}
            onClick={() => {
              establecerKilos(String(registro.kilos))
              establecerFecha(aValorLocal(registro.fecha))
              establecerEditando((actual) => !actual)
            }}
          >
            {editando ? 'Cancelar' : 'Editar'}
          </Boton>
          <Boton
            variante="enlacePeligro"
            type="button"
            disabled={ocupado}
            onClick={() => alEliminar?.(registro)}
          >
            Eliminar
          </Boton>
        </FilaAcciones>
      )}
      {editando && (
        <form className={estilos.edicion} onSubmit={enviarEdicion}>
          <label>
            Kilos
            <input
              inputMode="decimal"
              min="0.01"
              required
              step="0.01"
              type="number"
              value={kilos}
              onChange={(evento) => establecerKilos(evento.target.value)}
            />
          </label>
          <label>
            Fecha y hora
            <input
              required
              type="datetime-local"
              value={fecha}
              onChange={(evento) => establecerFecha(evento.target.value)}
            />
          </label>
          <Boton variante="secundaria" type="submit" disabled={ocupado}>
            Guardar cambios
          </Boton>
        </form>
      )}
    </li>
  )
}

function etiquetaRol(rol: IntegranteDelTrabajo['rol']) {
  if (rol === 'carrero') return 'Carrero'
  if (rol === 'observador') return 'Observador'
  return 'Admin'
}

function aValorLocal(fecha: Date) {
  const fechaLocal = new Date(fecha.getTime() - fecha.getTimezoneOffset() * 60_000)
  return fechaLocal.toISOString().slice(0, 16)
}
