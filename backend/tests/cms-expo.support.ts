import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createEventBus } from '../src/cms/events/event-bus.js'
import { buildAppConfig, signPreviewLink, verifyPreviewLink } from '../src/cms/expo/expo-service.js'
import { toSdui } from '../src/cms/expo/sdui-serializer.js'
import { buildUpdatesManifest, parseExpoHeaders, selectUpdate } from '../src/cms/expo/updates-protocol.js'
import type { ExpoAppDef, ExpoReleaseDef } from '../src/cms/expo/expo.types.js'
import type { RenderedPage } from '../src/cms/pages/page-renderer.js'
import { createMemoryExpoStore } from './helpers/memory-expo-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDomainStore } from './helpers/memory-domain-store.js'

const appDef = (over: Partial<ExpoAppDef> = {}): ExpoAppDef => ({
  id: 'app1',
  siteId: 's1',
  slug: 'myapp',
  name: 'My App',
  iosBundleId: 'ch.example.myapp',
  androidPackage: 'ch.example.myapp',
  runtimeVersion: '1.0.0',
  branding: { primary: '#336699' },
  navigation: [],
  featureFlags: { newHome: true },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  ...over,
})

const releaseDef = (over: Partial<ExpoReleaseDef> = {}): ExpoReleaseDef => ({
  id: 'rel1',
  appId: 'app1',
  channel: 'production',
  runtimeVersion: '1.0.0',
  platform: 'all',
  bundleAssetId: 'media-uuid-1',
  assetsManifest: [{ key: 'icon.png' }],
  commitSha: 'abc123',
  notes: null,
  isActive: true,
  createdAt: new Date().toISOString(),
  ...over,
})
export { assert, describe, it, createApp, createEventBus, buildAppConfig, signPreviewLink, verifyPreviewLink, toSdui, buildUpdatesManifest, parseExpoHeaders, selectUpdate, ExpoAppDef, ExpoReleaseDef, RenderedPage, createMemoryExpoStore, createMemoryStores, createMemoryDomainStore, appDef, releaseDef }
