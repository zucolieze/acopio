import { useState, type FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { EncabezadoSimple } from '@/shared/ui/EncabezadoSimple'
import { FormularioApilado } from '@/shared/ui/FormularioApilado'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { Panel } from '@/shared/ui/Panel'
import { Sobretitulo } from '@/shared/ui/Sobretitulo'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import estilos from './PaginaMiCuenta.module.css'

/** Palabra que hay que escribir para confirmar el borrado. */
const PALABRA_CONFIRMACION = 'ELIMINAR'

type PropsPaginaMiCuenta = {
  nombreCompleto: string
  correo: string
  ocupado: boolean
  error: string
  alEliminarCuenta: () => void
  alVolver: () => void
}

/** `/cuenta`: datos de la cuenta y la opción de eliminarla. */
export function PaginaMiCuenta({
  nombreCompleto,
  correo,
  ocupado,
  error,
  alEliminarCuenta,
  alVolver,
}: PropsPaginaMiCuenta) {
  const [confirmacion, establecerConfirmacion] = useState('')
  const confirmado = confirmacion.trim().toUpperCase() === PALABRA_CONFIRMACION

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (confirmado && !ocupado) alEliminarCuenta()
  }

  return (
    <PaginaCentrada arriba>
      <EncabezadoSimple>
        <Marca soloIcono />
        <Boton variante="silenciosa" tamano="chico" type="button" onClick={alVolver}>
          Volver
        </Boton>
      </EncabezadoSimple>
      <section className={estilos.contenido}>
        <Sobretitulo>Mi cuenta</Sobretitulo>
        <h1 className={estilos.titulo}>{nombreCompleto || correo}</h1>
        {nombreCompleto && correo && <TextoSuave>{correo}</TextoSuave>}

        <Panel className={estilos.zonaPeligro} aria-labelledby="titulo-eliminar-cuenta">
          <h2 id="titulo-eliminar-cuenta">Eliminar mi cuenta</h2>
          <p>Se borra para siempre y no se puede deshacer:</p>
          <ul>
            <li>Tu cuenta, tu nombre y tu correo. No vas a poder volver a entrar con ella.</li>
            <li>Tu lugar en cada trabajo del que formás parte.</li>
            <li>Los trabajos donde sos la única persona: dejan de verse.</li>
          </ul>
          <p>
            Lo que cargaste en trabajos compartidos (descargas, destinos y el
            historial) queda para el resto del grupo, sin tu nombre, así no cambian
            las cuentas de nadie.
          </p>
          <FormularioApilado onSubmit={enviar}>
            <label>
              Para confirmar, escribí {PALABRA_CONFIRMACION}
              <input
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                value={confirmacion}
                onChange={(evento) => establecerConfirmacion(evento.target.value)}
              />
            </label>
            <Boton variante="peligro" disabled={!confirmado || ocupado}>
              {ocupado ? 'Eliminando…' : 'Eliminar mi cuenta'}
            </Boton>
          </FormularioApilado>
          <Avisos error={error} aviso="" />
        </Panel>
      </section>
    </PaginaCentrada>
  )
}
