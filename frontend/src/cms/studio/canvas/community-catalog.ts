export const COMMUNITY_WIDGETS = [
  { type: 'ui.form_embed', label: 'Formulaire', category: 'Communauté', slots: [], props: { formUid: { type: 'string' }, title: { type: 'string' } } },
  { type: 'ui.reaction_bar', label: 'Réactions', category: 'Communauté', slots: [], props: { title: { type: 'string' }, entityUid: { type: 'string' }, docId: { type: 'string' } } },
  { type: 'ui.wiki_toc', label: 'Sommaire Wiki', category: 'Communauté', slots: [], props: { title: { type: 'string' } } },
  { type: 'ui.comment_list', label: 'Commentaires', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, postSlug: { type: 'string' }, title: { type: 'string' } } },
  { type: 'ui.wiki_history', label: 'Historique Wiki', category: 'Communauté', slots: [], props: { slug: { type: 'string' }, title: { type: 'string' }, entityUid: { type: 'string' } } },
  { type: 'ui.notification_bell', label: 'Notifications', category: 'Communauté', slots: [], props: { title: { type: 'string' }, handle: { type: 'string' } } },
  { type: 'ui.theme_switcher', label: 'Changer le thème', category: 'Communauté', slots: [], props: { title: { type: 'string' } } },
  { type: 'ui.wiki_backlinks', label: 'Pages liées Wiki', category: 'Communauté', slots: [], props: { slug: { type: 'string' }, entityUid: { type: 'string' }, title: { type: 'string' } } },
  { type: 'ui.community_stats', label: 'Statistiques communauté', category: 'Communauté', slots: [], props: { title: { type: 'string' } } },
  { type: 'ui.contributors_grid', label: 'Contributeurs', category: 'Communauté', slots: [], props: { limit: { type: 'number' }, title: { type: 'string' } } },
  { type: 'ui.tag_cloud', label: 'Nuage de tags', category: 'Communauté', slots: [], props: { limit: { type: 'number' }, title: { type: 'string' } } },
  { type: 'ui.doc_neighbors', label: 'Page préc./suiv.', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, slug: { type: 'string' }, title: { type: 'string' } } },
  { type: 'ui.activity_feed', label: 'Activité récente', category: 'Communauté', slots: [], props: { limit: { type: 'number' }, title: { type: 'string' } } },
  { type: 'ui.trending_feed', label: 'Tendances', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, limit: { type: 'number' }, title: { type: 'string' } } },
  { type: 'ui.author_profile', label: 'Profil auteur', category: 'Communauté', slots: [], props: { handle: { type: 'string' }, title: { type: 'string' } } },
] as const;
export const BREADCRUMBS_WIDGET = { type: 'ui.breadcrumbs_bar', label: 'Fil d’Ariane', category: 'Communauté', slots: [], props: { path: { type: 'string' }, title: { type: 'string' } } } as const;
export const BOOKMARK_WIDGET = { type: 'ui.bookmark_button', label: 'Bouton Favori', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, docId: { type: 'string' }, slug: { type: 'string' }, docTitle: { type: 'string' }, label: { type: 'string' } } } as const;
export const MARKDOWN_EXPORT_WIDGET = { type: 'ui.markdown_export', label: 'Export Markdown (.md)', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, slug: { type: 'string' }, label: { type: 'string' } } } as const;
export const SHARE_BAR_WIDGET = { type: 'ui.share_bar', label: 'Barre de partage', category: 'Communauté', slots: [], props: { path: { type: 'string' }, title: { type: 'string' }, label: { type: 'string' } } } as const;
export const SITE_NAV_WIDGET = { type: 'ui.site_nav', label: 'Menu navigation site', category: 'Communauté', slots: [], props: { title: { type: 'string' }, orientation: { type: 'string' } } } as const;
export const READING_STATS_WIDGET = { type: 'ui.reading_stats', label: 'Stats de lecture', category: 'Communauté', slots: [], props: { entityUid: { type: 'string' }, slug: { type: 'string' }, title: { type: 'string' } } } as const;
export const CALLOUT_BOX_WIDGET = { type: 'ui.callout_box', label: 'Encadré / Alerte Wiki', category: 'Communauté', slots: [], props: { variant: { type: 'string' }, title: { type: 'string' }, text: { type: 'string' } } } as const;
export const FORMS_DIRECTORY_WIDGET = { type: 'ui.forms_directory', label: 'Annuaire formulaires', category: 'Communauté', slots: [], props: { title: { type: 'string' }, limit: { type: 'number' } } } as const;
export const FORM_STATS_WIDGET = { type: 'ui.form_stats', label: 'Compteur formulaire', category: 'Communauté', slots: [], props: { uid: { type: 'string' }, title: { type: 'string' } } } as const;
export const POPULAR_PAGES_WIDGET = { type: 'ui.popular_pages', label: 'Pages populaires', category: 'Communauté', slots: [], props: { limit: { type: 'number' } } } as const;
export const PRODUCT_CATALOG_WIDGET = { type: 'ui.product_catalog', label: 'Catalogue produits', category: 'Commerce', slots: [], props: {} } as const;
export const NEWSLETTER_SIGNUP_WIDGET = { type: 'ui.newsletter_signup', label: 'Inscription newsletter', category: 'Communauté', slots: [], props: {} } as const;
export const BOOKING_CALENDAR_WIDGET = { type: 'ui.booking_calendar', label: 'Calendrier de réservation', category: 'Commerce', slots: [], props: {} } as const;
export const FEDERATED_FEED_WIDGET = { type: 'ui.federated_feed', label: 'Flux fédéré', category: 'Communauté', slots: [], props: {} } as const;
export const PRICING_TABLE_WIDGET = { type: 'ui.pricing_table', label: 'Tableau des offres', category: 'Commerce', slots: [], props: {} } as const;
export const COURSE_CATALOG_WIDGET = { type: 'ui.course_catalog', label: 'Catalogue de cours', category: 'Formation', slots: [], props: {} } as const;
export const SUPPORT_PORTAL_WIDGET = { type: 'ui.support_portal', label: 'Portail support', category: 'Communauté', slots: [], props: {} } as const;
export const LIVE_POLL_WIDGET = { type: 'ui.live_poll', label: 'Sondage', category: 'Communauté', slots: [], props: { pollId: { type: 'string' } } } as const;
export const EVENT_RSVP_WIDGET = { type: 'ui.event_rsvp', label: 'Inscription événement', category: 'Communauté', slots: [], props: {} } as const;
export const AFFILIATE_PORTAL_WIDGET = { type: 'ui.affiliate_portal', label: 'Portail affilié', category: 'Commerce', slots: [], props: {} } as const;
export const PUBLIC_ROADMAP_WIDGET = { type: 'ui.public_roadmap', label: 'Roadmap publique', category: 'Communauté', slots: [], props: {} } as const;
export const CHANGELOG_FEED_WIDGET = { type: 'ui.changelog_feed', label: 'Fil des nouveautés', category: 'Communauté', slots: [], props: {} } as const;
export const JOB_BOARD_WIDGET = { type: 'ui.job_board', label: 'Offres d’emploi', category: 'Communauté', slots: [], props: {} } as const;
export const MEDIA_GALLERY_WIDGET = { type: 'ui.media_gallery', label: 'Galerie média', category: 'Médias', slots: [], props: {} } as const;
export const QUOTE_REQUEST_WIDGET = { type: 'ui.quote_request', label: 'Demande de devis', category: 'Commerce', slots: [], props: {} } as const;
export const GLOSSARY_INDEX_WIDGET = { type: 'ui.glossary_index', label: 'Index du glossaire', category: 'Communauté', slots: [], props: {} } as const;
export const FAQ_ACCORDION_WIDGET = { type: 'ui.faq_accordion', label: 'FAQ accordéon', category: 'Communauté', slots: [], props: {} } as const;
export const DIRECTORY_GRID_WIDGET = { type: 'ui.directory_grid', label: 'Annuaire', category: 'Communauté', slots: [], props: {} } as const;
export const SHORTLINK_QR_WIDGET = { type: 'ui.shortlink_qr', label: 'Lien court / QR', category: 'Outils', slots: [], props: {} } as const;
export const LEADERBOARD_WIDGET = { type: 'ui.leaderboard', label: 'Classement', category: 'Communauté', slots: [], props: {} } as const;
export const QA_FORUM_WIDGET = { type: 'ui.qa_forum', label: 'Forum Q&A', category: 'Communauté', slots: [], props: {} } as const;
export const FUNDRAISER_CARD_WIDGET = { type: 'ui.fundraiser_card', label: 'Campagne de dons', category: 'Commerce', slots: [], props: {} } as const;
export const LIVE_CHAT_WIDGET = { type: 'ui.live_chat', label: 'Chat en direct', category: 'Communauté', slots: [], props: {} } as const;
export const NPS_SURVEY_WIDGET = { type: 'ui.nps_survey', label: 'Sondage NPS', category: 'Communauté', slots: [], props: {} } as const;
export const SECURE_VAULT_WIDGET = { type: 'ui.secure_vault', label: 'Coffre sécurisé', category: 'Outils', slots: [], props: {} } as const;
export const CLASSIFIEDS_BOARD_WIDGET = { type: 'ui.classifieds_board', label: 'Petites annonces', category: 'Communauté', slots: [], props: {} } as const;
export const CERTIFICATE_VERIFY_WIDGET = { type: 'ui.certificate_verify', label: 'Vérifier un certificat', category: 'Formation', slots: [], props: {} } as const;
export const ESIGN_PORTAL_WIDGET = { type: 'ui.esign_portal', label: 'Portail signature', category: 'Outils', slots: [], props: {} } as const;
export const LICENSE_CHECKER_WIDGET = { type: 'ui.license_checker', label: 'Vérifier licence', category: 'Outils', slots: [], props: {} } as const;
export const PODCAST_PLAYER_WIDGET = { type: 'ui.podcast_player', label: 'Lecteur podcast', category: 'Médias', slots: [], props: {} } as const;
export const STATUS_BOARD_WIDGET = { type: 'ui.status_board', label: 'Status Board', category: 'Outils', slots: [], props: {} } as const;
export const AB_VARIANT_WIDGET = { type: 'ui.ab_variant', label: 'Variante A/B', category: 'Outils', slots: [], props: { experimentId: { type: 'string' } } } as const;
export const SOCIAL_FEED_WIDGET = { type: 'ui.social_feed', label: 'Fil social', category: 'Communauté', slots: [], props: {} } as const;
export const CLIENT_PORTAL_WIDGET = { type: 'ui.client_portal', label: 'Portail client', category: 'Outils', slots: [], props: {} } as const;
export const INVOICE_VIEWER_WIDGET = { type: 'ui.invoice_viewer', label: 'Facture HTML', category: 'Commerce', slots: [], props: {} } as const;
export const MAP_LOCATOR_WIDGET = { type: 'ui.map_locator', label: 'Carte des lieux', category: 'Commerce', slots: [], props: {} } as const;
export const CONSENT_BANNER_WIDGET = { type: 'ui.consent_banner', label: 'Bannière de consentement', category: 'Outils', slots: [], props: {} } as const;
export const FEEDBACK_BOARD_WIDGET = { type: 'ui.feedback_board', label: 'Tableau feedback', category: 'Communauté', slots: [], props: {} } as const;
export const SMART_TABLE_WIDGET = { type: 'ui.smart_table', label: 'Table intelligente', category: 'Outils', slots: [], props: { tableId: { type: 'string' } } } as const;
export const BRAND_KIT_WIDGET = { type: 'ui.brand_kit', label: 'Brand Kit', category: 'Design', slots: [], props: {} } as const;
export const WEBHOOK_STATUS_WIDGET = { type: 'ui.webhook_status', label: 'État Webhooks', category: 'Outils', slots: [], props: {} } as const;
export const ONBOARDING_TOUR_WIDGET = { type: 'ui.onboarding_tour', label: 'Parcours de bienvenue', category: 'Outils', slots: [], props: {} } as const;
export const TASK_STATUS_WIDGET = { type: 'ui.task_status', label: 'État de tâche', category: 'Outils', slots: [], props: {} } as const;
export const LOYALTY_WALLET_WIDGET = { type: 'ui.loyalty_wallet', label: 'Portefeuille fidélité', category: 'Commerce', slots: [], props: {} } as const;
export const IMPORT_STATUS_WIDGET = { type: 'ui.import_status', label: 'État d’import', category: 'Outils', slots: [], props: {} } as const;
export const EXTERNAL_ENTITY_LIST_WIDGET={type:'ui.external_entity_list',label:'External entities',category:'Intégrations',slots:[],props:{source:{type:'string'}}} as const;
export const FLOW_TRIGGER_WIDGET={type:'ui.flow_trigger_button',label:'Run flow',category:'Automatisation',slots:[],props:{flowId:{type:'string'}}} as const;
export const WEBFORM_WIZARD_WIDGET={type:'ui.webform_wizard',label:'Webform wizard',category:'Formulaires',slots:[],props:{steps:{type:'array'}}} as const;
export const COMMUNITY_WIDGET_CATALOG = [...COMMUNITY_WIDGETS, EXTERNAL_ENTITY_LIST_WIDGET,FLOW_TRIGGER_WIDGET,WEBFORM_WIZARD_WIDGET, BREADCRUMBS_WIDGET, BOOKMARK_WIDGET, MARKDOWN_EXPORT_WIDGET, SHARE_BAR_WIDGET, SITE_NAV_WIDGET, READING_STATS_WIDGET, CALLOUT_BOX_WIDGET, FORMS_DIRECTORY_WIDGET, FORM_STATS_WIDGET, POPULAR_PAGES_WIDGET, PRODUCT_CATALOG_WIDGET, NEWSLETTER_SIGNUP_WIDGET, BOOKING_CALENDAR_WIDGET, FEDERATED_FEED_WIDGET, PRICING_TABLE_WIDGET, COURSE_CATALOG_WIDGET, SUPPORT_PORTAL_WIDGET, LIVE_POLL_WIDGET, EVENT_RSVP_WIDGET, AFFILIATE_PORTAL_WIDGET, PUBLIC_ROADMAP_WIDGET, CHANGELOG_FEED_WIDGET, JOB_BOARD_WIDGET, MEDIA_GALLERY_WIDGET, QUOTE_REQUEST_WIDGET, GLOSSARY_INDEX_WIDGET, FAQ_ACCORDION_WIDGET, DIRECTORY_GRID_WIDGET, SHORTLINK_QR_WIDGET, LEADERBOARD_WIDGET, QA_FORUM_WIDGET, FUNDRAISER_CARD_WIDGET, LIVE_CHAT_WIDGET, NPS_SURVEY_WIDGET, SECURE_VAULT_WIDGET, CLASSIFIEDS_BOARD_WIDGET, CERTIFICATE_VERIFY_WIDGET, ESIGN_PORTAL_WIDGET, LICENSE_CHECKER_WIDGET, PODCAST_PLAYER_WIDGET, STATUS_BOARD_WIDGET, AB_VARIANT_WIDGET, SOCIAL_FEED_WIDGET, CLIENT_PORTAL_WIDGET, INVOICE_VIEWER_WIDGET, MAP_LOCATOR_WIDGET, CONSENT_BANNER_WIDGET, FEEDBACK_BOARD_WIDGET, SMART_TABLE_WIDGET, BRAND_KIT_WIDGET, WEBHOOK_STATUS_WIDGET, ONBOARDING_TOUR_WIDGET, TASK_STATUS_WIDGET, LOYALTY_WALLET_WIDGET, IMPORT_STATUS_WIDGET] as const;
export function explicitPropsForType(type: string): string[] {
  const widget = COMMUNITY_WIDGET_CATALOG.find(item => item.type === type);
  return widget ? Object.keys(widget.props) : [];
}
