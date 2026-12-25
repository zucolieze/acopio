/** Claves de TanStack Query de la feature reportes. */
export const clavesReportes = {
  todo: ['reportes'] as const,
  pesadas: (usuarioId: string | undefined) => ['reportes', 'pesadas', usuarioId] as const,
  destinos: (usuarioId: string | undefined) => ['reportes', 'destinos', usuarioId] as const,
}
