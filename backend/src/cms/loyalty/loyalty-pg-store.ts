import { and, asc, eq, gte, sql } from 'drizzle-orm'
import { cmsGiftCardLedger } from '../../db/schema-gift-card-ledger.js'
import { cmsLoyaltyGiftCards, cmsLoyaltyLedger } from '../../db/schema-loyalty.js'
import { hashGiftCardCode, LoyaltyStore, type GiftCardSummary, type LoyaltyLedgerEntry } from './loyalty-store.js'

export class LoyaltyPgStore extends LoyaltyStore {
  constructor(private readonly db: any) { super() }

  async listGiftCards(siteId: string): Promise<Omit<GiftCardSummary, 'code'>[]> {
    return this.db.select({ id: cmsLoyaltyGiftCards.id, siteId: cmsLoyaltyGiftCards.siteId,
      balanceCents: cmsLoyaltyGiftCards.balance_cents, status: cmsLoyaltyGiftCards.status })
      .from(cmsLoyaltyGiftCards).where(eq(cmsLoyaltyGiftCards.siteId, siteId))
  }

  async getGiftCard(siteId: string, code: string): Promise<GiftCardSummary | null> {
    const [card] = await this.db.select({ id: cmsLoyaltyGiftCards.id, siteId: cmsLoyaltyGiftCards.siteId,
      balanceCents: cmsLoyaltyGiftCards.balance_cents, status: cmsLoyaltyGiftCards.status })
      .from(cmsLoyaltyGiftCards).where(and(eq(cmsLoyaltyGiftCards.siteId, siteId),
        eq(cmsLoyaltyGiftCards.code_hash, hashGiftCardCode(code))))
    return card ? { ...card, code, status: card.status as GiftCardSummary['status'] } : null
  }

  async createGiftCard(siteId: string, code: string, balanceCents: number): Promise<GiftCardSummary> {
    return this.db.transaction(async (tx: any) => {
      const [card] = await tx.insert(cmsLoyaltyGiftCards).values({ siteId,
        code_hash: hashGiftCardCode(code), balance_cents: balanceCents, status: 'active' })
        .onConflictDoNothing({ target: cmsLoyaltyGiftCards.code_hash })
        .returning({ id: cmsLoyaltyGiftCards.id, siteId: cmsLoyaltyGiftCards.siteId,
          balanceCents: cmsLoyaltyGiftCards.balance_cents, status: cmsLoyaltyGiftCards.status })
      if (!card) throw new Error('Gift card already exists')
      await tx.insert(cmsGiftCardLedger).values({ siteId, cardId: card.id, orderId: null,
        idempotencyKey: null, kind: 'issued', amountCents: balanceCents })
      return { ...card, code, status: card.status as GiftCardSummary['status'] }
    })
  }

  async redeemGiftCard(siteId: string, code: string, amountCents: number): Promise<boolean> {
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) return false
    const codeHash = hashGiftCardCode(code)
    return this.db.transaction(async (tx: any) => {
      const [card] = await tx.update(cmsLoyaltyGiftCards).set({
        balance_cents: sql`${cmsLoyaltyGiftCards.balance_cents} - ${amountCents}`,
        status: sql`CASE WHEN ${cmsLoyaltyGiftCards.balance_cents} = ${amountCents} THEN 'redeemed' ELSE 'active' END`,
      }).where(and(eq(cmsLoyaltyGiftCards.siteId, siteId), eq(cmsLoyaltyGiftCards.code_hash, codeHash),
        eq(cmsLoyaltyGiftCards.status, 'active'), gte(cmsLoyaltyGiftCards.balance_cents, amountCents)))
        .returning({ id: cmsLoyaltyGiftCards.id })
      if (!card) return false
      await tx.insert(cmsGiftCardLedger).values({ siteId, cardId: card.id, orderId: null,
        idempotencyKey: null, kind: 'redeem', amountCents: -amountCents })
      return true
    })
  }

  async getAccount(siteId: string, account: string) {
    const [row] = await this.db.select({ points: sql<number>`COALESCE(SUM(${cmsLoyaltyLedger.points}), 0)` })
      .from(cmsLoyaltyLedger).where(and(eq(cmsLoyaltyLedger.siteId, siteId), eq(cmsLoyaltyLedger.account, account)))
    return { siteId, account, points: Number(row?.points ?? 0) }
  }

  async adjustPoints(siteId: string, account: string, points: number, reason = 'adjustment') {
    const [entry] = await this.db.insert(cmsLoyaltyLedger).values({ siteId, account, points, reason })
      .returning({ id: cmsLoyaltyLedger.id, siteId: cmsLoyaltyLedger.siteId,
        account: cmsLoyaltyLedger.account, points: cmsLoyaltyLedger.points,
        reason: cmsLoyaltyLedger.reason, createdAt: cmsLoyaltyLedger.createdAt })
    return entry as LoyaltyLedgerEntry
  }

  async listLedger(siteId: string, account?: string): Promise<LoyaltyLedgerEntry[]> {
    const where = account
      ? and(eq(cmsLoyaltyLedger.siteId, siteId), eq(cmsLoyaltyLedger.account, account))
      : eq(cmsLoyaltyLedger.siteId, siteId)
    return this.db.select({ id: cmsLoyaltyLedger.id, siteId: cmsLoyaltyLedger.siteId,
      account: cmsLoyaltyLedger.account, points: cmsLoyaltyLedger.points,
      reason: cmsLoyaltyLedger.reason, createdAt: cmsLoyaltyLedger.createdAt })
      .from(cmsLoyaltyLedger).where(where).orderBy(asc(cmsLoyaltyLedger.createdAt))
  }
}
