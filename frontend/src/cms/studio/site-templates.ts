import { TEMPLATE_ENTITIES } from './site-template-entities';

export interface TemplateField {
  name: string;
  label: string;
  fieldType: string;
}

export interface TemplateEntity {
  uid: string;
  displayName: string;
  singularName: string;
  pluralName: string;
  fields: TemplateField[];
}

export interface SiteTemplate {
  id: string;
  name: string;
  icon: string;
  hint: string;
  entities: TemplateEntity[];
  pages: { slug: string; path: string; title: string }[];
  samples: Record<string, Record<string, unknown>[]>;
}

const { articleEntity, productEntity, placeEntity } = TEMPLATE_ENTITIES;

/** Modèles de départ « clé en main » en 1 clic (surpasse Strapi : pas d'écran vide au démarrage). */
export const SITE_TEMPLATES: SiteTemplate[] = [
  {
    id: 'blog',
    name: 'Blog',
    icon: '📝',
    hint: 'Articles avec titre, résumé et date — prêt à publier.',
    entities: [articleEntity],
    pages: [
      { slug: 'accueil', path: '/', title: 'Accueil' },
      { slug: 'articles', path: '/articles', title: 'Articles' },
    ],
    samples: {
      article: [
        { title: 'Bienvenue sur mon blog', slug: 'bienvenue', excerpt: 'Premier article de démonstration.', publishedAt: '2026-12-01' },
        { title: 'Deuxième article', slug: 'deuxieme-article', excerpt: 'Un autre contenu exemple.', publishedAt: '2026-12-02' },
      ],
    },
  },
  {
    id: 'vitrine',
    name: 'Vitrine',
    icon: '🏪',
    hint: 'Produits avec prix et stock pour présenter une offre.',
    entities: [productEntity],
    pages: [
      { slug: 'accueil', path: '/', title: 'Accueil' },
      { slug: 'catalogue', path: '/catalogue', title: 'Catalogue' },
    ],
    samples: {
      product: [
        { name: 'Produit exemple A', slug: 'produit-a', price: 19.9, inStock: true, description: 'Description de démonstration.' },
        { name: 'Produit exemple B', slug: 'produit-b', price: 49.0, inStock: false, description: 'Autre produit de démonstration.' },
      ],
    },
  },
  {
    id: 'annuaire',
    name: 'Annuaire',
    icon: '📍',
    hint: 'Lieux avec ville et position GPS, affichables sur une carte.',
    entities: [placeEntity],
    pages: [
      { slug: 'accueil', path: '/', title: 'Accueil' },
      { slug: 'carte', path: '/carte', title: 'Carte' },
    ],
    samples: {
      place: [
        { name: 'Bureau exemple', slug: 'bureau-exemple', city: 'Colmar', location: { lat: 48.08, lng: 7.36, label: 'Colmar' } },
      ],
    },
  },
];
