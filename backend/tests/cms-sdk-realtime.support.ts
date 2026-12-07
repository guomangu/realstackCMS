import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createEventBus } from '../src/cms/events/event-bus.js'
import { generateSdk, pascalCase } from '../src/cms/ai/sdk-generator.js'
import { isPreviewEvent } from '../src/routes/cms-realtime.js'
import { createCmsContext } from '../src/cms/cms-context.js'
import type { SiteSchema } from '../src/cms/registry/registry.types.js'
import { createMemoryStores } from './helpers/memory-stores.js'

const fakeSchema: SiteSchema = {
  site: { id: 's1', slug: 'demo', name: 'Démo', domain: null, defaultLocale: 'fr', locales: ['fr'], themeTokens: {}, navigation: [], seoDefaults: {}, status: 'published' },
  entityTypes: [
    {
      id: 'e1',
      siteId: 's1',
      uid: 'blog_post',
      displayName: 'Article',
      singularName: 'article',
      pluralName: 'articles',
      fields: [
        { id: 'f1', entityTypeId: 'e1', name: 'title', label: 'Titre', fieldType: 'string', required: true, uniqueValue: false, indexed: true, searchable: true, localized: true, defaultValue: null, validationRules: {}, relationConfig: null, uiHints: {}, position: 0 },
        { id: 'f2', entityTypeId: 'e1', name: 'cover', label: 'Couverture', fieldType: 'media', required: false, uniqueValue: false, indexed: false, searchable: false, localized: false, defaultValue: null, validationRules: {}, relationConfig: null, uiHints: {}, position: 1 },
        { id: 'f3', entityTypeId: 'e1', name: 'location', label: 'Lieu', fieldType: 'geo_point', required: false, uniqueValue: false, indexed: true, searchable: false, localized: false, defaultValue: null, validationRules: {}, relationConfig: null, uiHints: {}, position: 2 },
      ],
    },
  ],
}
export { assert, describe, it, createApp, createEventBus, generateSdk, pascalCase, isPreviewEvent, createCmsContext, SiteSchema, createMemoryStores, fakeSchema }
