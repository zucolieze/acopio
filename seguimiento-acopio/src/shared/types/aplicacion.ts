export type WorkMode = 'observador' | 'carrero' | 'admin'
export type AppScreen = 'login' | 'modalidad' | 'menu' | 'trabajo'

export const etiquetasModalidad: Record<WorkMode, string> = {
  observador: 'Observador',
  carrero: 'Carrero',
  admin: 'Admin de prueba',
}
