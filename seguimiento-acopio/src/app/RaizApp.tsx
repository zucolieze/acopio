import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Outlet, useLocation, useMatch, useNavigate } from 'react-router'
import { Marca } from '@/shared/ui/Marca'
import { Panel } from '@/shared/ui/Panel'
import { SEGUNDOS_AVISO } from '@/shared/ui/Aviso'
import { AvisoSinConexion } from '@/shared/ui/AvisoSinConexion'
import { useEnLinea } from '@/shared/hooks/useEnLinea'
import { PaginaSinConexion } from './PaginaSinConexion'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import type { Modalidad, PantallaApp } from '@/shared/types/aplicacion'
import { borrarGuardados } from '@/shared/utils/almacenamiento'
import { useAcceso } from '@/features/acceso'
import { useTrabajos } from '@/features/trabajos'
import { useCargas } from '@/features/cargas'
import type { Pestana } from '@/features/cargas'
import { ContextoApp, type ValorContextoApp } from './contextoApp'
import { guardarNavegacion, leerEleccionGuardada, type Eleccion } from './navegacionGuardada'

/**
 * Ruta raíz: mantiene la sesión, los trabajos y la actividad del trabajo
 * abierto, y los comparte con las rutas hijas por `ContextoApp`.
 */
export function RaizApp() {
  const acceso = useAcceso()
  const usuarioId = acceso.sesion?.user.id
  const trabajos = useTrabajos(acceso.conexion, usuarioId)
  const navegar = useNavigate()
  const { pathname } = useLocation()
  const clienteConsultas = useQueryClient()

  // El trabajo sale de la URL, pero solo se abre si la persona participa.
  const trabajoIdUrl = useMatch('/trabajos/:trabajoId/*')?.params.trabajoId ?? ''
  const trabajoActivoId = trabajos.miembros.some(
    (miembro) => miembro.trabajoId === trabajoIdUrl,
  )
    ? trabajoIdUrl
    : ''

  // Modalidad y modo admin: lo elegido en esta sesión o, si no, lo guardado
  // en el dispositivo para esta persona.
  const eleccionGuardada = useMemo(() => leerEleccionGuardada(usuarioId), [usuarioId])
  const [eleccion, establecerEleccion] = useState<Eleccion | null>(null)
  const eleccionActual = eleccion?.usuarioId === usuarioId ? eleccion : eleccionGuardada
  const modalidad = eleccionActual?.modalidad ?? null
  const modoAdmin = eleccionActual?.modoAdmin ?? 'observador'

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

  // Después de una acción que termina tarde (por ejemplo, crear un lote), solo
  // se cambia de pestaña si la persona sigue en ese mismo trabajo.
  const trabajoActivoRef = useRef(trabajoActivoId)
  useEffect(() => {
    trabajoActivoRef.current = trabajoActivoId
  }, [trabajoActivoId])
  const navegarAPestana = useCallback(
    (trabajoId: string, pestana: Pestana) => {
      if (trabajoActivoRef.current !== trabajoId) return
      const destino = `/trabajos/${trabajoId}/${pestana}`
      // Si ya está en esa pestaña, no se suma otra entrada al historial.
      void navegar(destino, { replace: window.location.pathname === destino })
    },
    [navegar],
  )

  const cargas = useCargas(
    acceso.conexion,
    trabajoActivoId,
    usuarioId,
    claveTrabajosConFijados,
    navegarAPestana,
  )

  const [avisoApp, establecerAvisoApp] = useState('')

  const { establecerAviso: establecerAvisoAcceso } = acceso
  const { establecerAviso: establecerAvisoTrabajos } = trabajos
  const { establecerAviso: establecerAvisoCargas } = cargas

  useEffect(() => {
    establecerAvisoApp('')
    establecerAvisoAcceso('')
    establecerAvisoTrabajos('')
    establecerAvisoCargas('')
  }, [usuarioId, establecerAvisoAcceso, establecerAvisoTrabajos, establecerAvisoCargas])

  // El aviso de la app ("Trabajo creado…", "Te sumaste al trabajo") va primero
  // en cada pantalla: si quedara guardado después de ocultarse, taparía los
  // avisos siguientes. Se borra a los 10 segundos, cuando se oculta, o apenas
  // llega un aviso nuevo de otra feature.
  useEffect(() => {
    if (!avisoApp) return
    const temporizador = window.setTimeout(() => establecerAvisoApp(''), SEGUNDOS_AVISO * 1000)
    return () => window.clearTimeout(temporizador)
  }, [avisoApp])
  const avisoDeFeatures = cargas.aviso || trabajos.aviso || acceso.aviso
  const [avisoDeFeaturesAnterior, establecerAvisoDeFeaturesAnterior] = useState(avisoDeFeatures)
  if (avisoDeFeatures !== avisoDeFeaturesAnterior) {
    establecerAvisoDeFeaturesAnterior(avisoDeFeatures)
    if (avisoDeFeatures && avisoApp) establecerAvisoApp('')
  }

  // Sin red: si todavía no se pudo cargar nada, se ve "No hay conexión" en
  // lugar de los errores de cada pantalla. Si la app ya se estaba usando, solo
  // aparece una franja arriba, así no se pierde lo que se estaba escribiendo.
  const enLinea = useEnLinea()
  const [yaCargo, establecerYaCargo] = useState(false)
  if (!yaCargo && acceso.sesion && trabajos.listo && !trabajos.error) establecerYaCargo(true)

  // Recuerda dónde está la persona para volver ahí al reabrir la app.
  const pantalla: PantallaApp | null =
    pathname === '/modalidad'
      ? 'modalidad'
      : pathname === '/trabajos'
        ? 'menu'
        : trabajoActivoId
          ? 'trabajo'
          : null
  useEffect(() => {
    if (!usuarioId || !pantalla) return
    guardarNavegacion(usuarioId, pantalla, eleccionActual, trabajoActivoId)
  }, [usuarioId, pantalla, eleccionActual, trabajoActivoId])

  function limpiarAvisos() {
    establecerAvisoApp('')
    acceso.establecerAviso('')
    trabajos.establecerAviso('')
    cargas.establecerAviso('')
  }

  function elegirModalidad(modalidadElegida: Modalidad) {
    if (!usuarioId) return
    limpiarAvisos()
    establecerEleccion({
      usuarioId,
      modalidad: modalidadElegida,
      modoAdmin: modalidadElegida === 'carrero' ? 'carrero' : 'observador',
    })
    void navegar('/trabajos')
  }

  function alternarModoAdmin() {
    if (!usuarioId) return
    limpiarAvisos()
    establecerEleccion({
      usuarioId,
      modalidad,
      modoAdmin: modoAdmin === 'observador' ? 'carrero' : 'observador',
    })
  }

  function cerrarSesion() {
    limpiarAvisos()
    borrarGuardados()
    establecerEleccion(null)
    // Sin sesión no quedan datos de la cuenta en la caché del dispositivo.
    void acceso.manejarCerrarSesion().then(() => clienteConsultas.clear())
  }

  async function eliminarCuenta() {
    limpiarAvisos()
    const eliminada = await acceso.manejarEliminarCuenta()
    if (!eliminada) return
    borrarGuardados()
    establecerEleccion(null)
    // Primero se sale de las rutas con sesión, así la guarda no lleva al
    // ingreso; después se cierra la sesión, que ya no sirve, y se vacía la caché.
    // El servidor responde 403 al cierre (el usuario ya no existe) y
    // supabase-js borra la sesión del dispositivo igual.
    void navegar('/eliminar-cuenta', { replace: true, state: { cuentaEliminada: true } })
    await acceso.manejarCerrarSesion()
    clienteConsultas.clear()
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

  if (!enLinea && !yaCargo) return <PaginaSinConexion />

  // Mientras Supabase lee la sesión (y el token que trae la URL al volver de
  // Google o de un enlace por correo) no se redirige a ninguna parte.
  if (acceso.iniciando || !acceso.conexion) {
    return (
      <PaginaCentrada>
        <Marca soloIcono />
        <p role="status">Cargando Acopio…</p>
      </PaginaCentrada>
    )
  }

  const valor: ValorContextoApp = {
    acceso,
    trabajos,
    cargas,
    modalidad,
    modoAdmin,
    elegirModalidad,
    alternarModoAdmin,
    trabajoActivoId,
    nombresTrabajos,
    avisoApp,
    establecerAvisoApp,
    limpiarAvisos,
    cerrarSesion,
    eliminarCuenta: () => void eliminarCuenta(),
  }

  return (
    <ContextoApp.Provider value={valor}>
      {!enLinea && <AvisoSinConexion />}
      <Outlet />
    </ContextoApp.Provider>
  )
}
