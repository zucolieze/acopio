// La humedad tiene siempre dos cifras enteras y como mucho un decimal
// (12 se guarda como 12.0). Si se tipea la tercera cifra sin separador, el punto
// se pone solo (125 queda 12.5). Si la persona usa coma, se respeta mientras
// escribe y se guarda y muestra con punto.
export function formatearEntradaHumedad(valor: string) {
  const coincidencia = valor.match(/^(\d{0,2})(?:([.,])(\d?))?/)
  const entero = coincidencia?.[1] ?? ''
  const separador = coincidencia?.[2]
  const decimal = coincidencia?.[3] ?? ''
  if (separador !== undefined) return `${entero}${separador}${decimal}`
  const extra = valor.slice(entero.length).replace(/\D/g, '').slice(0, 1)
  return entero.length === 2 && extra ? `${entero}.${extra}` : entero
}

export function leerHumedad(valor: string) {
  const normalizado = valor.trim().replace(',', '.')
  return /^\d{2}(\.\d)?$/.test(normalizado) ? Number(normalizado) : null
}

export function humedadAEntrada(valor: number | null) {
  return valor === null ? '' : valor.toFixed(1)
}

export function formatearHumedad(valor: number) {
  return `${valor.toFixed(1)}%`
}

export const PATRON_HUMEDAD = '\\d{2}([.,]\\d)?'
export const ERROR_HUMEDAD = 'La humedad va con dos cifras, por ejemplo 12 o 12.5.'
