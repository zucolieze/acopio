import { Boton } from '@/shared/ui/Boton'
import { Pestanas } from '@/shared/ui/Pestanas'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { EstadoVacio } from '@/shared/ui/EstadoVacio'
import { Panel } from '@/shared/ui/Panel'
import type { TipoDestino } from '@/shared/types/dominio'
import { formatearFecha, formatearKilos } from '@/shared/utils/formato'
import { etiquetaTrabajo, type Miembro } from '@/features/trabajos'
import type {
  RegistroBitacora,
  Destino,
  CambiosDestino,
  Campo,
  DatosDescargaAjena,
  Descarga,
  DescargaAjena,
  Lote,
  CambiosLote,
  Pestana,
  IntegranteDelTrabajo,
} from '../tipos'
import { ListaBitacora } from './ListaBitacora'
import {
  ResumenCapacidad,
  TarjetaDestino,
  ResumenHumedad,
} from './TarjetaDestino'
import { EncabezadoDestino } from './EncabezadoDestino'
import { GestionDestino } from './GestionDestino'
import { ListaDescargas } from './ListaDescargas'
import { ResumenLotes } from './ResumenLotes'
import { BuscadorDestinos } from './BuscadorDestinos'
import { FormularioNuevoDestino } from './FormularioNuevoDestino'
import { ReactivarDestino } from './ReactivarDestino'
import { AjustesTrabajo } from './AjustesTrabajo'
import { GestionLotesDelCampo } from './GestionLotesDelCampo'
import { RecuadroDestino } from './RecuadroDestino'
import { unirClases } from '@/shared/utils/unirClases'
import { ListaDestinos } from './ListaDestinos'
import { PieDePagina } from '@/shared/ui/PieDePagina'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './PaginaTablero.module.css'

type PropsPaginaTablero = {
  miembro: Miembro
  miembros: Miembro[]
  /** Nombre de cada trabajo de la persona, para los destinos fijados de otros trabajos. */
  nombresTrabajos: Record<string, string>
  nombreCompleto: string
  destinosActivos: Destino[]
  destinosCerrados: Destino[]
  destinosEliminados: Destino[]
  descargasPorDestino: Map<string, Descarga[]>
  campos: Campo[]
  lotes: Lote[]
  lotesPorId: Map<string, Lote>
  camposPorId: Map<string, Campo>
  integrantesTrabajo: IntegranteDelTrabajo[]
  loteActivoId: string
  nombreLoteNuevo: string
  cerealLoteNuevo: string
  bitacora: RegistroBitacora[]
  nombresPerfiles: Record<string, string>
  kilosTotales: number
  pestana: Pestana
  tipoDestino: TipoDestino
  nombreDestino: string
  capacidadCamion: string
  humedadInicial: string
  humedadCierre: Record<string, string>
  kilosDescarga: Record<string, string>
  historialExpandido: string | null
  ocupado: string
  cargando: boolean
  error: string
  aviso: string
  enVivo: boolean
  esCarrero: boolean
  modoAdmin: 'observador' | 'carrero'
  esAdminDePrueba: boolean
  alCambiarTrabajo: (trabajoId: string) => void
  alVolverAlMenu: () => void
  alCerrarSesion: () => void
  alAlternarModoAdmin: () => void
  alCopiarCodigoInvitacion: () => void
  alCambiarPestana: (pestana: Pestana) => void
  alCambiarLoteActivo: (loteId: string) => void
  alCambiarNombreLoteNuevo: (valor: string) => void
  alCambiarCerealLoteNuevo: (valor: string) => void
  alCrearLote: () => void
  alRenombrarLote: (lote: Lote, nombre: string) => void
  alEliminarLote: (lote: Lote) => void
  alActualizarLote: (lote: Lote, cambios: CambiosLote) => void
  descargasAjenas: DescargaAjena[]
  kilosAjenosPorDestino: Map<string, number>
  alGuardarDescargaAjena: (existente: DescargaAjena | null, datos: DatosDescargaAjena) => Promise<boolean>
  alEliminarDescargaAjena: (descargaAjena: DescargaAjena) => void
  alRenombrarTrabajo: (nombre: string) => void
  alArchivarTrabajo: () => void
  alEliminarTrabajo: () => void
  alCambiarTipoDestino: (tipo: TipoDestino) => void
  alCambiarNombreDestino: (nombre: string) => void
  alCambiarCapacidadCamion: (valor: string) => void
  alCambiarHumedadInicial: (valor: string) => void
  alCrearDestino: (
    tipo: TipoDestino,
    nombre: string,
    capacidad: string,
    humedad: string,
  ) => void
  alCambiarKilos: (destinoId: string, valor: string) => void
  alCambiarHumedadCierre: (destinoId: string, valor: string) => void
  alAgregarDescarga: (destinoId: string, kilos: string) => void
  alCerrarDestino: (destino: Destino, humedad: string) => void
  alAlternarFijado: (destino: Destino, fijado: boolean) => void
  alEditarDescarga: (descarga: Descarga, kilos: string, fecha: string) => void
  alCambiarResponsableDescarga: (descarga: Descarga, usuarioId: string | null) => void
  alEliminarDescarga: (descarga: Descarga) => void
  alEditarDestino: (destino: Destino, cambios: CambiosDestino) => void
  alEliminarDestino: (destino: Destino) => void
  alRestaurarDestino: (destino: Destino) => void
  alReactivarDestino: (destino: Destino, humedadInicial: number | null) => void
  alAlternarHistorial: (destinoId: string | null) => void
}

