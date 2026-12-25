import { Boton } from '@/shared/ui/Boton'
import { Marca } from '@/shared/ui/Marca'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { Panel } from '@/shared/ui/Panel'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './PaginaSinConexion.module.css'

/**
 * Se ve cuando la app se abre sin red y todavía no pudo cargar nada. No es un
 * modo sin conexión: solo un aviso claro en lugar de los errores de cada
 * pantalla. Cuando vuelve la red, la app sigue sola.
 */
export function PaginaSinConexion() {
  return (
    <PaginaCentrada>
      <Marca soloIcono />
      <Panel className={estilos.panel} role="alert">
        <h1>No hay conexión</h1>
        <TextoSuave>
          Acopio necesita internet para mostrar y guardar los kilos. Revisá los datos móviles o el wifi:
          cuando vuelva la señal, la app sigue sola.
        </TextoSuave>
        <Boton variante="primaria" type="button" onClick={() => window.location.reload()}>
          Reintentar
        </Boton>
      </Panel>
    </PaginaCentrada>
  )
}
