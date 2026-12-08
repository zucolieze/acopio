import { useEffect, useState } from 'react'
import { Boton } from './Boton'
import estilos from './IndicacionInstalar.module.css'

type EventoInstalacion = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

function estaInstalada() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function IndicacionInstalar() {
  const [eventoInstalacion, establecerEventoInstalacion] = useState<EventoInstalacion | null>(null)
  const [instalada, establecerInstalada] = useState(estaInstalada)
  const esIos = /iphone|ipad|ipod/i.test(navigator.userAgent)

  useEffect(() => {
    function alMostrarInstalacion(evento: Event) {
      evento.preventDefault()
      establecerEventoInstalacion(evento as EventoInstalacion)
    }
    function alInstalarse() {
      establecerInstalada(true)
      establecerEventoInstalacion(null)
    }
    window.addEventListener('beforeinstallprompt', alMostrarInstalacion)
    window.addEventListener('appinstalled', alInstalarse)
    return () => {
      window.removeEventListener('beforeinstallprompt', alMostrarInstalacion)
      window.removeEventListener('appinstalled', alInstalarse)
    }
  }, [])

  if (instalada) return null

  if (eventoInstalacion) {
    return (
      <Boton
        variante="silenciosa"
        type="button"
        onClick={() => {
          void eventoInstalacion.prompt()
          establecerEventoInstalacion(null)
        }}
      >
        Instalar Acopio en el celular
      </Boton>
    )
  }

  if (esIos) {
    return (
      <p className={estilos.indicacion}>
        Para tener Acopio en tu celular: tocá el botón <strong>Compartir</strong> de
        Safari y después <strong>Agregar a pantalla de inicio</strong>.
      </p>
    )
  }

  return null
}
