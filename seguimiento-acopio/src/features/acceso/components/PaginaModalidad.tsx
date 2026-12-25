import { useState } from 'react'
import { Boton } from '@/shared/ui/Boton'
import { Marca } from '@/shared/ui/Marca'
import { Avisos } from '@/shared/ui/Aviso'
import { EncabezadoSimple } from '@/shared/ui/EncabezadoSimple'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { PieDePagina } from '@/shared/ui/PieDePagina'
import { TextoSuave } from '@/shared/ui/TextoSuave'
import { unirClases } from '@/shared/utils/unirClases'
import estilos from './PaginaModalidad.module.css'
import type { Modalidad } from '@/shared/types/aplicacion'

type PropsPaginaModalidad = {
  nombreBienvenida: string
  esAdminDePrueba: boolean
  ocupado: boolean
  error: string
  aviso: string
  alElegirModalidad: (modalidad: Modalidad) => void
  alAbrirCuenta: () => void
  alCerrarSesion: () => void
}

export function PaginaModalidad({
  nombreBienvenida,
  esAdminDePrueba,
  ocupado,
  error,
  aviso,
  alElegirModalidad,
  alAbrirCuenta,
  alCerrarSesion,
}: PropsPaginaModalidad) {
  const [toques, establecerToques] = useState(0)
  const adminDesbloqueado = esAdminDePrueba && toques >= 5

  return (
    <PaginaCentrada arriba>
      <EncabezadoSimple>
        <Marca soloIcono />
      </EncabezadoSimple>
      <section className={estilos.contenido}>
        <p className={estilos.saludo} onClick={() => establecerToques((cantidad) => cantidad + 1)}>
          Bienvenido {nombreBienvenida}
        </p>
        <h1>¿Qué necesitás hacer?</h1>
        <TextoSuave className={estilos.introduccion}>
          Después podés elegir un trabajo para continuar.
        </TextoSuave>
        <Avisos error={error} aviso={aviso} />
        <div className={estilos.tarjetas}>
          <button
            className={unirClases(estilos.tarjeta, estilos.carrero)}
            type="button"
            onClick={() => alElegirModalidad('carrero')}
          >
            <strong>Carrero</strong>
            <span>Abro destinos y cargo las descargas.</span>
          </button>
          <button
            className={unirClases(estilos.tarjeta, estilos.observador)}
            type="button"
            onClick={() => alElegirModalidad('observador')}
          >
            <strong>Observador</strong>
            <span>Solo veo los kilos y el historial.</span>
          </button>
          {adminDesbloqueado && (
            <button
              className={unirClases(estilos.tarjeta, estilos.prueba)}
              type="button"
              onClick={() => alElegirModalidad('admin')}
            >
              <strong>Admin de prueba</strong>
              <span>Puedo alternar entre observador y carrero.</span>
            </button>
          )}
        </div>
      </section>
      <PieDePagina alFinal>
        <Boton variante="silenciosa" tamano="chico" type="button" onClick={alAbrirCuenta}>
          Mi cuenta
        </Boton>
        <Boton
          variante="silenciosa" tamano="chico"
          type="button"
          disabled={ocupado}
          onClick={alCerrarSesion}
        >
          Cerrar sesión
        </Boton>
      </PieDePagina>
    </PaginaCentrada>
  )
}
