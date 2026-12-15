import type { ComponentType, ReactNode } from 'react'
import type { RenderedPage } from '@/cms/types'

/** Un composant peut reprendre `fallback` ou remplacer le rendu d’un site. */
export type SiteCustomization = ComponentType<{ rendered: RenderedPage; fallback: ReactNode }>

// Importer statiquement les composants propres au site et les associer à son slug.
export const siteCustomizations: Readonly<Record<string, SiteCustomization>> = {}
