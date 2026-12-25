/** Descarga un texto como archivo desde el navegador, sin pasar por el servidor. */
export function descargarArchivo(nombre: string, contenido: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  enlace.rel = 'noopener'
  document.body.append(enlace)
  enlace.click()
  enlace.remove()
  // Se libera después: algunos navegadores todavía leen el archivo al volver del clic.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
