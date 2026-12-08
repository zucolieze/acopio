import { useState, type FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { FormularioApilado } from '@/shared/ui/FormularioApilado'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import { PanelAcceso } from './PanelAcceso'
import estilos from './PaginasCuenta.module.css'

type PropsPantallaCuenta = {
  ocupado: boolean
  error: string
  alEnviar: (valor: string) => void
}

export function PaginaCambioClave({ ocupado, error, alEnviar }: PropsPantallaCuenta) {
  const [clave, establecerClave] = useState('')
  const [repeticion, establecerRepeticion] = useState('')
  const noCoinciden = repeticion.length > 0 && clave !== repeticion

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (clave !== repeticion) return
    alEnviar(clave)
  }

  return (
    <PaginaCentrada>
      <Marca soloIcono />
      <PanelAcceso sobretitulo="Contraseña nueva" titulo="Elegí tu contraseña">
        <FormularioApilado onSubmit={enviar}>
          <label>
            Contraseña nueva
            <input
              autoComplete="new-password"
              minLength={8}
              required
              type="password"
              value={clave}
              onChange={(evento) => establecerClave(evento.target.value)}
            />
            <TextoSuave como="span" chico>Mínimo 8 caracteres.</TextoSuave>
          </label>
          <label>
            Repetila
            <input
              autoComplete="new-password"
              minLength={8}
              required
              type="password"
              value={repeticion}
              onChange={(evento) => establecerRepeticion(evento.target.value)}
            />
            {noCoinciden && <span className={estilos.errorCampo}>Las contraseñas no coinciden.</span>}
          </label>
          <Boton
            variante="primaria" tamano="grande"
            disabled={ocupado || clave !== repeticion}
          >
            {ocupado ? 'Guardando…' : 'Guardar contraseña'}
          </Boton>
        </FormularioApilado>
        <Avisos error={error} aviso="" />
      </PanelAcceso>
    </PaginaCentrada>
  )
}

export function PaginaNombrePerfil({ ocupado, error, alEnviar }: PropsPantallaCuenta) {
  const [nombre, establecerNombre] = useState('')

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (nombre.trim()) alEnviar(nombre)
  }

  return (
    <PaginaCentrada>
      <Marca soloIcono />
      <PanelAcceso
        sobretitulo="Último paso"
        titulo="¿Cómo te llamás?"
        introduccion="Tu equipo va a ver este nombre en cada descarga que cargues."
      >
        <FormularioApilado onSubmit={enviar}>
          <label>
            Tu nombre
            <input
              autoComplete="name"
              autoFocus
              maxLength={120}
              placeholder="Ej.: Juan"
              required
              value={nombre}
              onChange={(evento) => establecerNombre(evento.target.value)}
            />
          </label>
          <Boton
            variante="primaria" tamano="grande"
            disabled={ocupado || !nombre.trim()}
          >
            {ocupado ? 'Guardando…' : 'Continuar'}
          </Boton>
        </FormularioApilado>
        <Avisos error={error} aviso="" />
      </PanelAcceso>
    </PaginaCentrada>
  )
}
