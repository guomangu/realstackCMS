import { Link } from 'expo-router';
import { Image, Pressable, View, type TextStyle } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from '@/cms/studio/studio-btn';
import type { CanvasNode } from '../types-canvas';
import { ReactionBarWidget, WikiTocWidget } from './community-widgets';
import { FormEmbedWidget } from '@/cms/studio/forms/form-embed-widget';
import { CommentThreadWidget } from './comment-thread-widget';
import { WikiHistoryWidget } from './wiki-history-widget';
import { NotificationFeedWidget } from './notification-feed-widget';
import { ThemeModeSwitcher } from './theme-mode-switcher';
import { AuthorProfileWidget } from './author-profile-widget';
import { WikiBacklinksWidget } from './wiki-backlinks-widget';
import { useInterpolatedText } from './site-vars-context';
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
type Row = Record<string, unknown>;
export function withMediaPreset(url: string, preset: unknown): string {
  if (typeof preset !== 'string' || !preset) return url;
  const hashAt = url.indexOf('#'), hash = hashAt < 0 ? '' : url.slice(hashAt), base = hashAt < 0 ? url : url.slice(0, hashAt);
  return `${base}${base.includes('?') ? '&' : '?'}preset=${encodeURIComponent(preset)}${hash}`;
}
export function resolvePublicHref(siteSlug: string | undefined, raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  if (raw.startsWith('http')) return raw;
  return siteSlug && raw ? `/s/${siteSlug}${raw.startsWith('/') ? raw : `/${raw}`}` : raw;
}
function read(props: Record<string, unknown>, key: string, data: Row[]): unknown {
  const v = props[key]; if (!v || typeof v !== 'object') return v;
  const b = v as { source?: string; type?: string; value?: unknown; path?: string; field?: string };
  const src = b.source ?? b.type; if (src === 'static' || src === 'fixed') return b.value;
  const path = (b.path ?? b.field ?? '').replace(/^(loop_item\.|fields\.)/, '');
  return path ? path.split('.').reduce<unknown>((a, k) => (a as Row | undefined)?.[k], data[0]) : data[0] ?? b.value;
}
export function renderCanvasWidget({ node, data, siteSlug }: { node: CanvasNode; data: Row[]; siteSlug?: string }) {
  const props = node.resolvedProps ?? node.props ?? {};
  const title = read(props, 'title', data) ?? data[0]?.title ?? data[0]?.name ?? node.type;
  if (node.type === 'ui.form_embed' && siteSlug) return <View style={{ gap: 8 }}>{read(props, 'title', data) ? <ThemedText type="subtitle">{String(read(props, 'title', data))}</ThemedText> : null}<FormEmbedWidget siteSlug={siteSlug} formUid={String(read(props, 'formUid', data) ?? '')} /></View>;
  if (node.type === 'ui.forms_directory' && siteSlug) return <FormsDirectoryWidget siteSlug={siteSlug} limit={Number(read(props, 'limit', data)) || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.contributors_grid' && siteSlug) return <ContributorsGridWidget siteSlug={siteSlug} limit={Number(read(props, 'limit', data)) || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.tag_cloud' && siteSlug) return <TagCloudWidget siteSlug={siteSlug} limit={Number(read(props, 'limit', data)) || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.doc_neighbors' && siteSlug) return <DocNeighborsWidget siteSlug={siteSlug} entityUid={String(read(props, 'entityUid', data) ?? '')} slug={String(read(props, 'slug', data) ?? '')} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.activity_feed' && siteSlug) return <ActivityFeedWidget siteSlug={siteSlug} limit={Number(read(props, 'limit', data)) || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.breadcrumbs_bar' && siteSlug) return <BreadcrumbsWidget siteSlug={siteSlug} path={String(read(props, 'path', data) ?? '') || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.bookmark_button' && siteSlug) return <BookmarkButtonWidget siteSlug={siteSlug} entityUid={String(read(props, 'entityUid', data) ?? '')} docId={String(read(props, 'docId', data) ?? '')} slug={String(read(props, 'slug', data) ?? '') || undefined} docTitle={String(read(props, 'docTitle', data) ?? '') || undefined} label={String(read(props, 'label', data) ?? '') || undefined} />;
  if (node.type === 'ui.markdown_export' && siteSlug) return <MarkdownExportWidget siteSlug={siteSlug} entityUid={String(read(props, 'entityUid', data) ?? '')} slug={String(read(props, 'slug', data) ?? '')} label={String(read(props, 'label', data) ?? '') || undefined} />;
  if (node.type === 'ui.share_bar' && siteSlug) return <ShareBarWidget siteSlug={siteSlug} path={String(read(props, 'path', data) ?? '') || undefined} title={String(read(props, 'title', data) ?? '') || undefined} label={String(read(props, 'label', data) ?? '') || undefined} />;
  if (node.type === 'ui.site_nav' && siteSlug) return <SiteNavWidget siteSlug={siteSlug} title={String(read(props, 'title', data) ?? '') || undefined} orientation={String(read(props, 'orientation', data) ?? '') || undefined} />;
  if (node.type === 'ui.reading_stats' && siteSlug) return <ReadingStatsWidget siteSlug={siteSlug} entityUid={String(read(props, 'entityUid', data) ?? '') || undefined} slug={String(read(props, 'slug', data) ?? '') || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.callout_box') return <CalloutBoxWidget variant={String(read(props, 'variant', data) ?? 'info')} title={String(read(props, 'title', data) ?? '')} text={String(read(props, 'text', data) ?? '')} />;
  if (node.type === 'ui.reaction_bar') return <ReactionBarWidget siteSlug={siteSlug} entityUid={String(read(props, 'entityUid', data) ?? data[0]?.entityUid ?? '')} docId={String(read(props, 'docId', data) ?? data[0]?.id ?? '')} count={Number(read(props, 'count', data) ?? read(props, 'likes', data) ?? data[0]?.likes ?? data[0]?.reactionCount ?? 0)} type={String(read(props, 'reactionType', data) ?? 'like')} />;
  if (node.type === 'ui.comment_list' && siteSlug) return <CommentThreadWidget siteSlug={siteSlug} entityUid={String(read(props, 'entityUid', data) ?? '') || undefined} postSlug={String(read(props, 'postSlug', data) ?? '') || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.wiki_history' && siteSlug) return <WikiHistoryWidget siteSlug={siteSlug} slug={String(read(props, 'slug', data) ?? '')} entityUid={String(read(props, 'entityUid', data) ?? '') || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.notification_bell' && siteSlug) return <NotificationFeedWidget siteSlug={siteSlug} handle={String(read(props, 'handle', data) ?? '') || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.author_profile' && siteSlug) return <AuthorProfileWidget siteSlug={siteSlug} handle={String(read(props, 'handle', data) ?? '')} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.wiki_toc' && siteSlug) return <WikiTocWidget siteSlug={siteSlug} />;
  if (node.type === 'ui.wiki_backlinks' && siteSlug) return <WikiBacklinksWidget siteSlug={siteSlug} slug={String(read(props, 'slug', data) ?? '')} entityUid={String(read(props, 'entityUid', data) ?? '') || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.community_stats' && siteSlug) return <CommunityStatsWidget siteSlug={siteSlug} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.trending_feed' && siteSlug) return <TrendingFeedWidget siteSlug={siteSlug} entityUid={String(read(props, 'entityUid', data) ?? '') || undefined} limit={Number(read(props, 'limit', data) ?? 0) || undefined} title={String(read(props, 'title', data) ?? '') || undefined} />;
  if (node.type === 'ui.theme_switcher') return <ThemeModeSwitcher title={String(read(props, 'title', data) ?? 'Apparence')} />;
  if (['ContentCard', 'ui.content_card'].includes(node.type)) return <CanvasCardWidget node={node} data={data} siteSlug={siteSlug} />;
  if (['HeadingText', 'ui.heading_text'].includes(node.type)) return <InterpolatedText type="subtitle" value={title} />;
  if (['CtaButton', 'ui.cta_button'].includes(node.type)) {
    return <InterpolatedCta label={read(props, 'label', data) ?? title} target={read(props, 'href', data)} siteSlug={siteSlug} />;
  }
  if (['RichText', 'ui.rich_text'].includes(node.type)) return <InterpolatedText value={read(props, 'text', data) ?? read(props, 'content', data) ?? ''} />;
  if (['MediaBanner', 'ui.media_banner'].includes(node.type)) { const rawImage = read(props, 'image', data), preset = read(props, 'mediaPreset', data), image = typeof rawImage === 'string' ? withMediaPreset(rawImage, preset) : rawImage, alt = String(read(props, 'alt', data) ?? title); return <View style={{ minHeight: 120, justifyContent: 'center', padding: 16, backgroundColor: String(read(props, 'color', data) ?? '#eaeaef') }}>{typeof image === 'string' && image ? <Image source={{ uri: image }} accessibilityLabel={alt} style={{ width: '100%', height: 140, borderRadius: 8 }} /> : null}<ThemedText>{alt}</ThemedText>{typeof image === 'string' && image ? <ThemedText>{image}</ThemedText> : null}</View>; }
  if (['BadgeChip', 'ui.badge_chip'].includes(node.type)) return <View style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#e9e8ff' }}><InterpolatedText value={read(props, 'label', data) ?? read(props, 'text', data) ?? title} /></View>;
  if (['HeroBanner', 'ui.hero_banner'].includes(node.type)) return <View style={{ padding: 20, backgroundColor: String(read(props, 'color', data) ?? '#302b63') }}><InterpolatedText type="title" style={{ color: 'white' }} value={title} /></View>;
  return null;
}

function InterpolatedText({ value, type, style }: { value: unknown; type?: 'title' | 'subtitle'; style?: TextStyle }) { return <ThemedText type={type} style={style}>{useInterpolatedText(value)}</ThemedText>; }
function InterpolatedCta({ label, target, siteSlug }: { label: unknown; target: unknown; siteSlug?: string }) {
 const text=useInterpolatedText(label),href=resolvePublicHref(siteSlug,useInterpolatedText(target)),button=<StudioBtn accessibilityRole="button"><ThemedText>{text}</ThemedText></StudioBtn>;
 return siteSlug&&href?<Link href={href as never} asChild><Pressable accessibilityRole="link" style={{minHeight:44,paddingHorizontal:16,borderRadius:4,borderWidth:1,justifyContent:'center',alignItems:'center',alignSelf:'flex-start',backgroundColor:'#eaeaef',borderColor:'#dcdce4'}}><ThemedText>{text}</ThemedText></Pressable></Link>:button;
}

export function CanvasCardWidget({ node, data, siteSlug }: { node: CanvasNode; data: Row[]; siteSlug?: string }) {
  const props = node.resolvedProps ?? node.props ?? {};
  const title = read(props, 'title', data) ?? data[0]?.title ?? data[0]?.name ?? node.type;
  const summary = read(props, 'summary', data), raw = read(props, 'href', data) ?? read(props, 'slug', data) ?? data[0]?.slug;
  const path = typeof raw === 'string' && !raw.startsWith('/') && !raw.startsWith('http') ? `/articles/${raw}` : raw;
  const href = resolvePublicHref(siteSlug, path);
  const rawImage = read(props, 'image', data) ?? data[0]?.image; const image = typeof rawImage === 'string' ? withMediaPreset(rawImage, read(props, 'mediaPreset', data)) : '';
  const content = <View style={{ padding: 12, borderWidth: 1, gap: 6 }}>{image ? <Image source={{ uri: image }} accessibilityLabel={String(read(props, 'alt', data) ?? title)} style={{ width: '100%', height: 140, borderRadius: 8 }} /> : null}<ThemedText type="smallBold">{String(title)}</ThemedText>{summary ? <ThemedText>{String(summary)}</ThemedText> : null}</View>;
  return siteSlug && href ? <Link href={href as never} asChild><Pressable accessibilityRole="link" style={{ alignSelf: 'stretch' }}>{content}</Pressable></Link> : content;
}
