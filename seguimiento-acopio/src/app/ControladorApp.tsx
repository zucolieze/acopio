import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { Panel } from '@/shared/ui/Panel'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import type { RolIntegrante } from '@/shared/types/dominio'
import {
  PaginaAcceso,
  PaginaModalidad,
  PaginaNombrePerfil,
  PaginaCambioClave,
  useAcceso,
} from '@/features/acceso'
import { useTrabajos, PaginaTrabajos } from '@/features/trabajos'
import { PaginaTablero, etiquetasDestino, useCargas } from '@/features/cargas'
import type { Pestana } from '@/features/cargas'
import type { PantallaApp, Modalidad } from '@/shared/types/aplicacion'
import { mensajeDeError } from '@/shared/utils/errores'
import { borrarGuardados, leerGuardado, guardar } from '@/shared/utils/almacenamiento'
import { esPatenteArgentina, esPatenteValida, normalizarPatente } from '@/shared/utils/patentes'

// Forma en que se guarda la navegación en el navegador de cada persona. Estos
// nombres son claves ya guardadas en sus dispositivos: no se renombran.
type NavegacionGuardada = {
  userId: string
  screen: PantallaApp
  selectedMode: Modalidad | null
  adminMode: 'observador' | 'carrero'
  activeGroupId: string
}

function rolParaModalidad(modalidad: Modalidad, esAdminDePrueba: boolean): RolIntegrante {
  if (esAdminDePrueba || modalidad === 'admin') return 'admin'
  return modalidad === 'carrero' ? 'carrero' : 'observador'
}

