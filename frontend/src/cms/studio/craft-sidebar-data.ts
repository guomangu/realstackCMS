export type CraftLink = { label: string; route: string; hint?: string };
export type CraftGroup = { title: string; items: CraftLink[] };
const groups: [string, string][] = [
 ['Tableau de bord','dashboard'], ['Entrées','entries,entities,scheduler,workflows'], ['Catégories','taxonomies'],
 ['Ressources / Assets','media,galleries,brand-kit'], ['Pages & Canvas','pages,canvas,views,cards,components,code-components'],
 ['Commerce & Business','commerce,invoices,quotes,bookings,subscriptions,loyalty,affiliates'],
 ['Audience & Marketing','crm,emails,forms,surveys,feedback,social,shortlinks,experiments,onboarding'],
 ['Communauté & Portail','portal,tickets,courses,events,qa,chat,directory,classifieds,fundraisers,gamification,certificates,podcasts'],
 ['Utilisateurs','team,end-users'], ['GraphQL','graphql'],
 ['Extensions & Flux','plugins,connectors,api-mapper,flows,webhooks,webhook-portal,automations,esign,licenses'],
 ['Utilitaires','utilities'], ['Réglages','settings'],
];
const labels: Record<string,string> = { dashboard:'Tableau de bord',entries:'Entrées',entities:'Types de contenu',scheduler:'Calendrier éditorial',workflows:'Workflows',taxonomies:'Catégories',media:'Médiathèque',galleries:'Galeries','brand-kit':'Brand Kit',pages:'Pages',canvas:'Canvas',views:'Vues',cards:'Cartes',components:'Composants','code-components':'Code Components',crm:'CRM',emails:'E-mails',forms:'Formulaires',surveys:'Sondages',feedback:'Feedback',social:'Réseaux sociaux',shortlinks:'Liens courts',experiments:'Expériences',onboarding:'Onboarding',portal:'Portail',tickets:'Tickets',courses:'Cours',events:'Événements',qa:'Forum Q&A',chat:'Chat',directory:'Annuaire',classifieds:'Petites annonces',fundraisers:'Collectes',gamification:'Gamification',certificates:'Certificats',podcasts:'Podcasts',team:'Équipe','end-users':'Utilisateurs finaux',graphql:'GraphQL',plugins:'Extensions',connectors:'Connecteurs','api-mapper':'API Mapper',flows:'Flows',webhooks:'Webhooks & Événements','webhook-portal':'Webhook Portal',automations:'Automatisations',esign:'E-signatures',licenses:'Licences',utilities:'Utilitaires',settings:'Réglages',commerce:'Commerce',invoices:'Factures',quotes:'Devis',bookings:'Réservations',subscriptions:'Abonnements',loyalty:'Fidélité',affiliates:'Affiliés'};
export function craftSidebarGroups(_slug: string): CraftGroup[] {
 return groups.map(([title, routes]) => ({ title, items: routes.split(',').filter(Boolean).map(route => ({ route, label: labels[route] ?? route })) }));
}
