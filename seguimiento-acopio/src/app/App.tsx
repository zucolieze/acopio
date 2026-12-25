import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'
import { clienteConsultas } from './clienteConsultas'
import { enrutador } from './enrutador'

export default function App() {
  return (
    <QueryClientProvider client={clienteConsultas}>
      <RouterProvider router={enrutador} />
    </QueryClientProvider>
  )
}
