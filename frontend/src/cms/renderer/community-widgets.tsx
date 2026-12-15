import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { SiteLink as Link } from '@/components/site-link';
import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { cmsCommunity } from '@/cms/api/cms-community-client';
import { cmsBookmarks } from '@/cms/api/cms-bookmarks-client';
import { readVisitorJwt, VISITOR_SESSION_CHANGED_EVENT } from '@/cms/api/cms-social-interactions-client';
import { SocialLikeControl } from './social-like-control';
import type { CanvasNode } from '../types-canvas';
import { FormEmbedWidget } from '@/cms/studio/forms/form-embed-widget';
import { CommentThreadWidget } from './comment-thread-widget';
import { WikiHistoryWidget } from './wiki-history-widget';
import { NotificationFeedWidget } from './notification-feed-widget';
import { ThemeModeSwitcher } from './theme-mode-switcher';
import { AuthorProfileWidget } from './author-profile-widget';
import { WikiBacklinksWidget } from './wiki-backlinks-widget';
import { CommunityStatsWidget } from './community-stats-widget';
import { TrendingFeedWidget } from './trending-feed-widget';
import { ContributorsGridWidget } from './contributors-grid-widget';
import { TagCloudWidget } from './tag-cloud-widget';
import { DocNeighborsWidget } from './doc-neighbors-widget';
import { ActivityFeedWidget } from './activity-feed-widget';
import { BreadcrumbsWidget } from './breadcrumbs-widget';
import { BookmarkButtonWidget } from './bookmark-button-widget';
import { MarkdownExportWidget } from './markdown-export-widget';
import { ShareBarWidget } from './share-bar-widget';
import { SiteNavWidget } from './site-nav-widget';
import { ReadingStatsWidget } from './reading-stats-widget';
import { CalloutBoxWidget } from './callout-box-widget';
import { FormsDirectoryWidget } from './forms-directory-widget';
import { FormStatsWidget } from './form-stats-widget';
import { PopularPagesWidget } from './popular-pages-widget';
import { ProductCatalogWidget } from './product-catalog-widget';
import { NewsletterSignupWidget } from './newsletter-signup-widget';
import { BookingCalendarWidget } from './booking-calendar-widget';
import { FederatedFeedWidget } from './federated-feed-widget';
import { COMMERCE_COMMUNITY_RENDERERS } from './commerce-community-renderers';
import { SocialComposerWidget } from './social-composer-widget';
type Props = Record<string, unknown>;
const str = (p: Props, k: string, fallback = '') => String(p[k] ?? fallback);
const opt = (p: Props, k: string) => str(p, k) || undefined;
const num = (p: Props, k: string) => Number(p[k]) || undefined;
type Renderer = (p: Props, siteSlug?: string) => ReactNode;
export const COMMUNITY_WIDGET_RENDERERS: Record<string, Renderer> = {
 ...COMMERCE_COMMUNITY_RENDERERS,
 'ui.form_embed': (p,s) => s ? p.presentation === 'social-composer' ? <SocialComposerWidget siteSlug={s} formUid={str(p,'formUid')}/> : <View style={{gap:8}}>{p.title?<ThemedText type="subtitle">{str(p,'title')}</ThemedText>:null}<FormEmbedWidget siteSlug={s} formUid={str(p,'formUid')}/></View> : null,
 'ui.forms_directory': (p,s) => s?<FormsDirectoryWidget siteSlug={s} title={opt(p,'title')} limit={num(p,'limit')}/>:null,
 'ui.form_stats': (p,s) => s?<FormStatsWidget siteSlug={s} uid={opt(p,'uid')} title={opt(p,'title')}/>:null,
 'ui.popular_pages': (p,s) => s?<PopularPagesWidget siteSlug={s} limit={num(p,'limit')}/>:null,
 'ui.product_catalog': (_p,s) => s?<ProductCatalogWidget siteSlug={s}/>:null,
 'ui.newsletter_signup': (_p,s) => s?<NewsletterSignupWidget siteSlug={s}/>:null,
 'ui.booking_calendar': (_p,s) => s?<BookingCalendarWidget siteSlug={s}/>:null,
 'ui.federated_feed': (_p,s) => s?<FederatedFeedWidget siteSlug={s}/>:null,
 'ui.reaction_bar': (p,s) => <ReactionBarWidget siteSlug={s} entityUid={str(p,'entityUid')} docId={str(p,'docId')} count={Number(p.count??p.likes??0)} type={str(p,'reactionType','like')}/>,
 'ui.wiki_toc': (_p,s) => s?<WikiTocWidget siteSlug={s}/>:null,
 'ui.comment_list': (p,s) => s?<CommentThreadWidget siteSlug={s} entityUid={opt(p,'entityUid')} postSlug={opt(p,'postSlug')} targetEntityUid={opt(p,'targetEntityUid')} documentId={opt(p,'documentId')} title={opt(p,'title')} presentation={opt(p,'presentation')}/>:null,
 'ui.wiki_history': (p,s) => s?<WikiHistoryWidget siteSlug={s} slug={str(p,'slug')} entityUid={opt(p,'entityUid')} title={opt(p,'title')}/>:null,
 'ui.notification_bell': (p,s) => s?<NotificationFeedWidget siteSlug={s} handle={opt(p,'handle')} title={opt(p,'title')}/>:null,
 'ui.theme_switcher': p=><ThemeModeSwitcher title={str(p,'title','Apparence')}/>,
 'ui.author_profile': (p,s) => s?<AuthorProfileWidget siteSlug={s} handle={str(p,'handle')} title={opt(p,'title')}/>:null,
 'ui.wiki_backlinks': (p,s) => s?<WikiBacklinksWidget siteSlug={s} slug={str(p,'slug')} entityUid={opt(p,'entityUid')} title={opt(p,'title')}/>:null,
 'ui.community_stats': (p,s) => s?<CommunityStatsWidget siteSlug={s} title={opt(p,'title')}/>:null,
 'ui.trending_feed': (p,s) => s?<TrendingFeedWidget siteSlug={s} entityUid={opt(p,'entityUid')} limit={num(p,'limit')} title={opt(p,'title')}/>:null,
 'ui.contributors_grid': (p,s) => s?<ContributorsGridWidget siteSlug={s} limit={num(p,'limit')} title={opt(p,'title')}/>:null,
 'ui.tag_cloud': (p,s) => s?<TagCloudWidget siteSlug={s} limit={num(p,'limit')} title={opt(p,'title')}/>:null,
 'ui.doc_neighbors': (p,s) => s?<DocNeighborsWidget siteSlug={s} entityUid={str(p,'entityUid')} slug={str(p,'slug')} title={opt(p,'title')}/>:null,
 'ui.activity_feed': (p,s) => s?<ActivityFeedWidget siteSlug={s} limit={num(p,'limit')} title={opt(p,'title')}/>:null,
 'ui.breadcrumbs_bar': (p,s) => s?<BreadcrumbsWidget siteSlug={s} path={opt(p,'path')} title={opt(p,'title')}/>:null,
 'ui.bookmark_button': (p,s) => s?<BookmarkButtonWidget siteSlug={s} entityUid={str(p,'entityUid')} docId={str(p,'docId')} slug={opt(p,'slug')} docTitle={opt(p,'docTitle')} label={opt(p,'label')}/>:null,
 'ui.markdown_export': (p,s) => s?<MarkdownExportWidget siteSlug={s} entityUid={str(p,'entityUid')} slug={str(p,'slug')} label={opt(p,'label')}/>:null,
 'ui.share_bar': (p,s) => s?<ShareBarWidget siteSlug={s} path={opt(p,'path')} title={opt(p,'title')} label={opt(p,'label')}/>:null,
 'ui.site_nav': (p,s) => s?<SiteNavWidget siteSlug={s} title={opt(p,'title')} orientation={opt(p,'orientation')}/>:null,
 'ui.reading_stats': (p,s) => s?<ReadingStatsWidget siteSlug={s} entityUid={opt(p,'entityUid')} slug={opt(p,'slug')} title={opt(p,'title')}/>:null,
 'ui.callout_box': p=><CalloutBoxWidget variant={str(p,'variant','info')} title={str(p,'title')} text={str(p,'text')} presentation={opt(p,'presentation')}/>,
};
export function renderCommunityWidget(node: CanvasNode, siteSlug?: string) {
 const render=COMMUNITY_WIDGET_RENDERERS[node.type]; return render ? render(node.resolvedProps??node.props??{},siteSlug) : null;
}

