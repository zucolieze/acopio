// El formato argentino (ABC123 o AA123BB) es solo una sugerencia: pueden llegar
// camiones de otros países. La base acepta de 4 a 10 letras o números.
export function normalizarPatente(valor: string) {
  return valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10)
}

export function esPatenteArgentina(patente: string) {
  return /^(?:[A-Z]{3}\d{3}|[A-Z]{2}\d{3}[A-Z]{2})$/.test(patente)
}

export function esPatenteValida(patente: string) {
  return /^[A-Z0-9]{4,10}$/.test(patente)
}
