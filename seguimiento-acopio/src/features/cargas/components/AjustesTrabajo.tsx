import { useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import type { Miembro } from '@/features/trabajos'
import { unirClases } from '@/shared/utils/unirClases'
import { FilaAcciones } from './FilaAcciones'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './AjustesTrabajo.module.css'

type PropsAjustesTrabajo = {
  /** Limita el ancho del recuadro del código de invitación. */
  codigoAcotado?: boolean
  miembro: Miembro
  ocupado: boolean
  puedeEditar: boolean
  tieneDestinosActivos: boolean
  alCopiarEnlaceInvitacion: () => void
  alRenombrar: (nombre: string) => void
  alArchivar: () => void
  alEliminar: () => void
}

// Código de invitación y acciones sobre el trabajo (editar, archivar, eliminar).
export function AjustesTrabajo({
  codigoAcotado,
  miembro,
  ocupado,
  puedeEditar,
  tieneDestinosActivos,
  alCopiarEnlaceInvitacion,
  alRenombrar,
  alArchivar,
  alEliminar,
}: PropsAjustesTrabajo) {
  const [editando, establecerEditando] = useState(false)
  const [nombre, establecerNombre] = useState(miembro.nombreTrabajo)

  return (
    <>
      <div className={unirClases(estilos.codigo, codigoAcotado && estilos.codigoAcotado)}>
        <span>Código para invitar</span>
        <strong>{miembro.codigoInvitacion}</strong>
        <Boton variante="enlace" type="button" onClick={alCopiarEnlaceInvitacion}>
          Copiar enlace
        </Boton>
      </div>
      <section className={estilos.administracion}>
        <FilaAcciones>
          {puedeEditar && (
            <Boton
              variante="enlace"
              type="button"
              onClick={() => {
                establecerNombre(miembro.nombreTrabajo)
                establecerEditando((actual) => !actual)
              }}
            >
              {editando ? 'Cancelar edición' : 'Editar trabajo'}
            </Boton>
          )}
          <Boton
            variante="enlace"
            type="button"
            disabled={ocupado || tieneDestinosActivos}
            onClick={alArchivar}
          >
            Archivar trabajo
          </Boton>
          {puedeEditar && (
            <Boton
              variante="enlacePeligro"
              type="button"
              disabled={ocupado}
              onClick={alEliminar}
            >
              Eliminar trabajo
            </Boton>
          )}
        </FilaAcciones>
        {tieneDestinosActivos && (
          <TextoSuave chico>
            Para archivar el trabajo primero cerrá o eliminá sus destinos activos.
          </TextoSuave>
        )}
        {editando && (
          <form
            className={estilos.edicion}
            onSubmit={(evento) => {
              evento.preventDefault()
              alRenombrar(nombre)
              establecerEditando(false)
            }}
          >
            <label>
              Nombre del trabajo
              <input
                maxLength={100}
                required
                value={nombre}
                onChange={(evento) => establecerNombre(evento.target.value)}
              />
            </label>
            <Boton variante="secundaria" type="submit" disabled={ocupado}>
              Guardar nombre
            </Boton>
          </form>
        )}
      </section>
    </>
  )
}
