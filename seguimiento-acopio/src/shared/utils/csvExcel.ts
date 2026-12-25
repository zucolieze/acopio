// CSV pensado para abrir con doble clic en Excel configurado en español
// (Argentina): UTF-8 con BOM para que respete los acentos, `;` como separador,
// coma decimal y fechas `dd/mm/aaaa hh:mm` en hora de Argentina.
//
// No se agrega la línea `sep=;`: con ella Excel ignora el BOM y rompe los
// acentos.

export const ZONA_ARGENTINA = 'America/Argentina/Buenos_Aires'

const BOM = '﻿'
const SEPARADOR = ';'
const FIN_DE_LINEA = '\r\n'

export type ValorCsv = string | number | Date | boolean | null

const partesFechaArgentina = new Intl.DateTimeFormat('es-AR', {
  timeZone: ZONA_ARGENTINA,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** `dd/mm/aaaa hh:mm` en hora de Argentina. */
export function fechaHoraParaExcel(fecha: Date) {
  const partes = Object.fromEntries(
    partesFechaArgentina.formatToParts(fecha).map((parte) => [parte.type, parte.value]),
  )
  return `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}`
}

/** Número con coma decimal y sin separador de miles, como lo lee Excel en español. */
export function numeroParaExcel(valor: number) {
  return String(valor).replace('.', ',')
}

function textoParaExcel(texto: string) {
  // Un texto que empieza con =, +, - o @ Excel lo toma como fórmula: se le
  // antepone un apóstrofo para que se vea como texto.
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto
  return /[";\r\n]/.test(seguro) || seguro !== seguro.trim()
    ? `"${seguro.replace(/"/g, '""')}"`
    : seguro
}

function celda(valor: ValorCsv) {
  if (valor === null) return ''
  if (valor instanceof Date) return fechaHoraParaExcel(valor)
  if (typeof valor === 'number') return numeroParaExcel(valor)
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No'
  return textoParaExcel(valor)
}

/** Arma el contenido del archivo: encabezados y una línea por fila. */
export function armarCsvExcel(encabezados: string[], filas: ValorCsv[][]) {
  const lineas = [encabezados, ...filas].map((fila) => fila.map(celda).join(SEPARADOR))
  return BOM + lineas.join(FIN_DE_LINEA) + FIN_DE_LINEA
}

/** Convierte un texto en algo apto para un nombre de archivo: `El Molino` → `el-molino`. */
export function textoParaNombreDeArchivo(texto: string) {
  return (
    texto
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'acopio'
  )
}

const diaArgentina = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_ARGENTINA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Día `aaaa-mm-dd` en hora de Argentina (el formato de `<input type="date">`). */
export function diaEnArgentina(fecha: Date) {
  return diaArgentina.format(fecha)
}
