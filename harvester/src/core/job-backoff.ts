/**
 * Backoff exponentiel avec jitter (30s → 15min) pour les jobs BullMQ.
 * 
 * - 1er retry : 30s ± 10s (jitter)
 * - 2e retry : 1m ± 20s
 * - 3e retry : 2m ± 40s
 * - 4e retry : 4m ± 80s
 * - 5e retry : 8m ± 160s
 * - 6e+ retry : 15m ± 300s (plafond)
 */
export function jobBackoffMs(attempt: number): number {
  if (attempt <= 0) return 0
  
  // Calcul du delay exponentiel sans jitter pour le premier retry
  const baseDelay = Math.min(30_000 * 2 ** (attempt - 1), 15 * 60_000)
  
  // Ajout de jitter : ± 30% de la valeur de base
  const jitter = Math.floor(baseDelay * 0.3 * (Math.random() * 2 - 1))
  
  return Math.max(0, baseDelay + jitter)
}
