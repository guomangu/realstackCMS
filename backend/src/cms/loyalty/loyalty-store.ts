import { createHash, randomUUID } from 'node:crypto'

export type GiftCardStatus = 'active' | 'redeemed'

export interface GiftCardSummary {
  id: string
  siteId: string
  code: string
  balanceCents: number
  status: GiftCardStatus
}

export interface LoyaltyLedgerEntry {
  id: string
  siteId: string
  account: string
  points: number
  reason: string
  createdAt: Date
}

interface StoredGiftCard extends GiftCardSummary {
  codeHash: string
}

export const hashGiftCardCode = (code: string) =>
  createHash('sha256').update(code).digest('hex')

const publicCard = ({ codeHash: _hash, ...card }: StoredGiftCard): GiftCardSummary => card

export class LoyaltyStore {
  private cards = new Map<string, StoredGiftCard>()
  private ledger: LoyaltyLedgerEntry[] = []

  async listGiftCards(siteId: string): Promise<Omit<GiftCardSummary, 'code'>[]> {
    return [...this.cards.values()].filter((card) => card.siteId === siteId)
      .map(({ codeHash: _hash, code: _code, ...card }) => card)
  }

  async getGiftCard(siteId: string, code: string): Promise<GiftCardSummary | null> {
    const card = this.cards.get(hashGiftCardCode(code))
    return card?.siteId === siteId ? publicCard(card) : null
  }

  async createGiftCard(siteId: string, code: string, balanceCents: number): Promise<GiftCardSummary> {
    const codeHash = hashGiftCardCode(code)
    if (this.cards.has(codeHash)) throw new Error('Gift card already exists')
    const card: StoredGiftCard = {
      id: randomUUID(), siteId, code, codeHash, balanceCents, status: 'active',
    }
    this.cards.set(codeHash, card)
    return publicCard(card)
  }

  async redeemGiftCard(siteId: string, code: string, amountCents: number): Promise<boolean> {
    const card = this.cards.get(hashGiftCardCode(code))
    if (!card || card.siteId !== siteId || card.status !== 'active' ||
      !Number.isSafeInteger(amountCents) || amountCents <= 0 || card.balanceCents < amountCents) return false
    card.balanceCents -= amountCents
    if (card.balanceCents === 0) card.status = 'redeemed'
    return true
  }

  async getAccount(siteId: string, account: string) {
    const points = this.ledger.filter((entry) => entry.siteId === siteId && entry.account === account)
      .reduce((total, entry) => total + entry.points, 0)
    return { siteId, account, points }
  }

  async adjustPoints(siteId: string, account: string, points: number, reason = 'adjustment'): Promise<LoyaltyLedgerEntry> {
    const entry: LoyaltyLedgerEntry = { id: randomUUID(), siteId, account, points, reason, createdAt: new Date() }
    this.ledger.push(entry)
    return entry
  }

  async listLedger(siteId: string, account?: string): Promise<LoyaltyLedgerEntry[]> {
    return this.ledger.filter((entry) => entry.siteId === siteId && (!account || entry.account === account))
  }
}
