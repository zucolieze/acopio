import type { FormEvent } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { IndicacionInstalar } from '@/shared/ui/IndicacionInstalar'
import { FormularioApilado } from '@/shared/ui/FormularioApilado'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import { EnlacesLegales } from '@/features/legal'
import { PanelAcceso } from './PanelAcceso'
import estilos from './PaginaAcceso.module.css'
import type { ModoAcceso } from '../tipos'

type PropsPaginaAcceso = {
  modo: ModoAcceso
  correo: string
  clave: string
  nombreCompleto: string
  ocupado: boolean
  error: string
  aviso: string
  enlaceEnviadoA: string | null
  reenvioEn: number
  alCambiarModo: (modo: ModoAcceso) => void
  alCambiarCorreo: (valor: string) => void
  alCambiarClave: (valor: string) => void
  alCambiarNombreCompleto: (valor: string) => void
  alIngresarConGoogle: () => void
  alEnviarEnlaceIngreso: (evento: FormEvent<HTMLFormElement>) => void
  alReenviarEnlaceIngreso: () => void
  alIniciarSesion: (evento: FormEvent<HTMLFormElement>) => void
  alCrearCuenta: (evento: FormEvent<HTMLFormElement>) => void
  alRecuperar: (evento: FormEvent<HTMLFormElement>) => void
}