type WikiPage = { slug: string; title: string };
type WikiGroup = { slug: string; name: string; items: WikiPage[] };
export function ReactionBarWidget({ siteSlug, entityUid, docId, count = 0, type = 'like' }: { siteSlug?: string; entityUid?: string; docId?: string; count?: number; type?: string }) {
 const [legacyChange,setLegacyChange]=useState(0),[legacyActive,setLegacyActive]=useState(false),[reactionBusy,setReactionBusy]=useState(false),[bookmarked,setBookmarked]=useState(false),[bookmarkBusy,setBookmarkBusy]=useState(false),[notice,setNotice]=useState(''),[visitorJwt,setVisitorJwt]=useState<string|null>(()=>readVisitorJwt(siteSlug));
 useEffect(()=>{const refresh=()=>setVisitorJwt(readVisitorJwt(siteSlug));refresh();if(typeof window==='undefined')return;window.addEventListener(VISITOR_SESSION_CHANGED_EVENT,refresh);return()=>window.removeEventListener(VISITOR_SESSION_CHANGED_EVENT,refresh);},[siteSlug]);
 useEffect(()=>{if(!visitorJwt||!siteSlug||!entityUid||!docId)return;const controller=new AbortController();cmsBookmarks.list(siteSlug,visitorJwt,controller.signal).then(result=>!controller.signal.aborted&&setBookmarked(result.items.some(item=>item.entityUid===entityUid&&item.documentId===docId))).catch(error=>{if(!controller.signal.aborted)setNotice(error instanceof Error?error.message:'Favoris indisponibles.');});return()=>controller.abort();},[visitorJwt,siteSlug,entityUid,docId]);
 const toggleBookmark=async()=>{if(!visitorJwt||!siteSlug||!entityUid||!docId)return;setBookmarkBusy(true);try{if(bookmarked)await cmsBookmarks.remove(siteSlug,visitorJwt,entityUid,docId);else await cmsBookmarks.save(siteSlug,visitorJwt,{entityUid,documentId:docId,title:docId});setBookmarked(!bookmarked);}catch(error){setNotice(error instanceof Error?error.message:'Impossible de mettre à jour le favori.');}finally{setBookmarkBusy(false);}};
 const react=async()=>{if(!siteSlug||!entityUid||!docId)return;const next=!legacyActive,delta=next?1:-1;setReactionBusy(true);setNotice('');try{const result=await cmsCommunity.reactDocument(siteSlug,entityUid,docId,type,delta),total=result.reactions?.[type];setLegacyActive(next);if(typeof total==='number')setLegacyChange(total-count);else setLegacyChange(value=>Math.max(-count,value+delta));}catch(error){setNotice(error instanceof Error?error.message:'Réaction indisponible.');}finally{setReactionBusy(false);}};
 if(type==='like'&&siteSlug&&entityUid&&docId)return <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6}}><SocialLikeControl siteSlug={siteSlug} entityUid={entityUid} documentId={docId} initialCount={count}/>{visitorJwt?<StudioBtn disabled={bookmarkBusy} accessibilityState={{selected:bookmarked,busy:bookmarkBusy}} onPress={()=>void toggleBookmark()}><ThemedText>{bookmarked?'✓ Enregistré':'🔖 Sauvegarder'}</ThemedText></StudioBtn>:null}{notice?<ThemedText accessibilityRole="alert">{notice}</ThemedText>:null}</View>;
 const likes=Math.max(0,count+legacyChange),liked=legacyActive;
 return <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:6}}><StudioBtn disabled={reactionBusy} accessibilityLabel={`${type} (${likes})`} accessibilityState={{selected:liked,busy:reactionBusy}} onPress={()=>void react()}><ThemedText>{reactionBusy?'Mise à jour…':`${liked?'✓ ':''}${type} (${likes})`}</ThemedText></StudioBtn>{notice?<ThemedText accessibilityRole="alert">{notice}</ThemedText>:null}</View>;
}
export function WikiTocWidget({ siteSlug }: { siteSlug: string }) {
 const [groups,setGroups]=useState<WikiGroup[]>([]);
 useEffect(()=>{let active=true;cmsCommunity.wikiToc(siteSlug).then(data=>active&&setGroups(data.sections??[])).catch(()=>setGroups([]));return()=>{active=false;};},[siteSlug]);
 return <View style={{gap:10}}>{groups.map(group=><View key={group.slug} style={{gap:6}}><ThemedText type="smallBold">{group.name}</ThemedText>{group.items.map(page=><Link key={page.slug} href={`/s/${siteSlug}/wiki/${page.slug}` as never} style={{paddingVertical:6}}><ThemedText>{page.title}</ThemedText></Link>)}</View>)}</View>;
}
