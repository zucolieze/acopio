import type { RolIntegrante } from '@/shared/types/dominio'

/** Participación de la persona en un trabajo, con el rol que tiene ahí. */
export type Miembro = {
  trabajoId: string
  nombreTrabajo: string
  /** Mes y año de creación; se agrega solo al nombre que se muestra. */
  periodo: string
  codigoInvitacion: string
  rol: RolIntegrante
  archivado: boolean
}

export function etiquetaTrabajo(miembro: Pick<Miembro, 'nombreTrabajo' | 'periodo'>) {
  return `${miembro.nombreTrabajo} · ${miembro.periodo}`
}

export type AccionMenuTrabajos = 'crear' | 'elegir' | 'sumarme' | null
