import type { ReactNode } from 'react';
import { PricingTableWidget } from './pricing-table-widget';
import { CourseCatalogWidget } from './course-catalog-widget';
import { SupportPortalWidget } from './support-portal-widget';
import { LivePollWidget } from './live-poll-widget';
import { EventRsvpWidget } from './event-rsvp-widget';
import { AffiliatePortalWidget } from './affiliate-portal-widget';
import { PublicRoadmapWidget } from './public-roadmap-widget';
import { ChangelogFeedWidget } from './changelog-feed-widget';
import { JobBoardWidget } from './job-board-widget';
import { MediaGalleryWidget } from './media-gallery-widget';
import { QuoteRequestWidget } from './quote-request-widget';
import { GlossaryIndexWidget } from './glossary-index-widget';
import { FaqAccordionWidget } from './faq-accordion-widget';
import { DirectoryGridWidget } from './directory-grid-widget';
import { ShortlinkQrWidget } from './shortlink-qr-widget';
import { NpsSurveyWidget } from './nps-survey-widget';
import { SecureVaultWidget } from './secure-vault-widget';
import { ClassifiedsBoardWidget } from './classifieds-board-widget';
import { CertificateVerifyWidget } from './certificate-verify-widget';
import { EsignPortalWidget } from './esign-portal-widget';
import { LicenseCheckerWidget } from './license-checker-widget';
import { PodcastPlayerWidget } from './podcast-player-widget';
import { StatusBoardWidget } from './status-board-widget';
import { AbVariantWidget } from './ab-variant-widget';
import { SocialFeedWidget } from './social-feed-widget';
import { InstagramFeedWidget } from './instagram-feed-widget';
import { ClientPortalWidget } from './client-portal-widget';
import { InvoiceViewerWidget } from './invoice-viewer-widget';
import { MapLocatorWidget } from './map-locator-widget';
import { ConsentBannerWidget } from './consent-banner-widget';
import { FeedbackBoardWidget } from './feedback-board-widget';
import { SmartTableWidget } from './smart-table-widget';
import { BrandKitWidget } from './brand-kit-widget';
import { WebhookStatusWidget } from './webhook-status-widget';
import { OnboardingTourWidget } from './onboarding-tour-widget';
import { TaskStatusWidget } from './task-status-widget';
import { LoyaltyWalletWidget } from './loyalty-wallet-widget';
import { ImportStatusWidget } from './import-status-widget';
import { LeaderboardWidget } from './leaderboard-widget';
import { QaForumWidget } from './qa-forum-widget';
import { FundraiserCardWidget } from './fundraiser-card-widget';
import { LiveChatWidget } from './live-chat-widget';
import { ExternalEntityListWidget } from './external-entity-list-widget';
import { FlowTriggerWidget } from './flow-trigger-widget';
import { WebformWizardWidget } from './webform-wizard-widget';
import { CheckoutWidget } from './checkout-widget';
type Props=Record<string,unknown>;type Render=(p:Props,s?:string)=>ReactNode;
export const COMMERCE_COMMUNITY_RENDERERS:Record<string,Render>={
 'ui.checkout':(p,s)=>s?<CheckoutWidget siteSlug={s} title={String(p.title??'Checkout')}/>:null,
 'ui.external_entity_list':(p,s)=>s?<ExternalEntityListWidget siteSlug={s} source={String(p.source??'')} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.flow_trigger_button':(p,s)=>s?<FlowTriggerWidget siteSlug={s} flowId={String(p.flowId??'')} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.webform_wizard':(p)=> <WebformWizardWidget steps={p.steps as string[]} agentProps={p.agentProps as Record<string,unknown>} /> ,
 'ui.pricing_table':(_p,s)=>s?<PricingTableWidget siteSlug={s}/>:null,
 'ui.course_catalog':(_p,s)=>s?<CourseCatalogWidget siteSlug={s}/>:null,
 'ui.support_portal':(_p,s)=>s?<SupportPortalWidget siteSlug={s}/>:null,
 'ui.live_poll':(p,s)=>s?<LivePollWidget siteSlug={s} pollId={String(p.pollId??'')}/>:null,
 'ui.event_rsvp':(_p,s)=>s?<EventRsvpWidget siteSlug={s}/>:null,
 'ui.affiliate_portal':(_p,s)=>s?<AffiliatePortalWidget siteSlug={s}/>:null,
 'ui.public_roadmap':(_p,s)=>s?<PublicRoadmapWidget siteSlug={s}/>:null,
 'ui.changelog_feed':(_p,s)=>s?<ChangelogFeedWidget siteSlug={s}/>:null,
 'ui.job_board':(_p,s)=>s?<JobBoardWidget siteSlug={s}/>:null,
 'ui.media_gallery':(_p,s)=>s?<MediaGalleryWidget siteSlug={s}/>:null,
 'ui.quote_request':(_p,s)=>s?<QuoteRequestWidget siteSlug={s}/>:null,
 'ui.glossary_index':(_p,s)=>s?<GlossaryIndexWidget siteSlug={s}/>:null,
 'ui.faq_accordion':(_p,s)=>s?<FaqAccordionWidget siteSlug={s}/>:null,
 'ui.directory_grid':(_p,s)=>s?<DirectoryGridWidget siteSlug={s}/>:null,
 'ui.shortlink_qr':(_p,s)=>s?<ShortlinkQrWidget siteSlug={s}/>:null,
 'ui.leaderboard':(_p,s)=>s?<LeaderboardWidget siteSlug={s}/>:null,
 'ui.qa_forum':(_p,s)=>s?<QaForumWidget siteSlug={s}/>:null,
 'ui.fundraiser_card':(_p,s)=>s?<FundraiserCardWidget siteSlug={s}/>:null,
 'ui.live_chat':(_p,s)=>s?<LiveChatWidget siteSlug={s}/>:null,
 'ui.nps_survey':(_p,s)=>s?<NpsSurveyWidget siteSlug={s}/>:null,
 'ui.secure_vault':()=> <SecureVaultWidget/>,
 'ui.classifieds_board':(_p,s)=>s?<ClassifiedsBoardWidget siteSlug={s}/>:null,
 'ui.certificate_verify':(_p,s)=>s?<CertificateVerifyWidget siteSlug={s}/>:null,
 'ui.esign_portal':(_p,s)=>s?<EsignPortalWidget siteSlug={s}/>:null,
 'ui.license_checker':(_p,s)=>s?<LicenseCheckerWidget siteSlug={s}/>:null,
 'ui.podcast_player':(_p,s)=>s?<PodcastPlayerWidget siteSlug={s}/>:null,
 'ui.status_board':(p,s)=>s?<StatusBoardWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.ab_variant':(p,s)=>s?<AbVariantWidget siteSlug={s} experimentId={String(p.experimentId??'')} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.social_feed':(p,s)=>s?<SocialFeedWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.instagram_feed':(p,s)=>s?<InstagramFeedWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.client_portal':(p,s)=>s?<ClientPortalWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.invoice_viewer':(p,s)=>s?<InvoiceViewerWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.map_locator':(p,s)=>s?<MapLocatorWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.consent_banner':(p,s)=>s?<ConsentBannerWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.feedback_board':(p,s)=>s?<FeedbackBoardWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.smart_table':(p,s)=>s?<SmartTableWidget siteSlug={s} tableId={String(p.tableId??'')||undefined} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.brand_kit':(p,s)=>s?<BrandKitWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.webhook_status':(p,s)=>s?<WebhookStatusWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.onboarding_tour':(p,s)=>s?<OnboardingTourWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.task_status':(p,s)=>s?<TaskStatusWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.loyalty_wallet':(p,s)=>s?<LoyaltyWalletWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
 'ui.import_status':(p,s)=>s?<ImportStatusWidget siteSlug={s} agentProps={p.agentProps as Record<string,unknown>}/>:null,
};
