import { Navigate, createBrowserRouter } from 'react-router'
import { PaginaEliminarCuenta, PaginaPrivacidad, PaginaTerminos } from '@/features/legal'
import { RaizApp } from './RaizApp'
import { RequiereModalidad, RequiereSesion } from './rutas/Guardas'
import { RutaIngreso, RutaInicio, RutaInvitacion, RutaModalidad } from './rutas/RutasEntrada'
import { PantallaError } from './rutas/PantallaError'
import { RutaCuenta } from './rutas/RutaCuenta'
import { RutaReportes } from './rutas/RutaReportes'
import { RutaTrabajos } from './rutas/RutaTrabajos'
import { RutaTablero, RutaTrabajo } from './rutas/RutaTablero'

// Mapa de URLs de la app (detalle en docs/ARQUITECTURA.md).
export const enrutador = createBrowserRouter([
  // Páginas públicas: se ven sin sesión y sin esperar a Supabase (las piden
  // la pantalla de consentimiento de Google y la ficha de Play Store).
  { path: 'privacidad', element: <PaginaPrivacidad />, errorElement: <PantallaError /> },
  { path: 'terminos', element: <PaginaTerminos />, errorElement: <PantallaError /> },
  // Cómo eliminar la cuenta: Play Store pide esta página fuera de la app.
  { path: 'eliminar-cuenta', element: <PaginaEliminarCuenta />, errorElement: <PantallaError /> },
  {
    element: <RaizApp />,
    // Si una pantalla falla, se ve un aviso en español en lugar del de React Router.
    errorElement: <PantallaError />,
    children: [
      { path: 'ingresar', element: <RutaIngreso /> },
      { path: 'unirse/:codigo', element: <RutaInvitacion /> },
      {
        element: <RequiereSesion />,
        children: [
          { index: true, element: <RutaInicio /> },
          { path: 'modalidad', element: <RutaModalidad /> },
          { path: 'cuenta', element: <RutaCuenta /> },
          {
            element: <RequiereModalidad />,
            children: [
              { path: 'trabajos', element: <RutaTrabajos /> },
              { path: 'trabajos/:trabajoId', element: <RutaTrabajo /> },
              { path: 'trabajos/:trabajoId/:seccion', element: <RutaTablero /> },
              { path: 'reportes', element: <RutaReportes /> },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
