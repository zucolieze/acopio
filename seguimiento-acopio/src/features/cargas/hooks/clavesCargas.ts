/** Claves de TanStack Query de la feature cargas. */
export const clavesCargas = {
  todo: ['cargas'] as const,
  /** Todo lo de un trabajo: Realtime invalida esta clave. */
  trabajo: (trabajoId: string) => ['cargas', trabajoId] as const,
  /**
   * Actividad del trabajo (destinos, descargas, lotes, bitácora…).
   * `trabajosConFijados` son los ids, separados por coma, de donde se traen los
   * destinos fijados.
   */
  actividad: (trabajoId: string, trabajosConFijados: string) =>
    ['cargas', trabajoId, 'actividad', trabajosConFijados] as const,
}
