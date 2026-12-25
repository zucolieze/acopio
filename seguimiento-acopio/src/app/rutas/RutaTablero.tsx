import { useEffect } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { PaginaTablero, esPestana, etiquetasDestino, pestanasDelTablero } from '@/features/cargas'
import { leerGuardado, guardar } from '@/shared/utils/almacenamiento'
import { mensajeDeError } from '@/shared/utils/errores'
import { esPatenteArgentina, esPatenteValida, normalizarPatente } from '@/shared/utils/patentes'
import { useContextoApp } from '../contextoApp'

/** `/trabajos/:trabajoId`: abre la última sección usada de ese trabajo. */
export function RutaTrabajo() {
  const { trabajoId = '' } = useParams()
  const guardada = leerGuardado<string>(`tab:${trabajoId}`)
  return <Navigate to={`/trabajos/${trabajoId}/${esPestana(guardada) ? guardada : 'activos'}`} replace />
}

/** `/trabajos/:trabajoId/:seccion`: el tablero de un trabajo en una de sus secciones. */
export function RutaTablero() {
  const {
    acceso,
    trabajos,
    cargas,
    modalidad,
    modoAdmin,
    alternarModoAdmin,
    nombresTrabajos,
    avisoApp,
    establecerAvisoApp,
    limpiarAvisos,
    cerrarSesion,
  } = useContextoApp()
  const navegar = useNavigate()
  const { trabajoId = '', seccion } = useParams()
  const miembroElegido = trabajos.miembros.find((miembro) => miembro.trabajoId === trabajoId)

  // Se recuerda la sección de cada trabajo para volver a ella.
  useEffect(() => {
    if (miembroElegido && esPestana(seccion)) guardar(`tab:${trabajoId}`, seccion)
  }, [miembroElegido, seccion, trabajoId])

  if (!miembroElegido) return <Navigate to="/trabajos" replace />
  if (!esPestana(seccion)) return <Navigate to={`/trabajos/${trabajoId}`} replace />

  const esTrabajoAdmin = acceso.esAdminDePrueba && miembroElegido.rol === 'admin'
  const esCarrero =
    (miembroElegido.rol === 'carrero' && modalidad !== 'observador') ||
    (esTrabajoAdmin && modoAdmin === 'carrero')

  // Cada rol tiene sus pestañas: una que no le corresponde lleva a Activos.
  if (!pestanasDelTablero(Boolean(esCarrero)).some((pestana) => pestana.id === seccion)) {
    return <Navigate to={`/trabajos/${trabajoId}/activos`} replace />
  }

  function manejarCerrarDestino(
    destino: Parameters<typeof cargas.cerrar>[0],
    humedad: string,
  ) {
    if (
      window.confirm(
        `¿Cerrar ${etiquetasDestino[destino.tipo]} ${destino.nombre}? Ya no se podrán cargar más kilos.`,
      )
    ) {
      void cargas.cerrar(destino, humedad)
    }
  }

  function manejarEliminarDestino(destino: Parameters<typeof cargas.eliminarDestino>[0]) {
    if (
      window.confirm(
        `¿Eliminar ${etiquetasDestino[destino.tipo]} ${destino.nombre}? El dato se ocultará del trabajo, pero quedará guardado.`,
      )
    ) {
      void cargas.eliminarDestino(destino)
    }
  }

  function manejarEliminarDescarga(descarga: Parameters<typeof cargas.eliminarDescarga>[0]) {
    if (
      window.confirm(
        `¿Eliminar la descarga de ${descarga.kilos.toLocaleString('es-AR')} kg? La eliminación quedará auditada.`,
      )
    ) {
      void cargas.eliminarDescarga(descarga)
    }
  }

  function manejarEliminarLote(lote: Parameters<typeof cargas.eliminarLote>[0]) {
    if (window.confirm(`¿Eliminar el lote ${lote.nombre}? Se conservarán sus destinos en el historial.`)) {
      void cargas.eliminarLote(lote)
    }
  }

  async function manejarEliminarTrabajo() {
    if (!miembroElegido) return
    if (
      !window.confirm(
        `¿Eliminar el trabajo ${miembroElegido.nombreTrabajo}? Ya no aparecerá en el menú, pero se conservará el historial.`,
      )
    ) {
      return
    }
    const quitado = await trabajos.eliminar(miembroElegido.trabajoId)
    if (quitado) {
      establecerAvisoApp('')
      void navegar('/trabajos')
    }
  }

  async function manejarArchivarTrabajo() {
    if (!miembroElegido) return
    if (
      !window.confirm(
        `¿Archivar el trabajo ${miembroElegido.nombreTrabajo}? Deja de aparecer en la lista, pero lo podés recuperar desde "Entrar a un trabajo".`,
      )
    ) {
      return
    }
    const archivado = await trabajos.archivar(miembroElegido.trabajoId, true)
    if (archivado) {
      establecerAvisoApp('')
      void navegar('/trabajos')
    }
  }

  async function manejarCopiarEnlaceInvitacion() {
    if (!miembroElegido) return
    const enlace = `${window.location.origin}/unirse/${encodeURIComponent(miembroElegido.codigoInvitacion)}`
    try {
      await navigator.clipboard.writeText(enlace)
      cargas.establecerAviso('Enlace copiado. Compartilo con quien necesite sumarse.')
      cargas.establecerError('')
    } catch (errorCopiar) {
      cargas.establecerError(mensajeDeError(errorCopiar))
    }
  }

  return (
    <PaginaTablero
      miembro={miembroElegido}
      miembros={trabajos.miembros}
      nombresTrabajos={nombresTrabajos}
      lotesPorId={cargas.lotesPorId}
      camposPorId={cargas.camposPorId}
      alArchivarTrabajo={() => void manejarArchivarTrabajo()}
      alAlternarFijado={(destino, fijado) => void cargas.establecerFijado(destino, fijado)}
      nombreCompleto={acceso.nombreCompleto}
      destinosActivos={cargas.destinosActivos}
      destinosCerrados={cargas.destinosCerrados}
      descargasPorDestino={cargas.descargasPorDestino}
      nombresPerfiles={cargas.nombresPerfiles}
      kilosTotales={cargas.kilosTotales}
      pestana={seccion}
      tipoDestino={cargas.tipoDestino}
      nombreDestino={cargas.nombreDestino}
      kilosDescarga={cargas.kilosDescarga}
      historialExpandido={cargas.historialExpandido}
      destinosEliminados={cargas.destinosEliminados}
      campos={cargas.campos}
      lotes={cargas.lotes}
      integrantesTrabajo={cargas.integrantesTrabajo}
      loteActivoId={cargas.loteActivoId}
      nombreLoteNuevo={cargas.nombreLoteNuevo}
      cerealLoteNuevo={cargas.cerealLoteNuevo}
      bitacora={cargas.bitacora}
      capacidadCamion={cargas.capacidadCamion}
      humedadInicial={cargas.humedadInicial}
      humedadCierre={cargas.humedadCierre}
      ocupado={
        trabajos.ocupado
          ? 'group'
          : cargas.ocupado || (acceso.ocupado === 'signout' ? 'signout' : '')
      }
      cargando={cargas.cargando}
      error={cargas.error || trabajos.error || acceso.error}
      aviso={avisoApp || cargas.aviso || trabajos.aviso || acceso.aviso}
      enVivo={cargas.enVivo}
      esCarrero={Boolean(esCarrero)}
      modoAdmin={modoAdmin}
      esAdminDePrueba={acceso.esAdminDePrueba}
      alCambiarTrabajo={(otroTrabajoId) => {
        limpiarAvisos()
        void navegar(`/trabajos/${otroTrabajoId}/activos`)
      }}
      alVolverAlMenu={() => {
        limpiarAvisos()
        void navegar('/trabajos')
      }}
      alAbrirReportes={() => {
        limpiarAvisos()
        void navegar(`/reportes?trabajo=${trabajoId}`)
      }}
      alCerrarSesion={cerrarSesion}
      alAlternarModoAdmin={alternarModoAdmin}
      alCopiarEnlaceInvitacion={() => void manejarCopiarEnlaceInvitacion()}
      alCambiarLoteActivo={cargas.elegirLote}
      alCambiarNombreLoteNuevo={cargas.establecerNombreLoteNuevo}
      alCambiarCerealLoteNuevo={cargas.establecerCerealLoteNuevo}
      alCrearLote={() => void cargas.crearLote()}
      alRenombrarLote={(lote, nombre) => void cargas.editarLote(lote, nombre)}
      alActualizarLote={(lote, cambios) => void cargas.actualizarDatosLote(lote, cambios)}
      descargasAjenas={cargas.descargasAjenas}
      kilosAjenosPorDestino={cargas.kilosAjenosPorDestino}
      alGuardarDescargaAjena={(existente, datos) => {
        limpiarAvisos()
        return cargas.guardarDescargaAjena(existente, datos)
      }}
      alEliminarDescargaAjena={(descargaAjena) => {
        if (window.confirm(`¿Eliminar la descarga ajena de ${descargaAjena.kilos.toLocaleString('es-AR')} kg?`)) {
          limpiarAvisos()
          void cargas.eliminarDescargaAjena(descargaAjena)
        }
      }}
      alEliminarLote={manejarEliminarLote}
      alRenombrarTrabajo={(nombre) => {
        if (miembroElegido) void trabajos.renombrar(miembroElegido.trabajoId, nombre)
      }}
      alEliminarTrabajo={() => void manejarEliminarTrabajo()}
      alCambiarPestana={(pestana) => {
        limpiarAvisos()
        cargas.establecerError('')
        void navegar(`/trabajos/${trabajoId}/${pestana}`, { replace: pestana === seccion })
      }}
      alCambiarTipoDestino={cargas.establecerTipoDestino}
      alCambiarNombreDestino={cargas.establecerNombreDestino}
      alCambiarCapacidadCamion={cargas.establecerCapacidadCamion}
      alCambiarHumedadInicial={cargas.establecerHumedadInicial}
      alCrearDestino={(tipo, nombre, capacidad, humedad) => {
        const patente = normalizarPatente(nombre)
        if (
          tipo === 'camion' &&
          esPatenteValida(patente) &&
          !esPatenteArgentina(patente) &&
          !window.confirm(
            `La patente ${patente} no tiene el formato argentino (ABC123 o AA123BB). ¿Es de otro país y la querés guardar así?`,
          )
        ) {
          return
        }
        void cargas.crear(tipo, nombre, capacidad, humedad)
      }}
      alCambiarKilos={(destinoId, valor) =>
        cargas.establecerKilosDescarga((valores) => ({ ...valores, [destinoId]: valor }))
      }
      alAgregarDescarga={(destinoId, kilos) => void cargas.agregar(destinoId, kilos)}
      alCerrarDestino={manejarCerrarDestino}
      alCambiarHumedadCierre={(destinoId, valor) =>
        cargas.establecerHumedadCierre((valores) => ({ ...valores, [destinoId]: valor }))
      }
      alEditarDescarga={(descarga, kilos, fecha) => void cargas.editarDescarga(descarga, kilos, fecha)}
      alCambiarResponsableDescarga={(descarga, usuarioId) =>
        void cargas.actualizarResponsableDescarga(descarga, usuarioId)
      }
      alEliminarDescarga={manejarEliminarDescarga}
      alEditarDestino={(destino, cambios) =>
        void cargas.editarDestino(destino, cambios)
      }
      alEliminarDestino={manejarEliminarDestino}
      alRestaurarDestino={(destino) => void cargas.restaurarDestino(destino)}
      alReactivarDestino={(destino, humedadInicial) =>
        void cargas.reactivarDestino(destino, humedadInicial)
      }
      alAlternarHistorial={cargas.establecerHistorialExpandido}
    />
  )
}
