/** Claves de TanStack Query de la feature trabajos. */
export const clavesTrabajos = {
  todo: ['trabajos'] as const,
  /** Trabajos en los que participa la persona, con su rol. */
  miembros: (usuarioId: string | undefined) => ['trabajos', 'miembros', usuarioId] as const,
}
