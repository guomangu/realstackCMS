export interface AbandonedCart { id: string; siteId: string; email: string; totalCents: number; updatedAt: Date; token: string }
export interface CartRecoveryStore { listAbandoned(before: Date): Promise<AbandonedCart[]>; claimReminder(cartId: string, reminderKey: string): Promise<boolean>; releaseReminder(cartId: string, reminderKey: string): Promise<void> }
export async function recoverAbandonedCarts(input: { store: CartRecoveryStore; now?: Date; ageMinutes?: number; reminderKey: string; send(cart: AbandonedCart, idempotencyKey: string): Promise<void> }) {
  const age = Math.max(1, input.ageMinutes ?? 60), before = new Date((input.now ?? new Date()).getTime() - age * 60000)
  const carts = await input.store.listAbandoned(before), results: { cartId: string; sent: boolean }[] = []
  for (const cart of carts) {
    const key = `${cart.siteId}:${cart.id}:${input.reminderKey}`
    if (!await input.store.claimReminder(cart.id, input.reminderKey)) { results.push({ cartId: cart.id, sent: false }); continue }
    try { await input.send(cart, key); results.push({ cartId: cart.id, sent: true }) }
    catch (error) { await input.store.releaseReminder(cart.id, input.reminderKey); results.push({ cartId: cart.id, sent: false }); throw error }
  }
  return results
}
export class InMemoryCartRecoveryStore implements CartRecoveryStore {
  constructor(private carts: AbandonedCart[] = []) {}
  private claimed = new Set<string>()
  async listAbandoned(before: Date) { return this.carts.filter((cart) => cart.updatedAt <= before) }
  async claimReminder(cartId: string, key: string) { const id = `${cartId}:${key}`; if (this.claimed.has(id)) return false; this.claimed.add(id); return true }
  async releaseReminder(cartId: string, key: string) { this.claimed.delete(`${cartId}:${key}`) }
}
