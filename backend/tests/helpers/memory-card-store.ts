import { randomUUID } from 'node:crypto'
import { ApiError } from '../../src/lib/errors.js'
import type { CardStore, CardInput } from '../../src/cms/cards/card-repo.js'
import type { CardTemplate } from '../../src/cms/cards/card.types.js'
export function memoryCardStore(cards: Map<string, CardTemplate>): CardStore {
  const key = (siteId: string, uid: string) => `${siteId}:${uid}`
  return {
    listBySite: async (siteId) => [...cards.values()].filter((card) => card.siteId === siteId),
    findByUid: async (siteId, uid) => cards.get(key(siteId, uid)) ?? null,
    upsert: async (siteId, input: CardInput) => {
      const k = key(siteId, input.uid), existing = cards.get(k)
      const card: CardTemplate = { id: existing?.id ?? randomUUID(), siteId, uid: input.uid, name: input.name, entityUid: input.entityUid, defaultDepth: input.defaultDepth ?? 2, layoutVariant: input.layoutVariant ?? 'stack', slots: input.slots ?? {}, styleConfig: input.styleConfig ?? {}, interactionConfig: input.interactionConfig ?? {}, version: existing ? existing.version + 1 : 1 }
      cards.set(k, card); return card
    },
    softDelete: async (siteId, uid) => { if (!cards.delete(key(siteId, uid))) throw new ApiError(404, 'CARD_NOT_FOUND', 'Carte introuvable.') },
  }
}
