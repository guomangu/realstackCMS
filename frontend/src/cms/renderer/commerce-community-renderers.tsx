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
type Props=Record<string,unknown>;type Render=(p:Props,s?:string)=>ReactNode;
export const COMMERCE_COMMUNITY_RENDERERS:Record<string,Render>={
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
};
