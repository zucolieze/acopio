export function formatearKilos(valor: number) {
  return new Intl.NumberFormat('es-AR', {
    maximumFractionDigits: 0,
  }).format(valor)
}

export function formatearFecha(valor: Date) {
  return new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(valor)
}

// Mes y año en que se creó un trabajo, por ejemplo "Noviembre 2026".
export function formatearPeriodo(valor: string) {
  const texto = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' })
    .format(new Date(valor))
    .replace(' de ', ' ')
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}
