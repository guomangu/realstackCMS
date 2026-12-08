import { and, eq, gte, sql } from 'drizzle-orm'
import { cmsGiftCardLedger } from '../../db/schema-gift-card-ledger.js'
import { cmsLoyaltyGiftCards } from '../../db/schema-loyalty.js'
import type { GiftCard, GiftCardLedgerEntry, GiftCardStore } from './gift-card-service.js'
export class PgGiftCardStore implements GiftCardStore {
  constructor(private db: any) {}
  async issue(card: GiftCard, entry: GiftCardLedgerEntry) {
    await this.db.transaction(async (tx: any) => {
      await tx.insert(cmsLoyaltyGiftCards).values({ id: card.id, siteId: card.siteId, code_hash: card.codeHash, balance_cents: card.balanceCents, status: card.status })
      await tx.insert(cmsGiftCardLedger).values({ ...entry, cardId: card.id })
    })
  }
  async balance(siteId: string, codeHash: string): Promise<number | null> {
    const [card] = await this.db.select().from(cmsLoyaltyGiftCards).where(and(eq(cmsLoyaltyGiftCards.siteId, siteId), eq(cmsLoyaltyGiftCards.code_hash, codeHash)))
    return card?.balance_cents ?? null
  }
  async debit(siteId: string, codeHash: string, amountCents: number, orderId: string, idempotencyKey: string) {
    return this.db.transaction(async (tx: any) => {
      const [prior] = await tx.select().from(cmsGiftCardLedger).where(and(eq(cmsGiftCardLedger.siteId, siteId), eq(cmsGiftCardLedger.idempotencyKey, idempotencyKey)))
      if (prior) return { debited: true, balanceCents: await new PgGiftCardStore(tx).balance(siteId, codeHash) }
      const [card] = await tx.update(cmsLoyaltyGiftCards).set({ balance_cents: sql`${cmsLoyaltyGiftCards.balance_cents} - ${amountCents}` })
        .where(and(eq(cmsLoyaltyGiftCards.siteId, siteId), eq(cmsLoyaltyGiftCards.code_hash, codeHash), eq(cmsLoyaltyGiftCards.status, 'active'), gte(cmsLoyaltyGiftCards.balance_cents, amountCents))).returning()
      if (!card) return { debited: false, balanceCents: await new PgGiftCardStore(tx).balance(siteId, codeHash) }
      if (card.balance_cents === 0) await tx.update(cmsLoyaltyGiftCards).set({ status: 'redeemed' }).where(eq(cmsLoyaltyGiftCards.id, card.id))
      await tx.insert(cmsGiftCardLedger).values({ siteId, cardId: card.id, orderId, idempotencyKey, kind: 'debit', amountCents: -amountCents })
      return { debited: true, balanceCents: card.balance_cents }
    })
  }
}
