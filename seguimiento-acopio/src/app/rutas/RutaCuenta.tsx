import { useNavigate } from 'react-router'
import { PaginaMiCuenta } from '@/features/acceso'
import { useContextoApp } from '../contextoApp'

/** `/cuenta`: datos de la cuenta y la opción de eliminarla. */
export function RutaCuenta() {
  const { acceso, modalidad, limpiarAvisos, eliminarCuenta } = useContextoApp()
  const navegar = useNavigate()

  return (
    <PaginaMiCuenta
      nombreCompleto={acceso.nombreCompleto}
      correo={acceso.sesion?.user.email ?? ''}
      ocupado={acceso.ocupado === 'eliminar'}
      error={acceso.error}
      alEliminarCuenta={eliminarCuenta}
      alVolver={() => {
        limpiarAvisos()
        acceso.establecerError('')
        void navegar(modalidad ? '/trabajos' : '/modalidad')
      }}
    />
  )
}
