import { useNavigate, useSearchParams } from 'react-router'
import { PaginaReportes, useReportes } from '@/features/reportes'
import { useContextoApp } from '../contextoApp'

/**
 * `/reportes`: tabla de pesadas y destinos de todos los trabajos de la
 * persona, con exportación a Excel. Con `?trabajo=<id>` arranca filtrada por
 * ese trabajo y "Volver" lleva a él.
 */
export function RutaReportes() {
  const { acceso, trabajos, limpiarAvisos } = useContextoApp()
  const reportes = useReportes(acceso.conexion, acceso.sesion?.user.id)
  const navegar = useNavigate()
  const [parametros] = useSearchParams()
  const trabajoId = parametros.get('trabajo') ?? ''
  const vieneDeUnTrabajo = trabajos.miembros.some(
    (miembro) => miembro.trabajoId === trabajoId && !miembro.archivado,
  )

  return (
    <PaginaReportes
      pesadas={reportes.pesadas}
      destinos={reportes.destinos}
      cargando={reportes.cargando}
      actualizando={reportes.actualizando}
      error={reportes.error}
      trabajoInicialId={trabajoId}
      etiquetaVolver={vieneDeUnTrabajo ? 'Volver al trabajo' : 'Trabajos'}
      alVolver={() => {
        limpiarAvisos()
        void navegar(vieneDeUnTrabajo ? `/trabajos/${trabajoId}` : '/trabajos')
      }}
      alActualizar={reportes.actualizar}
    />
  )
}
