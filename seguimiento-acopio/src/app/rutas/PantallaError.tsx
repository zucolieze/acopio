import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Boton } from '@/shared/ui/Boton'
import { Marca } from '@/shared/ui/Marca'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { Panel } from '@/shared/ui/Panel'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './PantallaError.module.css'

/**
 * `errorElement` de las rutas: reemplaza la pantalla de error por defecto de
 * React Router (en inglés) cuando una pantalla falla al dibujarse.
 */
export function PantallaError() {
  const error = useRouteError()
  // En desarrollo se deja el detalle en la consola para poder corregirlo.
  if (import.meta.env.DEV) console.error(error)

  const noEncontrada = isRouteErrorResponse(error) && error.status === 404

  return (
    <PaginaCentrada>
      <Marca soloIcono />
      <Panel className={estilos.panel} role="alert">
        <h1>{noEncontrada ? 'No encontramos esa pantalla' : 'Algo salió mal'}</h1>
        <TextoSuave>
          {noEncontrada
            ? 'El enlace puede estar incompleto o la pantalla ya no existe.'
            : 'Esta pantalla tuvo un problema. Tus datos están guardados: probá de nuevo o volvé al inicio.'}
        </TextoSuave>
        <div className={estilos.acciones}>
          {!noEncontrada && (
            <Boton variante="primaria" type="button" onClick={() => window.location.reload()}>
              Volver a intentar
            </Boton>
          )}
          <Boton variante="secundaria" type="button" onClick={() => window.location.assign('/')}>
            Ir al inicio
          </Boton>
        </div>
      </Panel>
    </PaginaCentrada>
  )
}