export default function ControladorApp() {
  const acceso = useAcceso()
  const trabajos = useTrabajos(acceso.conexion, acceso.sesion?.user.id)
  const [pantalla, establecerPantalla] = useState<PantallaApp>('login')
  const [modalidadElegida, establecerModalidadElegida] = useState<Modalidad | null>(null)
  const [modoAdmin, establecerModoAdmin] = useState<'observador' | 'carrero'>('observador')
  const [trabajoActivoId, establecerTrabajoActivoId] = useState('')
  const [accionMenu, establecerAccionMenu] = useState<'crear' | 'elegir' | 'sumarme' | null>(null)
  const [trabajoMenuId, establecerTrabajoMenuId] = useState('')
  const [nombreTrabajo, establecerNombreTrabajo] = useState('')
  const [codigoInvitacion, establecerCodigoInvitacion] = useState('')
  const [errorApp, establecerErrorApp] = useState('')
  const [avisoApp, establecerAvisoApp] = useState('')

  // Trabajos donde la persona es carrero: de ahí salen los destinos fijados.
  const claveTrabajosConFijados = trabajos.miembros
    .filter(
      (miembro) =>
        !miembro.archivado &&
        (miembro.rol === 'carrero' ||
          (miembro.rol === 'admin' && acceso.esAdminDePrueba)),
    )
    .map((miembro) => miembro.trabajoId)
    .sort()
    .join(',')
  const nombresTrabajos = useMemo(
    () =>
      Object.fromEntries(
        trabajos.miembros.map((miembro) => [miembro.trabajoId, miembro.nombreTrabajo]),
      ),
    [trabajos.miembros],
  )

  const cargas = useCargas(
    acceso.conexion,
    pantalla === 'trabajo' ? trabajoActivoId : '',
    acceso.sesion?.user.id,
    claveTrabajosConFijados,
  )
  const miembroElegido = trabajos.miembros.find(
    (miembro) => miembro.trabajoId === trabajoActivoId,
  )
  const esTrabajoAdmin =
    acceso.esAdminDePrueba && miembroElegido?.rol === 'admin'
  const esCarrero =
    (miembroElegido?.rol === 'carrero' && modalidadElegida !== 'observador') ||
    (esTrabajoAdmin && modoAdmin === 'carrero')

  // El botón "atrás" del celular vuelve a la vista anterior (pantalla y
  // pestaña) en lugar de cerrar la app.
  const volviendoAtras = useRef(false)
  const establecerPestanaRef = useRef(cargas.establecerPestana)
  establecerPestanaRef.current = cargas.establecerPestana
  const pestanaHistorial = pantalla === 'trabajo' ? cargas.pestana : null

  useEffect(() => {
    if (pantalla === 'login') return
    const estado = { acopio: true, pantalla, trabajoActivoId, pestana: pestanaHistorial }
    if (volviendoAtras.current) {
      volviendoAtras.current = false
      window.history.replaceState(estado, '')
      return
    }
    const actual = window.history.state as typeof estado | null
    if (!actual?.acopio) {
      window.history.replaceState(estado, '')
    } else if (
      actual.pantalla !== pantalla ||
      actual.trabajoActivoId !== trabajoActivoId ||
      actual.pestana !== pestanaHistorial
    ) {
      window.history.pushState(estado, '')
    }
  }, [trabajoActivoId, pestanaHistorial, pantalla])

  useEffect(() => {
    function manejarVolver(evento: PopStateEvent) {
      const estado = evento.state as {
        acopio?: boolean
        pantalla: PantallaApp
        trabajoActivoId: string
        pestana: Pestana | null
      } | null
      if (!estado?.acopio || estado.pantalla === 'login') return
      volviendoAtras.current = true
      establecerPantalla(estado.pantalla)
      establecerTrabajoActivoId(estado.trabajoActivoId)
      establecerAccionMenu(null)
      if (estado.pestana) establecerPestanaRef.current(estado.pestana)
    }
    window.addEventListener('popstate', manejarVolver)
    return () => window.removeEventListener('popstate', manejarVolver)
  }, [])

  function limpiarAvisos() {
    establecerAvisoApp('')
    acceso.establecerAviso('')
    trabajos.establecerAviso('')
    cargas.establecerAviso('')
  }

  useEffect(() => {
    if (acceso.sesion) {
      if (pantalla === 'login') {
        const guardado = leerGuardado<NavegacionGuardada>('navegacion')
        const restaurar =
          guardado?.userId === acceso.sesion.user.id && guardado.screen !== 'login'
            ? guardado
            : null
        establecerPantalla(restaurar?.screen ?? 'modalidad')
        establecerModalidadElegida(restaurar?.selectedMode ?? null)
        establecerModoAdmin(restaurar?.adminMode ?? 'observador')
        establecerTrabajoActivoId(restaurar?.activeGroupId ?? '')
        establecerErrorApp('')
        establecerAvisoApp('')
      }
    } else {
      establecerPantalla('login')
      establecerModalidadElegida(null)
      establecerTrabajoActivoId('')
      establecerAccionMenu(null)
      establecerAvisoApp('')
    }
  }, [acceso.sesion, pantalla])

  const { establecerAviso: establecerAvisoAcceso } = acceso
  const { establecerAviso: establecerAvisoTrabajos } = trabajos
  const { establecerAviso: establecerAvisoCargas } = cargas
  const usuarioSesionId = acceso.sesion?.user.id

  useEffect(() => {
    establecerErrorApp('')
    establecerAvisoApp('')
    establecerAvisoAcceso('')
    establecerAvisoTrabajos('')
    establecerAvisoCargas('')
  }, [usuarioSesionId, establecerAvisoAcceso, establecerAvisoTrabajos, establecerAvisoCargas])

  useEffect(() => {
    const usuarioId = acceso.sesion?.user.id
    if (!usuarioId || pantalla === 'login') return
    guardar('navegacion', {
      userId: usuarioId,
      screen: pantalla,
      selectedMode: modalidadElegida,
      adminMode: modoAdmin,
      activeGroupId: trabajoActivoId,
    } satisfies NavegacionGuardada)
  }, [trabajoActivoId, modoAdmin, acceso.sesion?.user.id, pantalla, modalidadElegida])

  useEffect(() => {
    if (trabajos.miembros.length === 0) return
    const miembrosActivos = trabajos.miembros.filter((miembro) => !miembro.archivado)
    establecerTrabajoMenuId((actual) =>
      miembrosActivos.some((miembro) => miembro.trabajoId === actual)
        ? actual
        : (miembrosActivos[0]?.trabajoId ?? ''),
    )
    establecerTrabajoActivoId((actual) =>
      trabajos.miembros.some((miembro) => miembro.trabajoId === actual)
        ? actual
        : (trabajos.miembros[0]?.trabajoId ?? ''),
    )
  }, [trabajos.miembros])

  function manejarElegirModalidad(modalidad: Modalidad) {
    limpiarAvisos()
    establecerModalidadElegida(modalidad)
    establecerModoAdmin(modalidad === 'carrero' ? 'carrero' : 'observador')
    establecerAccionMenu(null)
    establecerTrabajoMenuId(trabajos.miembros.find((miembro) => !miembro.archivado)?.trabajoId ?? '')
    establecerPantalla('menu')
    establecerErrorApp('')
    establecerAvisoApp('')
  }

  function manejarEntrarATrabajo() {
    if (!trabajos.miembros.some((miembro) => miembro.trabajoId === trabajoMenuId)) {
      establecerErrorApp('Elegí un trabajo en el que ya participás.')
      return
    }
    limpiarAvisos()
    establecerTrabajoActivoId(trabajoMenuId)
    establecerPantalla('trabajo')
    establecerAccionMenu(null)
    cargas.establecerPestana('activos')
    establecerErrorApp('')
    establecerAvisoApp('')
  }

  async function manejarCrearTrabajo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!modalidadElegida || modalidadElegida === 'observador' || !acceso.sesion) return
    limpiarAvisos()
    const trabajoId = await trabajos.crear(
      nombreTrabajo.trim(),
      rolParaModalidad(modalidadElegida, acceso.esAdminDePrueba),
    )
    if (!trabajoId) return
    trabajos.establecerAviso('')
    establecerAvisoApp('Trabajo creado. Ya podés compartir el código de invitación.')
    establecerNombreTrabajo('')
    establecerTrabajoActivoId(trabajoId)
    establecerAccionMenu(null)
    establecerPantalla('trabajo')
    guardar(`tab:${trabajoId}`, 'nuevo')
  }

  async function manejarUnirseATrabajo(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!modalidadElegida) return
    limpiarAvisos()
    const trabajoId = await trabajos.unirse(
      codigoInvitacion.trim().toUpperCase(),
      rolParaModalidad(modalidadElegida, acceso.esAdminDePrueba),
    )
    if (!trabajoId) return
    trabajos.establecerAviso('')
    establecerAvisoApp('Te sumaste al trabajo.')
    establecerCodigoInvitacion('')
    establecerTrabajoActivoId(trabajoId)
    establecerAccionMenu(null)
    establecerPantalla('trabajo')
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
      establecerPantalla('menu')
      establecerTrabajoActivoId('')
      establecerAvisoApp('')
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
      establecerPantalla('menu')
      establecerTrabajoActivoId('')
      establecerAvisoApp('')
    }
  }

  async function manejarCopiarCodigoInvitacion() {
    if (!miembroElegido) return
    try {
      await navigator.clipboard.writeText(miembroElegido.codigoInvitacion)
      cargas.establecerAviso('Código copiado. Compartilo con quien necesite sumarse.')
      cargas.establecerError('')
    } catch (errorCopiar) {
      cargas.establecerError(mensajeDeError(errorCopiar))
    }
  }

  function manejarCerrarSesion() {
    limpiarAvisos()
    borrarGuardados()
    void acceso.manejarCerrarSesion()
  }

  if (acceso.errorConfiguracion) {
    return (
      <PaginaCentrada>
        <Marca soloIcono />
        <Panel>
          <h1>Falta conectar la base</h1>
          <p>{acceso.errorConfiguracion}</p>
          <TextoSuave>
            Revisá el archivo <code>.env.local</code> dentro de
            <code> seguimiento-acopio/</code>.
          </TextoSuave>
        </Panel>
      </PaginaCentrada>
    )
  }

  if (acceso.iniciando || !acceso.conexion) {
    return (
      <PaginaCentrada>
        <Marca soloIcono />
        <p role="status">Cargando Acopio…</p>
      </PaginaCentrada>
    )
  }

  if (!acceso.sesion) {
    return (
      <PaginaAcceso
        modo={acceso.modoAcceso}
        correo={acceso.correo}
        clave={acceso.clave}
        nombreCompleto={acceso.fullNameInput}
        ocupado={acceso.ocupado === 'auth'}
        error={acceso.error}
        aviso={acceso.aviso}
        enlaceEnviadoA={acceso.enlaceEnviadoA}
        reenvioEn={acceso.reenvioEn}
        alCambiarModo={acceso.establecerModoAcceso}
        alCambiarCorreo={acceso.establecerCorreo}
        alCambiarClave={acceso.establecerClave}
        alCambiarNombreCompleto={acceso.establecerNombreCompleto}
        alIngresarConGoogle={() => void acceso.manejarGoogle()}
        alEnviarEnlaceIngreso={(evento) => void acceso.manejarEnlaceIngreso(evento)}
        alReenviarEnlaceIngreso={() => void acceso.manejarReenviarEnlaceIngreso()}
        alIniciarSesion={(evento) => void acceso.manejarIniciarSesion(evento)}
        alCrearCuenta={(evento) => void acceso.manejarCrearCuenta(evento)}
        alRecuperar={(evento) => void acceso.manejarRecuperar(evento)}
      />
    )
  }

  if (acceso.recuperando) {
    return (
      <PaginaCambioClave
        ocupado={acceso.ocupado === 'auth'}
        error={acceso.error}
        alEnviar={(valor) => void acceso.manejarCambiarClave(valor)}
      />
    )
  }

  if (acceso.necesitaNombre && !acceso.cargandoCuenta) {
    return (
      <PaginaNombrePerfil
        ocupado={acceso.ocupado === 'auth'}
        error={acceso.error}
        alEnviar={(valor) => void acceso.manejarGuardarNombre(valor)}
      />
    )
  }

  if (
    (acceso.cargandoCuenta || trabajos.cargando) &&
    trabajos.miembros.length === 0
  ) {
    return (
      <PaginaCentrada>
        <Marca soloIcono />
        <p role="status">Cargando tus trabajos…</p>
        <Avisos error={acceso.error || trabajos.error} aviso={acceso.aviso || trabajos.aviso} />
      </PaginaCentrada>
    )
  }

  if (pantalla === 'modalidad') {
    return (
      <PaginaModalidad
        nombreBienvenida={acceso.nombreBienvenida}
        esAdminDePrueba={acceso.esAdminDePrueba}
        ocupado={acceso.ocupado === 'signout'}
        error={acceso.error || trabajos.error}
        aviso={acceso.aviso || trabajos.aviso || cargas.aviso}
        alElegirModalidad={manejarElegirModalidad}
        alCerrarSesion={manejarCerrarSesion}
      />
    )
  }

  if (pantalla === 'menu' || !miembroElegido) {
    return (
      <PaginaTrabajos
        modalidad={modalidadElegida}
        accion={accionMenu}
        miembros={trabajos.miembros}
        trabajoElegidoId={trabajoMenuId}
        nombreTrabajo={nombreTrabajo}
        codigoInvitacion={codigoInvitacion}
        ocupado={trabajos.ocupado || acceso.ocupado === 'signout'}
        error={errorApp || trabajos.error || acceso.error}
        aviso={avisoApp || trabajos.aviso || acceso.aviso || cargas.aviso}
        alCambiarAccion={(accion) => {
          limpiarAvisos()
          establecerAccionMenu(accion)
          establecerErrorApp('')
        }}
        alCambiarTrabajoElegido={(trabajoId) => {
          limpiarAvisos()
          establecerTrabajoMenuId(trabajoId)
        }}
        alCambiarNombreTrabajo={establecerNombreTrabajo}
        alCambiarCodigoInvitacion={establecerCodigoInvitacion}
        alCrear={(evento) => void manejarCrearTrabajo(evento)}
        alUnirse={(evento) => void manejarUnirseATrabajo(evento)}
        alEntrar={manejarEntrarATrabajo}
        alDesarchivar={(trabajoId) => {
          limpiarAvisos()
          void trabajos.archivar(trabajoId, false).then((correcto) => {
            if (correcto) establecerTrabajoMenuId(trabajoId)
          })
        }}
        alCambiarModalidad={() => {
          limpiarAvisos()
          establecerPantalla('modalidad')
        }}
        alCerrarSesion={manejarCerrarSesion}
      />
    )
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
      pestana={cargas.pestana}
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
      alCambiarTrabajo={(trabajoId) => {
        limpiarAvisos()
        establecerTrabajoActivoId(trabajoId)
        cargas.establecerPestana('activos')
      }}
      alVolverAlMenu={() => {
        limpiarAvisos()
        establecerPantalla('menu')
        establecerAccionMenu(null)
        establecerErrorApp('')
        establecerAvisoApp('')
      }}
      alCerrarSesion={manejarCerrarSesion}
      alAlternarModoAdmin={() => {
        limpiarAvisos()
        establecerModoAdmin((actual) =>
          actual === 'observador' ? 'carrero' : 'observador',
        )
      }}
      alCopiarCodigoInvitacion={() => void manejarCopiarCodigoInvitacion()}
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
        cargas.establecerPestana(pestana)
        cargas.establecerError('')
        cargas.establecerAviso('')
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
