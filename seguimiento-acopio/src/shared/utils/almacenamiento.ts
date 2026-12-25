// Recuerda en este dispositivo dónde estaba la persona (pantalla, trabajo,
// pestaña) para volver ahí al reabrir la app. Si el navegador no deja guardar
// (modo privado, almacenamiento bloqueado), simplemente no recuerda nada.
const PREFIJO = 'acopio:'

export function leerGuardado<T>(clave: string): T | null {
  try {
    const crudo = window.localStorage.getItem(PREFIJO + clave)
    return crudo === null ? null : (JSON.parse(crudo) as T)
  } catch {
    return null
  }
}

export function guardar(clave: string, valor: unknown) {
  try {
    window.localStorage.setItem(PREFIJO + clave, JSON.stringify(valor))
  } catch {
    // Sin almacenamiento disponible: no pasa nada.
  }
}

export function borrarGuardados() {
  try {
    Object.keys(window.localStorage)
      .filter((clave) => clave.startsWith(PREFIJO))
      .forEach((clave) => window.localStorage.removeItem(clave))
  } catch {
    // Sin almacenamiento disponible: no pasa nada.
  }
}

export function borrarGuardado(clave: string) {
  try {
    window.localStorage.removeItem(PREFIJO + clave)
  } catch {
    // Sin almacenamiento disponible: no pasa nada.
  }
}
