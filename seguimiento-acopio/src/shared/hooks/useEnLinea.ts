import { useSyncExternalStore } from 'react'

function suscribirse(avisar: () => void) {
  window.addEventListener('online', avisar)
  window.addEventListener('offline', avisar)
  return () => {
    window.removeEventListener('online', avisar)
    window.removeEventListener('offline', avisar)
  }
}

/**
 * Si el dispositivo dice tener red. Puede decir que sí aunque la señal no
 * alcance (por ejemplo, wifi sin internet); en ese caso fallan las consultas
 * y se ve su error.
 */
export function useEnLinea() {
  return useSyncExternalStore(
    suscribirse,
    () => navigator.onLine,
    () => true,
  )
}
