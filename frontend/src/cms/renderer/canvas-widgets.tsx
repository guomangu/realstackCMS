import { SiteLink as Link } from '@/components/site-link';
import { Image, Pressable, View, type TextStyle } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { StudioBtn } from '@/cms/studio/studio-btn';
import type { CanvasNode } from '../types-canvas';
import { renderCommunityWidget } from './community-widgets';
import { useInterpolatedText } from './site-vars-context';
import { SocialLikeControl } from './social-like-control';
import { publicMediaUrl } from './public-media-url';
type Row = Record<string, unknown>;
export function withMediaPreset(url: string, preset: unknown): string { if (typeof preset !== 'string' || !preset) return url; const hashAt = url.indexOf('#'), hash = hashAt < 0 ? '' : url.slice(hashAt), base = hashAt < 0 ? url : url.slice(0, hashAt); return `${base}${base.includes('?') ? '&' : '?'}preset=${encodeURIComponent(preset)}${hash}`; }
function resolveCanvasMediaUrl(value: unknown): string {
  return publicMediaUrl(value) ?? (typeof value === 'string' ? value : '');
}
export function resolvePublicHref(siteSlug: string | undefined, raw: unknown): unknown { if (typeof raw !== 'string' || raw.startsWith('http')) return raw; return siteSlug && raw ? `/s/${siteSlug}${raw.startsWith('/') ? raw : `/${raw}`}` : raw; }
function read(props: Record<string, unknown>, key: string, data: Row[]): unknown { const v = props[key]; if (!v || typeof v !== 'object') return v; const b = v as { source?: string; type?: string; value?: unknown; path?: string; field?: string }; const src = b.source ?? b.type; if (src === 'static' || src === 'fixed') return b.value; const path = (b.path ?? b.field ?? '').replace(/^(loop_item\.|fields\.)/, ''); return path ? path.split('.').reduce<unknown>((a, k) => (a as Row | undefined)?.[k], data[0]) : data[0] ?? b.value; }
export function renderCanvasWidget({ node, data, siteSlug, suppressAutomaticPostLike = false }: { node: CanvasNode; data: Row[]; siteSlug?: string; suppressAutomaticPostLike?: boolean }) {
  const props = node.resolvedProps ?? node.props ?? {};
  const title = read(props, 'title', data) ?? data[0]?.title ?? data[0]?.name ?? node.type;
  const communityProps = Object.fromEntries(Object.keys(props).map(key => [key, read(props, key, data)]));
  if (node.type === 'ui.reaction_bar') Object.assign(communityProps, { entityUid: read(props, 'entityUid', data) ?? data[0]?.entityUid ?? '', docId: read(props, 'docId', data) ?? data[0]?.id ?? '', count: read(props, 'count', data) ?? read(props, 'likes', data) ?? data[0]?.likes ?? data[0]?.reactionCount ?? 0 });
  if (node.type === 'ui.comment_list') {
    const routeEntity = data[0]?.route_entity && typeof data[0].route_entity === 'object' ? data[0].route_entity as Row : undefined;
    Object.assign(communityProps, {
      targetEntityUid: read(props, 'targetEntityUid', data) ?? routeEntity?.entityUid ?? '',
      documentId: read(props, 'documentId', data) ?? routeEntity?.id ?? '',
    });
  }
  const community = renderCommunityWidget({ ...node, resolvedProps: communityProps }, siteSlug);
  if (community !== null) return community;
  if (['ContentCard', 'ui.content_card'].includes(node.type)) return <CanvasCardWidget node={node} data={data} siteSlug={siteSlug} suppressAutomaticPostLike={suppressAutomaticPostLike} />;
  if (['HeadingText', 'ui.heading_text'].includes(node.type)) return <InterpolatedText type="subtitle" value={read(props, 'text', data) ?? title} heading />;
  if (['CtaButton', 'ui.cta_button'].includes(node.type)) return <InterpolatedCta label={read(props, 'label', data) ?? title} target={read(props, 'href', data)} siteSlug={siteSlug} />;
  if (['RichText', 'ui.rich_text'].includes(node.type)) return <InterpolatedText value={read(props, 'text', data) ?? read(props, 'content', data) ?? ''} />;
  if (['MediaBanner', 'ui.media_banner'].includes(node.type)) {
    const rawImage = read(props, 'image', data);
    const preset = read(props, 'mediaPreset', data);
    const resolvedImage = resolveCanvasMediaUrl(rawImage);
    const image = resolvedImage ? withMediaPreset(resolvedImage, preset) : '';
    const alt = String(read(props, 'alt', data) ?? title);
    const social = props.presentation === 'social-post';
    return <View style={{ minHeight: 120, justifyContent: 'center', padding: 16,
      backgroundColor: String(read(props, 'color', data) ?? '#eaeaef') }}>
      {image ? <Image source={{ uri: image }} resizeMode="cover" accessibilityLabel={alt}
        style={social ? { width: '100%', aspectRatio: 1 } : { width: '100%', height: 140, borderRadius: 8 }} /> : null}
      {!social || !image ? <ThemedText>{alt}</ThemedText> : null}
    </View>;
  }
  if (['BadgeChip', 'ui.badge_chip'].includes(node.type)) return <View style={{ alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: '#e9e8ff' }}><InterpolatedText value={read(props, 'label', data) ?? read(props, 'text', data) ?? title} /></View>;
  if (['HeroBanner', 'ui.hero_banner'].includes(node.type)) return <View style={{ padding: 20, backgroundColor: String(read(props, 'color', data) ?? '#302b63') }}><InterpolatedText type="title" style={{ color: 'white' }} value={title} /></View>;
  return null;
}
function InterpolatedText({ value, type, style, heading = false }: { value: unknown; type?: 'title' | 'subtitle'; style?: TextStyle; heading?: boolean }) { return <ThemedText accessibilityRole={heading ? 'header' : undefined} type={type} style={style}>{useInterpolatedText(value)}</ThemedText>; }
function InterpolatedCta({ label, target, siteSlug }: { label: unknown; target: unknown; siteSlug?: string }) {
 const text=useInterpolatedText(label),href=resolvePublicHref(siteSlug,useInterpolatedText(target)),button=<StudioBtn accessibilityRole="button"><ThemedText>{text}</ThemedText></StudioBtn>;
 return siteSlug&&href?<Link href={href as never} asChild><Pressable accessibilityRole="link" style={{minHeight:44,paddingHorizontal:16,borderRadius:4,borderWidth:1,justifyContent:'center',alignItems:'center',alignSelf:'flex-start',backgroundColor:'#eaeaef',borderColor:'#dcdce4'}}><ThemedText>{text}</ThemedText></Pressable></Link>:button;
}
export function CanvasCardWidget({ node, data, siteSlug, suppressAutomaticPostLike = false }: { node: CanvasNode; data: Row[]; siteSlug?: string; suppressAutomaticPostLike?: boolean }) {
  const props = node.resolvedProps ?? node.props ?? {};
  const title = read(props, 'title', data) ?? data[0]?.title ?? data[0]?.name ?? node.type;
  const summary = read(props, 'summary', data), raw = read(props, 'href', data) ?? read(props, 'slug', data) ?? data[0]?.slug;
  const entityUid = String(read(props, 'entityUid', data) ?? data[0]?.entityUid ?? '');
  const documentId = String(read(props, 'documentId', data) ?? read(props, 'docId', data) ?? data[0]?.documentId ?? data[0]?.id ?? '');
  const likesValue = Number(read(props, 'likes', data) ?? data[0]?.likes ?? data[0]?.reactionCount ?? 0);
  const likes = Number.isFinite(likesValue) ? likesValue : 0;
  const path = typeof raw === 'string' && !raw.startsWith('/') && !raw.startsWith('http') ? `/articles/${raw}` : raw;
  const href = resolvePublicHref(siteSlug, path);
  const rawImage = read(props, 'image', data) ?? data[0]?.image;
  const resolvedImage = resolveCanvasMediaUrl(rawImage);
  const image = resolvedImage
    ? withMediaPreset(resolvedImage, read(props, 'mediaPreset', data))
    : '';
  const social = props.presentation === 'social-post', author = String(read(props, 'author', data) ?? data[0]?.author ?? '').trim();
  const alt = String(read(props, 'alt', data) ?? data[0]?.imageAlt ?? title);
  const content = social ? <View style={{ padding: 14, gap: 12, borderWidth: 1, borderColor: '#e7e5e4', borderRadius: 16, backgroundColor: '#fff' }}>
    <ThemedText type="smallBold">{author ? `@${author}` : 'Publication'}</ThemedText>{image ? <Image source={{ uri: image }} resizeMode="cover" accessibilityLabel={alt} style={{ width: '100%', aspectRatio: 1, borderRadius: 12 }} /> : null}
    <ThemedText type="smallBold">{String(title)}</ThemedText>{summary ? <ThemedText>{String(summary)}</ThemedText> : null}
  </View> : <View style={{ padding: 12, borderWidth: 1, gap: 6 }}>{image ? <Image source={{ uri: image }} accessibilityLabel={alt} style={{ width: '100%', height: 140, borderRadius: 8 }} /> : null}<ThemedText type="smallBold">{String(title)}</ThemedText>{summary ? <ThemedText>{String(summary)}</ThemedText> : null}</View>;
  const card = siteSlug && href ? <Link href={href as never} asChild><Pressable accessibilityRole="link" style={{ alignSelf: 'stretch' }}>{content}</Pressable></Link> : content;
  const canLike = !suppressAutomaticPostLike && entityUid === 'post' && Boolean(siteSlug && documentId);
  return <View style={{ gap: 6 }}>{card}{canLike ? <SocialLikeControl siteSlug={siteSlug!} entityUid={entityUid} documentId={documentId} initialCount={likes} /> : null}</View>;
}
