/** Claves de TanStack Query de la feature acceso. */
export const clavesAcceso = {
  /** Nombre guardado de la persona (tabla perfiles). */
  perfil: (usuarioId: string | undefined) => ['acceso', 'perfil', usuarioId] as const,
}
