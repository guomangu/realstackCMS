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

/**
 * Classifie un statut HTTP pour déterminer si une erreur est permanente ou non.
 */
export function classifyHttpStatus(status: number): 'permanent' | 'retryable' | 'dlq' {
  if (status >= 400 && status < 500) {
    // Codes 4xx permanents
    if (status === 408 || status === 425 || status === 429) return 'retryable'
    return 'dlq'
  }
  
  // Codes 5xx et erreurs réseau
  if (status >= 500 || status === 0) return 'retryable'
  
  return 'retryable'
}

/**
 * Détermine si un job doit être retenté.
 */
export function shouldRetry(status: number, attempt: number): boolean {
  if (attempt > 5) return false
  
  const classification = classifyHttpStatus(status)
  return classification === 'retryable'
}