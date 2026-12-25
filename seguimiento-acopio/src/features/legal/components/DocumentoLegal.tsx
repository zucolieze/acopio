import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Marca } from '@/shared/ui/Marca'
import { PaginaCentrada } from '@/shared/ui/PaginaCentrada'
import { Panel } from '@/shared/ui/Panel'
import { EnlacesLegales } from './EnlacesLegales'
import estilos from './DocumentoLegal.module.css'

/** Marco de las páginas legales: se ven sin sesión y tienen URL propia. */
export function DocumentoLegal({
  titulo,
  actualizado,
  children,
}: {
  titulo: string
  /** Fecha de la última versión, por ejemplo "25 de diciembre de 2026". */
  actualizado: string
  children: ReactNode
}) {
  return (
    <PaginaCentrada arriba>
      <Marca />
      <Panel como="article" className={estilos.documento}>
        <h1>{titulo}</h1>
        <p className={estilos.actualizado}>Última actualización: {actualizado}</p>
        {children}
      </Panel>
      <Link className={estilos.volver} to="/">
        Volver a Acopio
      </Link>
      <EnlacesLegales />
    </PaginaCentrada>
  )
}
