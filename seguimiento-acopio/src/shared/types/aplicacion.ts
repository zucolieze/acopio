export type Modalidad = 'observador' | 'carrero' | 'admin'
export type PantallaApp = 'login' | 'modalidad' | 'menu' | 'trabajo'

export const etiquetasModalidad: Record<Modalidad, string> = {
  observador: 'Observador',
  carrero: 'Carrero',
  admin: 'Admin de prueba',
}