export function PaginaTablero(props: PropsPaginaTablero) {
  const trabajoId = props.miembro.trabajoId
  const pestanas: { id: Pestana; etiqueta: string }[] = props.esCarrero
    ? [
        { id: 'activos', etiqueta: 'Activos' },
        { id: 'nuevo', etiqueta: 'Nuevo' },
        { id: 'historial', etiqueta: 'Historial' },
      ]
    : [
        { id: 'activos', etiqueta: 'Activos' },
        { id: 'historial', etiqueta: 'Destinos' },
        { id: 'lotes', etiqueta: 'Lotes' },
        { id: 'info', etiqueta: 'Info' },
      ]
  const pestana: Pestana = pestanas.some((elemento) => elemento.id === props.pestana) ? props.pestana : 'activos'

  const lotesDisponibles = props.lotes.filter((lote) => lote.eliminadoEn === null)
  const nombreCampo = props.campos[0]?.nombre ?? props.miembro.nombreTrabajo
  const destinosActivosPropios = props.destinosActivos.filter(
    (destino) => destino.trabajoId === trabajoId,
  )
  const destinosHistorial = [...props.destinosActivos, ...props.destinosCerrados]
  const nombresDestinos = new Map(
    [...destinosHistorial, ...props.destinosEliminados].map((destino) => [
      destino.id,
      destino.nombre,
    ]),
  )
  const bitacoraTrabajo = props.bitacora.filter((registro) => registro.destinoId === null)

  // "Lote 1 · Soja"
  function etiquetaLote(loteId: string) {
    const lote = props.lotesPorId.get(loteId)
    if (!lote) return 'Lote sin datos'
    return lote.cereal ? `${lote.nombre} · ${lote.cereal}` : lote.nombre
  }

  // "El Molino · Lote 1 · Soja": distintos campos pueden tener lotes con el mismo nombre.
  function loteConCampo(loteId: string) {
    const lote = props.lotesPorId.get(loteId)
    if (!lote) return 'Lote sin datos'
    const campo = props.camposPorId.get(lote.campoId)?.nombre
    return campo ? `${campo} · ${etiquetaLote(loteId)}` : etiquetaLote(loteId)
  }

  const etiquetasLotes = new Map(
    [...props.lotesPorId.keys()].map((loteId) => [loteId, loteConCampo(loteId)]),
  )

  function idsLotesDestino(destino: Destino, registros: Descarga[]) {
    const idsLotes = [...new Set(registros.map((registro) => registro.loteId))]
    return idsLotes.length > 0 ? idsLotes : [destino.loteId]
  }

  // En Activos solo se muestran lote y cereal; si hay lotes de otro campo, se aclara el campo.
  function etiquetaLotesActivos(destino: Destino, registros: Descarga[]) {
    const idsLotes = idsLotesDestino(destino, registros)
    const camposMezclados =
      new Set(idsLotes.map((id) => props.lotesPorId.get(id)?.campoId)).size > 1 ||
      destino.trabajoId !== trabajoId
    return idsLotes.map((id) => (camposMezclados ? loteConCampo(id) : etiquetaLote(id))).join(' / ')
  }

  // Un destino tiene un solo cereal: el del lote con el que se abrió.
  function cerealMezclado(destino: Destino) {
    const cerealDestino = props.lotesPorId.get(destino.loteId)?.cereal ?? null
    const cerealActivo = props.lotesPorId.get(props.loteActivoId)?.cereal ?? null
    if (!props.loteActivoId || cerealDestino === cerealActivo) return ''
    return `Este destino es de ${cerealDestino ?? 'otro cereal'} y el lote elegido arriba es de ${cerealActivo ?? 'otro cereal'}. No se pueden mezclar cereales: cambiá el lote arriba o usá otro destino.`
  }

  function etiquetaOrigen(destino: Destino) {
    if (destino.trabajoId === trabajoId) return undefined
    const nombre = props.nombresTrabajos[destino.trabajoId]
    return nombre ? `Destino fijado desde el trabajo ${nombre}` : 'Destino de otro trabajo'
  }

  // Mientras no haya ningún lote, crearlo es lo primero que se ve en "Nuevo".
  const primerLotePrimero = !props.cargando && lotesDisponibles.length === 0
  const panelEstructura = props.cargando ? (
    <TextoSuave rol="status">Cargando lotes…</TextoSuave>
  ) : (
    <GestionLotesDelCampo
      lotes={props.lotes}
      destinos={destinosActivosPropios}
      loteActivoId={props.loteActivoId}
      nombreLoteNuevo={props.nombreLoteNuevo}
      cerealLoteNuevo={props.cerealLoteNuevo}
      ocupado={props.ocupado}
      alCambiarNombreLoteNuevo={props.alCambiarNombreLoteNuevo}
      alCambiarCerealLoteNuevo={props.alCambiarCerealLoteNuevo}
      alCrearLote={props.alCrearLote}
      alRenombrarLote={props.alRenombrarLote}
      alActualizarLote={props.alActualizarLote}
      alEliminarLote={props.alEliminarLote}
    />
  )

  function renderizarDestinoHistorial(destino: Destino, eliminado: boolean) {
    const registros = props.descargasPorDestino.get(destino.id) ?? []
    const bitacora = props.bitacora.filter((registro) => registro.destinoId === destino.id)
    const expandido = !props.esCarrero || props.historialExpandido === destino.id
    const kilosExtra = props.kilosAjenosPorDestino.get(destino.id) ?? 0
    const total = registros.reduce((suma, registro) => suma + registro.kilos, 0) + kilosExtra
    const destinoPropio = destino.trabajoId === trabajoId
    const cerrado = destino.estado === 'cerrado'
    const cabecera = (
      <EncabezadoDestino
        destino={destino}
        registros={registros}
        kilosExtra={kilosExtra}
        cerrado={cerrado}
        eliminado={eliminado}
      />
    )
    return (
      <RecuadroDestino eliminado={eliminado} key={destino.id}>
        {props.esCarrero ? (
          <button
            className={estilos.alternar}
            type="button"
            aria-expanded={expandido}
            onClick={() => props.alAlternarHistorial(expandido ? null : destino.id)}
          >
            {cabecera}
            <span className={estilos.signo} aria-hidden="true">
              {expandido ? '−' : '+'}
            </span>
          </button>
        ) : (
          cabecera
        )}
        {expandido && (
          <div className={estilos.detalle}>
            <dl className={estilos.datos}>
              <div>
                <dt>Lotes</dt>
                <dd>
                  {idsLotesDestino(destino, registros)
                    .map((id) => loteConCampo(id))
                    .join(' / ')}
                </dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd>
                  {formatearKilos(total)} kg en {registros.length}{' '}
                  {registros.length === 1 ? 'descarga' : 'descargas'}
                  {kilosExtra > 0 ? ` (incluye ${formatearKilos(kilosExtra)} kg de descargas ajenas)` : ''}
                </dd>
              </div>
              <div>
                <dt>Abierto</dt>
                <dd>{formatearFecha(destino.creadoEn)}</dd>
              </div>
              {destino.cerradoEn && (
                <div>
                  <dt>Cerrado</dt>
                  <dd>{formatearFecha(destino.cerradoEn)}</dd>
                </div>
              )}
              {!destinoPropio && (
                <div>
                  <dt>Trabajo</dt>
                  <dd>{etiquetaOrigen(destino)}</dd>
                </div>
              )}
              {destino.cerradoDesdeTrabajoId &&
                destino.cerradoDesdeTrabajoId !== destino.trabajoId && (
                  <div>
                    <dt>Cerrado desde</dt>
                    <dd>
                      {destino.cerradoDesdeTrabajoId === trabajoId
                        ? 'Este trabajo'
                        : (props.nombresTrabajos[destino.cerradoDesdeTrabajoId] ?? 'Otro trabajo')}
                    </dd>
                  </div>
                )}
            </dl>
            {destino.tipo === 'camion' ? (
              <ResumenCapacidad destino={destino} total={total} />
            ) : (
              <ResumenHumedad destino={destino} />
            )}
            {destinoPropio && !eliminado && (
              <GestionDestino
                destino={destino}
                lotes={props.lotes}
                ocupado={props.ocupado === destino.id}
                alGuardar={(cambios) => props.alEditarDestino(destino, cambios)}
                alCambiarCerealLote={(lote, cereal) => props.alActualizarLote(lote, { cereal })}
                alEliminar={() => props.alEliminarDestino(destino)}
              />
            )}
            <ListaDescargas
              registros={registros}
              nombresLotes={etiquetasLotes}
              nombresPerfiles={props.nombresPerfiles}
              puedeEditar={props.esCarrero && !eliminado}
              puedeCambiarResponsable={!props.esCarrero && !eliminado && destinoPropio}
              integrantesTrabajo={props.integrantesTrabajo}
              ocupadoId={props.ocupado}
              alEditar={props.alEditarDescarga}
              alCambiarResponsable={props.alCambiarResponsableDescarga}
              alEliminar={props.alEliminarDescarga}
            />
            <ListaBitacora
              registros={bitacora}
              nombresPerfiles={props.nombresPerfiles}
              lotes={props.lotes}
              nombreDestino={destino.nombre}
            />
            {!eliminado && cerrado && (
              <ReactivarDestino
                destino={destino}
                ocupado={props.ocupado === destino.id}
                alReactivar={props.alReactivarDestino}
              />
            )}
          </div>
        )}
      </RecuadroDestino>
    )
  }

  const miembrosVisibles = props.miembros.filter(
    (miembro) => !miembro.archivado || miembro.trabajoId === trabajoId,
  )

  return (
    <main className={estilos.pagina}>
      <header className={estilos.encabezado}>
        <Marca soloIcono />
        <div className={estilos.accionesEncabezado}>
          <Boton variante="silenciosa" tamano="chico" type="button" onClick={props.alVolverAlMenu}>
            Trabajos
          </Boton>
          {props.esAdminDePrueba && props.miembro.rol === 'admin' && (
            <Boton variante="silenciosa" tamano="chico" type="button" onClick={props.alAlternarModoAdmin}>
              Ver como {props.modoAdmin === 'observador' ? 'carrero' : 'observador'}
            </Boton>
          )}
        </div>
      </header>

      <div className={estilos.contexto} aria-label="Campo y lote de trabajo">
        {props.esCarrero ? (
          <p className={estilos.dato}>
            <span>Campo:</span> <strong>{nombreCampo}</strong>
          </p>
        ) : (
          <label className={estilos.dato}>
            <span>Campo:</span>
            <select
              aria-label="Campo"
              value={trabajoId}
              onChange={(evento) => props.alCambiarTrabajo(evento.target.value)}
            >
              {miembrosVisibles.map((miembro) => (
                <option key={miembro.trabajoId} value={miembro.trabajoId}>
                  {etiquetaTrabajo(miembro)}
                </option>
              ))}
            </select>
          </label>
        )}
        {props.esCarrero && (
          <label className={estilos.dato}>
            <span>Lote:</span>
            <select
              aria-label="Lote"
              value={props.loteActivoId}
              disabled={lotesDisponibles.length === 0}
              onChange={(evento) => props.alCambiarLoteActivo(evento.target.value)}
            >
              {lotesDisponibles.length === 0 && <option value="">Creá un lote en “Nuevo”</option>}
              {lotesDisponibles.map((lote) => (
                <option key={lote.id} value={lote.id}>
                  {etiquetaLote(lote.id)}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <section className={estilos.tablero}>
        <h1 className="sr-only">{etiquetaTrabajo(props.miembro)}</h1>

        <Avisos error={props.error} aviso={props.aviso} />
        <Pestanas etiqueta="Secciones" opciones={pestanas} activa={pestana} alElegir={props.alCambiarPestana} />

        {pestana === 'nuevo' && props.esCarrero && (
          <>
            {primerLotePrimero && panelEstructura}
            <FormularioNuevoDestino
              tipoDestino={props.tipoDestino}
              nombreDestino={props.nombreDestino}
              capacidadCamion={props.capacidadCamion}
              humedadInicial={props.humedadInicial}
              ocupado={props.ocupado === 'destination'}
              cargando={props.cargando}
              puedeAbrir={Boolean(props.loteActivoId)}
              etiquetaLote={props.loteActivoId ? etiquetaLote(props.loteActivoId) : ''}
              alCambiarTipoDestino={props.alCambiarTipoDestino}
              alCambiarNombreDestino={props.alCambiarNombreDestino}
              alCambiarCapacidadCamion={props.alCambiarCapacidadCamion}
              alCambiarHumedadInicial={props.alCambiarHumedadInicial}
              alEnviar={props.alCrearDestino}
            />
            {!primerLotePrimero && panelEstructura}
          </>
        )}

        {pestana === 'activos' && (
          <ListaDestinos como="section" aria-live="polite">
            {props.destinosActivos.length === 0 ? (
              <EstadoVacio
                titulo="Todavía no hay destinos activos"
                descripcion={props.esCarrero ? 'Tocá “Nuevo” para abrir un camión, silo o silobolsa.' : 'Cuando el carrero abra un destino, va a aparecer acá.'}
              />
            ) : (
              props.destinosActivos.map((destino) => {
                const registros = props.descargasPorDestino.get(destino.id) ?? []
                return (
                  <TarjetaDestino
                    key={destino.id}
                    destino={destino}
                    ubicacion={`Lote: ${etiquetaLotesActivos(destino, registros)}`}
                    origen={etiquetaOrigen(destino)}
                    fijacion={
                      props.esCarrero && destino.trabajoId === trabajoId
                        ? {
                            fijado: destino.fijado,
                            alAlternar: () => props.alAlternarFijado(destino, !destino.fijado),
                          }
                        : undefined
                    }
                    loteDeCarga={props.loteActivoId ? etiquetaLote(props.loteActivoId) : ''}
                    cerealMezclado={cerealMezclado(destino)}
                    registros={registros}
                    kilosExtra={props.kilosAjenosPorDestino.get(destino.id) ?? 0}
                    esCarrero={props.esCarrero}
                    ocupado={props.ocupado === destino.id}
                    kilos={props.kilosDescarga[destino.id] ?? ''}
                    humedadCierre={props.humedadCierre[destino.id] ?? ''}
                    alCambiarKilos={(valor) => props.alCambiarKilos(destino.id, valor)}
                    alCambiarHumedadCierre={(valor) => props.alCambiarHumedadCierre(destino.id, valor)}
                    alAgregarDescarga={(kilos) => props.alAgregarDescarga(destino.id, kilos)}
                    alCerrar={(humedad) => props.alCerrarDestino(destino, humedad)}
                    alEliminar={() => props.alEliminarDestino(destino)}
                  />
                )
              })
            )}
          </ListaDestinos>
        )}

        {pestana === 'historial' && (
          <section aria-live="polite">
            {destinosHistorial.length === 0 ? (
              <EstadoVacio
                titulo="Todavía no hay destinos"
                descripcion="Acá vas a ver cada destino, activo o cerrado, con sus descargas."
              />
            ) : (
              <BuscadorDestinos
                destinos={destinosHistorial}
                lotes={props.lotes}
                idsLotesDe={(destino) =>
                  idsLotesDestino(destino, props.descargasPorDestino.get(destino.id) ?? [])
                }
                etiquetaLote={etiquetaLote}
                renderizar={(destino) => renderizarDestinoHistorial(destino, false)}
              />
            )}
          </section>
        )}

        {pestana === 'historial' && props.destinosEliminados.length > 0 && (
          <details className={estilos.eliminados}>
            <summary>Destinos eliminados ({props.destinosEliminados.length})</summary>
            <ListaDestinos className={estilos.listaEliminados}>
              {props.destinosEliminados.map((destino) => (
                <div className={estilos.eliminado} key={destino.id}>
                  {renderizarDestinoHistorial(destino, true)}
                  <Boton
                    variante="secundaria"
                    type="button"
                    disabled={props.ocupado === destino.id}
                    onClick={() => props.alRestaurarDestino(destino)}
                  >
                    {props.ocupado === destino.id ? 'Restaurando…' : 'Restaurar destino'}
                  </Boton>
                </div>
              ))}
            </ListaDestinos>
          </details>
        )}

        {pestana === 'historial' && props.esCarrero && (
          <details className={estilos.opciones}>
            <summary>Opciones del trabajo</summary>
            <div className={estilos.opcionesContenido}>
              <AjustesTrabajo
                key={trabajoId}
                miembro={props.miembro}
                ocupado={props.ocupado === 'group'}
                puedeEditar
                codigoAcotado
                tieneDestinosActivos={destinosActivosPropios.length > 0}
                alCopiarCodigoInvitacion={props.alCopiarCodigoInvitacion}
                alRenombrar={props.alRenombrarTrabajo}
                alArchivar={props.alArchivarTrabajo}
                alEliminar={props.alEliminarTrabajo}
              />
            </div>
          </details>
        )}

        {pestana === 'lotes' && !props.esCarrero && (
          <Panel como="div">
            <ResumenLotes
              lotes={props.lotes}
              destinos={destinosHistorial}
              descargasPorDestino={props.descargasPorDestino}
              puedeEditarHectareas
              ocupado={props.ocupado}
              alActualizarLote={props.alActualizarLote}
              descargasAjenas={props.descargasAjenas}
              alGuardarDescargaAjena={props.alGuardarDescargaAjena}
              alEliminarDescargaAjena={props.alEliminarDescargaAjena}
              nombreCampo={nombreCampo}
              nombresDestinos={nombresDestinos}
              nombresPerfiles={props.nombresPerfiles}
            />
          </Panel>
        )}

        {pestana === 'info' && !props.esCarrero && (
          <Panel className={estilos.informacion}>
            <h2>Información del trabajo</h2>
            <div className={estilos.resumen}>
              <div className={estilos.indicador}>
                <span>Kilos de este campo</span>
                <strong>{formatearKilos(props.kilosTotales)} kg</strong>
              </div>
              <div className={estilos.indicador}>
                <span>Destinos activos</span>
                <strong>{destinosActivosPropios.length}</strong>
              </div>
              <div className={estilos.conexion} role="status">
                <span className={unirClases(estilos.punto, props.enVivo && estilos.enLinea)} />
                {props.enVivo ? 'En línea' : 'Conectando'}
              </div>
            </div>
            <AjustesTrabajo
              key={trabajoId}
              miembro={props.miembro}
              ocupado={props.ocupado === 'group'}
              puedeEditar={false}
              tieneDestinosActivos={destinosActivosPropios.length > 0}
              alCopiarCodigoInvitacion={props.alCopiarCodigoInvitacion}
              alRenombrar={props.alRenombrarTrabajo}
              alArchivar={props.alArchivarTrabajo}
              alEliminar={props.alEliminarTrabajo}
            />
            {bitacoraTrabajo.length > 0 && (
              <ListaBitacora registros={bitacoraTrabajo} nombresPerfiles={props.nombresPerfiles} lotes={props.lotes} />
            )}
          </Panel>
        )}
      </section>
      <PieDePagina>
        <span>
          {props.nombreCompleto
            ? `Ingresaste como ${props.nombreCompleto}.`
            : 'Seguimiento de cosecha'}
        </span>
        <Boton
          variante="silenciosa" tamano="chico"
          type="button"
          disabled={props.ocupado === 'signout'}
          onClick={props.alCerrarSesion}
        >
          Cerrar sesión
        </Boton>
      </PieDePagina>
    </main>
  )
}
