import { createHash, randomBytes, randomUUID } from 'node:crypto'
export interface GiftCard { id: string; siteId: string; codeHash: string; balanceCents: number; status: 'active' | 'redeemed' }
export interface GiftCardLedgerEntry { id: string; siteId: string; cardId: string; orderId: string | null; amountCents: number; kind: 'issued' | 'debit'; createdAt: Date }
export interface GiftCardStore {
  issue(card: GiftCard, entry: GiftCardLedgerEntry): Promise<void>
  balance(siteId: string, codeHash: string): Promise<number | null>
  debit(siteId: string, codeHash: string, amountCents: number, orderId: string, idempotencyKey: string): Promise<{ debited: boolean; balanceCents: number | null }>
}
const hash = (code: string) => createHash('sha256').update(code).digest('hex')
export class InMemoryGiftCardStore implements GiftCardStore {
  cards = new Map<string, GiftCard>(); ledger: GiftCardLedgerEntry[] = []; debits = new Set<string>()
  async issue(card: GiftCard, entry: GiftCardLedgerEntry) { if (this.cards.has(card.codeHash)) throw new Error('Gift card already exists'); this.cards.set(card.codeHash, card); this.ledger.push(entry) }
  async balance(siteId: string, codeHash: string) { const card = this.cards.get(codeHash); return card?.siteId === siteId && card.status === 'active' ? card.balanceCents : 0 }
  async debit(siteId: string, codeHash: string, amount: number, orderId: string, key: string) {
    const card = this.cards.get(codeHash), debitKey = `${siteId}:${key}`
    if (this.debits.has(debitKey)) return { debited: true, balanceCents: card?.balanceCents ?? null }
    if (!card || card.siteId !== siteId || card.status !== 'active' || !Number.isInteger(amount) || amount <= 0 || card.balanceCents < amount) return { debited: false, balanceCents: card?.balanceCents ?? null }
    card.balanceCents -= amount; if (!card.balanceCents) card.status = 'redeemed'; this.debits.add(debitKey)
    this.ledger.push({ id: randomUUID(), siteId, cardId: card.id, orderId, amountCents: -amount, kind: 'debit', createdAt: new Date() })
    return { debited: true, balanceCents: card.balanceCents }
  }
}
export function createGiftCardService(store: GiftCardStore) {
  return {
    async issue(siteId: string, amountCents: number) {
      if (!Number.isInteger(amountCents) || amountCents < 1) throw new Error('Gift card amount must be positive cents')
      const code = randomBytes(18).toString('hex'), card: GiftCard = { id: randomUUID(), siteId, codeHash: hash(code), balanceCents: amountCents, status: 'active' }
      await store.issue(card, { id: randomUUID(), siteId, cardId: card.id, orderId: null, amountCents, kind: 'issued', createdAt: new Date() })
      return { id: card.id, code, balanceCents: amountCents }
    },
    balance: async (siteId: string, code: string) => store.balance(siteId, hash(code)),
    debitForCheckout: async (siteId: string, code: string, amountCents: number, orderId: string, idempotencyKey: string) => {
      if (!idempotencyKey || !orderId || !Number.isInteger(amountCents) || amountCents <= 0) throw new Error('Valid checkout amount, idempotency, and order are required')
      return store.debit(siteId, hash(code), amountCents, orderId, idempotencyKey)
    },
  }
}
