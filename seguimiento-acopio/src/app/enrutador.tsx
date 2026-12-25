import { Navigate, createBrowserRouter } from 'react-router'
import { RaizApp } from './RaizApp'
import { RequiereModalidad, RequiereSesion } from './rutas/Guardas'
import { RutaIngreso, RutaInicio, RutaInvitacion, RutaModalidad } from './rutas/RutasEntrada'
import { RutaTrabajos } from './rutas/RutaTrabajos'
import { RutaTablero, RutaTrabajo } from './rutas/RutaTablero'

// Mapa de URLs de la app (detalle en docs/ARQUITECTURA.md).
export const enrutador = createBrowserRouter([
  {
    element: <RaizApp />,
    children: [
      { path: 'ingresar', element: <RutaIngreso /> },
      { path: 'unirse/:codigo', element: <RutaInvitacion /> },
      {
        element: <RequiereSesion />,
        children: [
          { index: true, element: <RutaInicio /> },
          { path: 'modalidad', element: <RutaModalidad /> },
          {
            element: <RequiereModalidad />,
            children: [
              { path: 'trabajos', element: <RutaTrabajos /> },
              { path: 'trabajos/:trabajoId', element: <RutaTrabajo /> },
              { path: 'trabajos/:trabajoId/:seccion', element: <RutaTablero /> },
            ],
          },
        ],
      },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
