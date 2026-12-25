import { useState, type FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { Panel } from '@/shared/ui/Panel'
import { EncabezadoSimple } from '@/shared/ui/EncabezadoSimple'
import { CamposApilados, FormularioApilado } from '@/shared/ui/FormularioApilado'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { PieDePagina } from '@/shared/ui/PieDePagina'
import { Sobretitulo } from '@/shared/ui/Sobretitulo'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import { unirClases } from '@/shared/utils/unirClases'
import { etiquetasModalidad, type Modalidad } from '@/shared/types/aplicacion'
import type { RolIntegrante } from '@/shared/types/dominio'
import { etiquetaTrabajo, type Miembro, type AccionMenuTrabajos } from '../tipos'
import estilos from './PaginaTrabajos.module.css'

const etiquetasRol: Record<RolIntegrante, string> = {
  observador: 'Observador',
  carrero: 'Carrero',
  admin: 'Admin de prueba',
}

type PropsPaginaTrabajos = {
  modalidad: Modalidad | null
  accion: AccionMenuTrabajos
  miembros: Miembro[]
  trabajoElegidoId: string
  nombreTrabajo: string
  codigoInvitacion: string
  ocupado: boolean
  error: string
  aviso: string
  alCambiarAccion: (accion: AccionMenuTrabajos) => void
  alCambiarTrabajoElegido: (trabajoId: string) => void
  alCambiarNombreTrabajo: (nombre: string) => void
  alCambiarCodigoInvitacion: (codigo: string) => void
  alCrear: (evento: FormEvent<HTMLFormElement>) => void
  alUnirse: (evento: FormEvent<HTMLFormElement>) => void
  alEntrar: () => void
  alDesarchivar: (trabajoId: string) => void
  alCambiarModalidad: () => void
  alAbrirReportes: () => void
  alAbrirCuenta: () => void
  alCerrarSesion: () => void
}

export function PaginaTrabajos({
  modalidad,
  accion,
  miembros,
  trabajoElegidoId,
  nombreTrabajo,
  codigoInvitacion,
  ocupado,
  error,
  aviso,
  alCambiarAccion,
  alCambiarTrabajoElegido,
  alCambiarNombreTrabajo,
  alCambiarCodigoInvitacion,
  alCrear,
  alUnirse,
  alEntrar,
  alDesarchivar,
  alCambiarModalidad,
  alAbrirReportes,
  alAbrirCuenta,
  alCerrarSesion,
}: PropsPaginaTrabajos) {
  const puedeCrearTrabajo = modalidad !== 'observador'
  const miembrosActivos = miembros.filter((miembro) => !miembro.archivado)
  const miembrosArchivados = miembros.filter((miembro) => miembro.archivado)
  const [mostrarArchivados, establecerMostrarArchivados] = useState(false)

  return (
    <PaginaCentrada arriba>
      <EncabezadoSimple>
        <Marca soloIcono />
        <div className={estilos.acciones}>
          {miembros.length > 0 && (
            <Boton variante="silenciosa" tamano="chico" type="button" onClick={alAbrirReportes}>
              Reportes
            </Boton>
          )}
          <Boton variante="silenciosa" tamano="chico" type="button" onClick={alCambiarModalidad}>
            Cambiar modalidad
          </Boton>
        </div>
      </EncabezadoSimple>
      <section className={estilos.contenido}>
        <Sobretitulo>{modalidad ? etiquetasModalidad[modalidad] : 'Trabajo'}</Sobretitulo>
        <h1>¿Qué querés hacer?</h1>
        <TextoSuave className={estilos.introduccion}>
          {modalidad === 'observador'
            ? 'Elegí un trabajo al que ya pertenecés o sumate con un código. El carrero crea los trabajos.'
            : 'Creá un trabajo, elegí uno al que ya pertenecés o sumate con un código.'}
        </TextoSuave>
        <Avisos error={error} aviso={aviso} />

        <div className={estilos.opciones}>
          {puedeCrearTrabajo && (
            <div className={estilos.grupo}>
                <button
                  className={unirClases(estilos.opcion, accion === 'crear' && estilos.elegida)}
                  type="button"
                  onClick={() => alCambiarAccion(accion === 'crear' ? null : 'crear')}
                >
                  <strong>Crear un nuevo trabajo</strong>
                  <span>Empezá a registrar kilos en un trabajo nuevo.</span>
                </button>
        {accion === 'crear' && puedeCrearTrabajo && (
          <Panel como={FormularioApilado} className={estilos.tarjeta} onSubmit={alCrear}>
            <h2>Crear trabajo</h2>
            <label>
              Nombre del trabajo o campo
              <input
                autoComplete="organization"
                maxLength={100}
                placeholder="Ej.: El Molino"
                required
                value={nombreTrabajo}
                onChange={(evento) => alCambiarNombreTrabajo(evento.target.value)}
              />
            </label>
            <Boton variante="primaria" disabled={ocupado}>
              {ocupado ? 'Creando…' : 'Crear trabajo'}
            </Boton>
          </Panel>
        )}
            </div>
          )}
          <div className={estilos.grupo}>
            <button
              className={unirClases(estilos.opcion, accion === 'elegir' && estilos.elegida)}
              type="button"
              disabled={miembros.length === 0}
              onClick={() => alCambiarAccion(accion === 'elegir' ? null : 'elegir')}
            >
              <strong>Entrar a un trabajo</strong>
              <span>
                {miembrosActivos.length
                  ? `Elegí entre tus ${miembrosActivos.length} trabajos.`
                  : 'Todavía no participás en ningún trabajo.'}
              </span>
            </button>
        {accion === 'elegir' && (
          <Panel como={CamposApilados} className={estilos.tarjeta}>
            <h2>Elegir un trabajo</h2>
            <label>
              Trabajos donde ya participás
              <select value={trabajoElegidoId} onChange={(evento) => alCambiarTrabajoElegido(evento.target.value)}>
                {miembrosActivos.length === 0 && <option value="">No hay trabajos sin archivar</option>}
                {miembrosActivos.map((miembro) => (
                  <option key={miembro.trabajoId} value={miembro.trabajoId}>
                    {etiquetaTrabajo(miembro)} · {etiquetasRol[miembro.rol]}
                  </option>
                ))}
              </select>
            </label>
            <Boton
              variante="primaria"
              disabled={!miembrosActivos.some((miembro) => miembro.trabajoId === trabajoElegidoId)}
              onClick={alEntrar}
            >
              Entrar al trabajo
            </Boton>
          </Panel>
        )}
          </div>
          {modalidad === 'observador' && miembrosArchivados.length > 0 && (
            <div className={estilos.grupo}>
              <button
                className={unirClases(estilos.opcion, mostrarArchivados && estilos.elegida)}
                type="button"
                aria-expanded={mostrarArchivados}
                onClick={() => establecerMostrarArchivados((actual) => !actual)}
              >
                <strong>Trabajos archivados</strong>
                <span>
                  {miembrosArchivados.length === 1
                    ? 'Hay 1 trabajo archivado.'
                    : `Hay ${miembrosArchivados.length} trabajos archivados.`}
                </span>
              </button>
              {mostrarArchivados && (
                <Panel como={CamposApilados} className={unirClases(estilos.tarjeta, estilos.archivados)}>
                  <h2>Reactivar un trabajo</h2>
                  <ul>
                    {miembrosArchivados.map((miembro) => (
                      <li key={miembro.trabajoId}>
                        <span>{etiquetaTrabajo(miembro)}</span>
                        <Boton
                          variante="secundaria" tamano="chico"
                          type="button"
                          disabled={ocupado}
                          onClick={() => alDesarchivar(miembro.trabajoId)}
                        >
                          Reactivar
                        </Boton>
                      </li>
                    ))}
                  </ul>
                </Panel>
              )}
            </div>
          )}
          <div className={estilos.grupo}>
            <button
              className={unirClases(estilos.opcion, accion === 'sumarme' && estilos.elegida)}
              type="button"
              onClick={() => alCambiarAccion(accion === 'sumarme' ? null : 'sumarme')}
            >
              <strong>Sumarme a un trabajo</strong>
              <span>Ingresá el código de invitación que te compartieron.</span>
            </button>
        {accion === 'sumarme' && (
          <Panel como={FormularioApilado} className={estilos.tarjeta} onSubmit={alUnirse}>
            <h2>Sumarme con un código</h2>
            <label>
              Código de invitación
              <input
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={6}
                minLength={6}
                placeholder="6 caracteres"
                required
                value={codigoInvitacion}
                onChange={(evento) => alCambiarCodigoInvitacion(evento.target.value.toUpperCase().replace(/[^A-HJ-NP-Z2-9]/g, '').slice(0, 6))}
              />
            </label>
            <Boton variante="secundaria" disabled={ocupado}>
              {ocupado ? 'Ingresando…' : 'Sumarme'}
            </Boton>
          </Panel>
        )}
          </div>
        </div>
      </section>
      <PieDePagina alFinal>
        <Boton variante="silenciosa" tamano="chico" type="button" onClick={alAbrirCuenta}>
          Mi cuenta
        </Boton>
        <Boton
          variante="silenciosa" tamano="chico"
          type="button"
          disabled={ocupado}
          onClick={alCerrarSesion}
        >
          Cerrar sesión
        </Boton>
      </PieDePagina>
    </PaginaCentrada>
  )
}
