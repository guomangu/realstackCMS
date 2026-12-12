export type CraftLink = { label: string; route: string; hint?: string };
export type CraftGroup = { title: string; a11yTitle?: string; items: CraftLink[] };
const groups: [string, string][] = [
 ['Tableau de bord','dashboard'], ['Entrées','entries,entities,scheduler,workflows'], ['Catégories','taxonomies'],
 ['Ressources','media,galleries,brand-kit'], ['Pages & création','pages,canvas,views,cards,components,code-components'],
 ['Commerce','commerce,invoices,quotes,bookings,subscriptions,loyalty,affiliates'],
 ['Publics & communication','crm,emails,forms,surveys,feedback,social,shortlinks,experiments,onboarding'],
 ['Communauté & Portail','portal,tickets,courses,events,qa,chat,directory,classifieds,fundraisers,gamification,certificates,podcasts'],
 ['Utilisateurs','team,end-users'], ['GraphQL','graphql'],
 ['Extensions & automatisation','plugins,connectors,api-mapper,flows,webhooks,webhook-portal,automations,esign,licenses'],
 ['Utilitaires','utilities'], ['Réglages','settings'],
];
const labels: Record<string,string> = { dashboard:'Tableau de bord',entries:'Entrées',entities:'Types de contenu',scheduler:'Calendrier éditorial',workflows:'Circuits de validation',taxonomies:'Catégories',media:'Médiathèque',galleries:'Galeries','brand-kit':'Identité visuelle',pages:'Pages',canvas:'Éditeur visuel',views:'Vues',cards:'Cartes',components:'Composants','code-components':'Composants de code',crm:'CRM',emails:'E-mails',forms:'Formulaires',surveys:'Sondages',feedback:'Avis',social:'Réseaux sociaux & modération',shortlinks:'Liens courts',experiments:'Expériences',onboarding:'Prise en main',portal:'Portail',tickets:'Demandes',courses:'Cours',events:'Événements',qa:'Forum questions-réponses',chat:'Messagerie',directory:'Annuaire',classifieds:'Petites annonces',fundraisers:'Collectes',gamification:'Ludification',certificates:'Certificats',podcasts:'Podcasts',team:'Équipe','end-users':'Utilisateurs finaux',graphql:'GraphQL',plugins:'Extensions',connectors:'Connecteurs','api-mapper':'Correspondance API',flows:'Flux',webhooks:'Webhooks et événements','webhook-portal':'Portail webhook',automations:'Automatisations',esign:'Signature électronique',licenses:'Licences',utilities:'Utilitaires',settings:'Réglages',commerce:'Commerce',invoices:'Factures',quotes:'Devis',bookings:'Réservations',subscriptions:'Abonnements',loyalty:'Fidélité',affiliates:'Affiliés'};
export function craftSidebarGroups(_slug: string): CraftGroup[] {
 const legacyA11y: Record<string,string> = { 'Ressources':'Ressources / Assets', 'Pages & création':'Pages & Canvas', 'Commerce':'Commerce & Business', 'Publics & communication':'Audience & Marketing', 'Extensions & automatisation':'Extensions & Flux' };
 return groups.map(([title, routes]) => ({ title, a11yTitle: legacyA11y[title], items: routes.split(',').filter(Boolean).map(route => ({ route, label: labels[route] ?? route })) }));
}
