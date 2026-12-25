import type { ReactNode } from 'react'
import estilos from './Pendiente.module.css'

/** Dato que falta completar antes de publicar (se ve como "TODO: …"). */
export function Pendiente({ children }: { children: ReactNode }) {
  return <mark className={estilos.pendiente}>TODO: {children}</mark>
}
