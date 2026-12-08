import { formatearKilos } from '@/shared/utils/formato'
import { formatearHumedad } from '@/shared/utils/humedad'
import type { RegistroBitacora, Lote } from '../tipos'
import estilos from './ListaBitacora.module.css'

const etiquetasCampos: Record<string, string> = {
  kilos: 'Kilos',
  fecha: 'Fecha de descarga',
  nombre: 'Nombre',
  loteId: 'Lote',
  tipo: 'Tipo de destino',
  capacidadKilos: 'Límite del camión',
  creadoPor: 'Responsable de la descarga',
  humedadInicial: 'Humedad inicial',
  humedadInicialEn: 'Fecha de humedad inicial',
  humedadCierre: 'Humedad de cierre',
  humedadCierreEn: 'Fecha de humedad de cierre',
  cerradoEn: 'Fecha de cierre',
  estado: 'Estado',
  eliminadoEn: 'Eliminación',
  cereal: 'Cereal',
}

type PropsListaBitacora = {
  registros: RegistroBitacora[]
  nombresPerfiles: Record<string, string>
  lotes?: Lote[]
  nombreDestino?: string
}

export function ListaBitacora({
  registros,
  nombresPerfiles,
  lotes = [],
  nombreDestino,
}: PropsListaBitacora) {
  const eliminaciones = registros.filter((registro) => registro.accion === 'eliminar')
  if (eliminaciones.length === 0) return null

  return (
    <details className={estilos.desplegable}>
      <summary>Eliminaciones ({eliminaciones.length})</summary>
      <section className={estilos.historial}>
      <ul>
        {eliminaciones.map((registro) => (
          <li key={registro.id}>
            <div>
              <strong>
                Se eliminó {etiquetaEntidad(registro.tipoEntidad)}
                {registro.tipoEntidad === 'carga' && nombreDestino
                  ? ` de ${nombreDestino}`
                  : ''}
              </strong>
              <span>
                {new Date(registro.ocurrioEn).toLocaleString('es-AR')} ·{' '}
                {registro.actorId
                  ? nombresPerfiles[registro.actorId] ?? 'Integrante del grupo'
                  : 'Integrante del grupo'}
              </span>
            </div>
            <ul className={estilos.cambios}>
              {Object.entries(registro.cambios).map(([campo, valores]) => (
                <li key={campo}>
                  {etiquetasCampos[campo] ?? campo}:{' '}
                  {mostrarValor(campo, valores.despues, lotes, nombresPerfiles)}
                </li>
              ))}
            </ul>
            {registro.diferenciaKilos !== null && registro.diferenciaKilos !== 0 && (
              <p className={estilos.diferencia}>
                Diferencia: {registro.diferenciaKilos > 0 ? '+' : ''}
                {formatearKilos(registro.diferenciaKilos)} kg
              </p>
            )}
          </li>
        ))}
      </ul>
      </section>
    </details>
  )
}

function etiquetaEntidad(entidad: RegistroBitacora['tipoEntidad']) {
  switch (entidad) {
    case 'carga':
      return 'descarga'
    case 'campo':
      return 'campo'
    case 'destino':
      return 'destino'
    case 'lote':
      return 'lote'
    case 'trabajo':
      return 'trabajo'
  }
}

function mostrarValor(
  campo: string,
  valor: unknown,
  lotes: Lote[],
  nombresPerfiles: Record<string, string>,
) {
  if (valor === null || valor === undefined) return 'vacío'
  if (campo === 'creadoPor') {
    return nombresPerfiles[String(valor)] ?? 'Integrante del grupo'
  }
  if (campo.endsWith('En') || campo === 'fecha') {
    const leido = new Date(String(valor))
    return Number.isNaN(leido.getTime()) ? String(valor) : leido.toLocaleString('es-AR')
  }
  if (campo === 'kilos' || campo === 'capacidadKilos') return formatearKilos(Number(valor))
  if (campo.includes('humedad') && !campo.endsWith('En')) return formatearHumedad(Number(valor))
  if (campo === 'tipo') {
    return valor === 'camion' ? 'Camión' : valor === 'silo' ? 'Silo' : 'Silobolsa'
  }
  if (campo === 'loteId') {
    return lotes.find((lote) => lote.id === valor)?.nombre ?? 'Lote eliminado'
  }
  if (campo === 'estado') return valor === 'cerrado' ? 'Cerrado' : 'Activo'
  if (campo === 'eliminadoEn') return valor === null ? 'No eliminado' : 'Eliminado'
  return String(valor)
}