export function PaginaAcceso(props: PropsPaginaAcceso) {
  const { modo, ocupado, error, aviso, enlaceEnviadoA, alCambiarModo } = props

  if (enlaceEnviadoA) {
    return (
      <MarcoAcceso
        titulo="Revisá tu correo"
        introduccion={
          <>
            Te mandamos un enlace a <strong>{enlaceEnviadoA}</strong>. Abrí el correo y
            tocá el botón para entrar.
          </>
        }
      >
        <p className={estilos.ayuda}>
          ¿No lo ves? Mirá en <strong>Spam</strong> o <strong>Correo no deseado</strong>.
          Puede tardar un minuto.
        </p>
        <Avisos error={error} aviso={aviso} />
        <Boton
          variante="secundaria" tamano="grande" className={estilos.anchoCompleto}
          type="button"
          disabled={ocupado || props.reenvioEn > 0}
          onClick={props.alReenviarEnlaceIngreso}
        >
          {props.reenvioEn > 0
            ? `Pedir otro enlace en ${props.reenvioEn} s`
            : 'Pedir otro enlace'}
        </Boton>
        <Boton className={estilos.enlaceCentrado} variante="enlace" type="button" onClick={() => alCambiarModo('entrar')}>
          Usar otro correo
        </Boton>
      </MarcoAcceso>
    )
  }

  if (modo === 'entrar') {
    return (
      <MarcoAcceso
        titulo="Entrá a Acopio"
        introduccion="Si es tu primera vez, tu cuenta se crea sola. No hace falta recordar contraseñas."
      >
        <Boton
          variante="google" tamano="grande" className={estilos.anchoCompleto}
          type="button"
          disabled={ocupado}
          onClick={props.alIngresarConGoogle}
        >
          <LogoGoogle />
          Continuar con Google
        </Boton>
        <p className={estilos.divisor}>o con tu correo</p>
        <FormularioApilado onSubmit={props.alEnviarEnlaceIngreso}>
          <CampoCorreo valor={props.correo} alCambiar={props.alCambiarCorreo} />
          <Boton variante="primaria" tamano="grande" disabled={ocupado}>
            {ocupado ? 'Un momento…' : 'Mandarme un enlace para entrar'}
          </Boton>
          <p className={estilos.ayuda}>
            Te llega un correo con un botón. Lo tocás y ya estás adentro.
          </p>
        </FormularioApilado>
        <Avisos error={error} aviso={aviso} />
        <Boton className={estilos.enlaceCentrado} variante="enlace" type="button" onClick={() => alCambiarModo('clave')}>
          Prefiero entrar con contraseña
        </Boton>
      </MarcoAcceso>
    )
  }

  if (modo === 'recuperar') {
    return (
      <MarcoAcceso
        titulo="Recuperar contraseña"
        introduccion="Poné tu correo y te mandamos un enlace para elegir una contraseña nueva."
      >
        <FormularioApilado onSubmit={props.alRecuperar}>
          <CampoCorreo valor={props.correo} alCambiar={props.alCambiarCorreo} />
          <Boton variante="primaria" tamano="grande" disabled={ocupado}>
            {ocupado ? 'Un momento…' : 'Mandarme el enlace'}
          </Boton>
        </FormularioApilado>
        <Avisos error={error} aviso={aviso} />
        <Boton className={estilos.enlaceCentrado} variante="enlace" type="button" onClick={() => alCambiarModo('clave')}>
          Volver
        </Boton>
      </MarcoAcceso>
    )
  }

  const creando = modo === 'crear'
  return (
    <MarcoAcceso titulo={creando ? 'Crear cuenta' : 'Entrar con contraseña'}>
      <FormularioApilado onSubmit={creando ? props.alCrearCuenta : props.alIniciarSesion}>
        {creando && (
          <label>
            Tu nombre
            <input
              autoComplete="name"
              maxLength={120}
              placeholder="Ej.: Juan"
              required
              value={props.nombreCompleto}
              onChange={(evento) => props.alCambiarNombreCompleto(evento.target.value)}
            />
          </label>
        )}
        <CampoCorreo valor={props.correo} alCambiar={props.alCambiarCorreo} />
        <label>
          Contraseña
          <input
            autoComplete={creando ? 'new-password' : 'current-password'}
            minLength={creando ? 8 : undefined}
            type="password"
            required
            value={props.clave}
            onChange={(evento) => props.alCambiarClave(evento.target.value)}
          />
          {creando && <TextoSuave como="span" chico>Mínimo 8 caracteres.</TextoSuave>}
        </label>
        <Boton variante="primaria" tamano="grande" disabled={ocupado}>
          {ocupado ? 'Un momento…' : creando ? 'Crear cuenta' : 'Iniciar sesión'}
        </Boton>
      </FormularioApilado>
      <Avisos error={error} aviso={aviso} />
      {!creando && (
        <Boton className={estilos.enlaceCentrado} variante="enlace" type="button" onClick={() => alCambiarModo('recuperar')}>
          Olvidé mi contraseña
        </Boton>
      )}
      <Boton
        className={estilos.enlaceCentrado}
        variante="enlace"
        type="button"
        onClick={() => alCambiarModo(creando ? 'clave' : 'crear')}
      >
        {creando ? 'Ya tengo una cuenta' : 'Crear una cuenta con contraseña'}
      </Boton>
      <Boton className={estilos.enlaceCentrado} variante="enlace" type="button" onClick={() => alCambiarModo('entrar')}>
        Volver a las otras formas de entrar
      </Boton>
    </MarcoAcceso>
  )
}

function MarcoAcceso({
  titulo,
  introduccion,
  children,
}: {
  titulo: string
  introduccion?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <PaginaCentrada>
      <Marca />
      <PanelAcceso sobretitulo="Seguimiento de cosecha" titulo={titulo} introduccion={introduccion}>
        {children}
      </PanelAcceso>
      <IndicacionInstalar />
      <p className={estilos.version}>Versión {__APP_VERSION__}</p>
      <EnlacesLegales />
    </PaginaCentrada>
  )
}

function CampoCorreo({
  valor,
  alCambiar,
}: {
  valor: string
  alCambiar: (valor: string) => void
}) {
  return (
    <label>
      Correo electrónico
      <input
        autoComplete="username"
        autoCapitalize="none"
        inputMode="email"
        type="email"
        required
        value={valor}
        onChange={(evento) => alCambiar(evento.target.value)}
      />
    </label>
  )
}

function LogoGoogle() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  )
}
