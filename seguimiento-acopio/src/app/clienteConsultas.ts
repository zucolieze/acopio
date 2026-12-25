import { QueryClient } from '@tanstack/react-query'

/**
 * Caché de los datos del servidor (TanStack Query). Supabase Realtime y las
 * acciones invalidan las consultas: ver "Datos del servidor" en
 * docs/ARQUITECTURA.md.
 */
export const clienteConsultas = new QueryClient({
  defaultOptions: {
    queries: {
      // Un solo reintento: si la base no responde, el error se muestra rápido,
      // como antes.
      retry: 1,
      // Sin conexión se intenta igual y se muestra el error. Con el valor por
      // defecto ('online') la acción quedaría en "Guardando…" hasta que vuelva
      // la red, y se perdería si se cierra la app.
      networkMode: 'always',
    },
    mutations: {
      networkMode: 'always',
    },
  },
})
