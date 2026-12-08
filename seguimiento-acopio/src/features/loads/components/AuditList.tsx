import { formatearKilos } from '@/shared/utils/formato'
import { formatearHumedad } from '@/shared/utils/humedad'
import type { RegistroBitacora, Lote } from '../types'
import estilos from './AuditList.module.css'

const fieldLabels: Record<string, string> = {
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

type AuditListProps = {
  entries: RegistroBitacora[]
  profileNames: Record<string, string>
  lots?: Lote[]
  destinationName?: string
}

export function AuditList({
  entries,
  profileNames,
  lots = [],
  destinationName,
}: AuditListProps) {
  const deletions = entries.filter((entry) => entry.accion === 'eliminar')
  if (deletions.length === 0) return null

  return (
    <details className={estilos.desplegable}>
      <summary>Eliminaciones ({deletions.length})</summary>
      <section className={estilos.historial}>
      <ul>
        {deletions.map((entry) => (
          <li key={entry.id}>
            <div>
              <strong>
                Se eliminó {entityLabel(entry.tipoEntidad)}
                {entry.tipoEntidad === 'carga' && destinationName
                  ? ` de ${destinationName}`
                  : ''}
              </strong>
              <span>
                {new Date(entry.ocurrioEn).toLocaleString('es-AR')} ·{' '}
                {entry.actorId
                  ? profileNames[entry.actorId] ?? 'Integrante del grupo'
                  : 'Integrante del grupo'}
              </span>
            </div>
            <ul className={estilos.cambios}>
              {Object.entries(entry.cambios).map(([field, values]) => (
                <li key={field}>
                  {fieldLabels[field] ?? field}:{' '}
                  {displayValue(field, values.despues, lots, profileNames)}
                </li>
              ))}
            </ul>
            {entry.diferenciaKilos !== null && entry.diferenciaKilos !== 0 && (
              <p className={estilos.diferencia}>
                Diferencia: {entry.diferenciaKilos > 0 ? '+' : ''}
                {formatearKilos(entry.diferenciaKilos)} kg
              </p>
            )}
          </li>
        ))}
      </ul>
      </section>
    </details>
  )
}

function entityLabel(entity: RegistroBitacora['tipoEntidad']) {
  switch (entity) {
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

function displayValue(
  field: string,
  value: unknown,
  lots: Lote[],
  profileNames: Record<string, string>,
) {
  if (value === null || value === undefined) return 'vacío'
  if (field === 'creadoPor') {
    return profileNames[String(value)] ?? 'Integrante del grupo'
  }
  if (field.endsWith('En') || field === 'fecha') {
    const parsed = new Date(String(value))
    return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString('es-AR')
  }
  if (field === 'kilos' || field === 'capacidadKilos') return formatearKilos(Number(value))
  if (field.includes('humedad') && !field.endsWith('En')) return formatearHumedad(Number(value))
  if (field === 'tipo') {
    return value === 'camion' ? 'Camión' : value === 'silo' ? 'Silo' : 'Silobolsa'
  }
  if (field === 'loteId') {
    return lots.find((lot) => lot.id === value)?.nombre ?? 'Lote eliminado'
  }
  if (field === 'estado') return value === 'cerrado' ? 'Cerrado' : 'Activo'
  if (field === 'eliminadoEn') return value === null ? 'No eliminado' : 'Eliminado'
  return String(value)
}
