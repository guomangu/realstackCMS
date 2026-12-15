import { SiteLink as Link } from '@/components/site-link';
import { Pressable, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
type Crumb = { label?: string; title?: string; name?: string; href?: string; path?: string };
export function PageBreadcrumbs({ breadcrumbs = [], siteSlug }: { breadcrumbs?: Crumb[]; siteSlug: string }) {
  if (!breadcrumbs.length) return null;
  return <View accessibilityRole={'navigation' as never} accessibilityLabel="Fil d’Ariane" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{breadcrumbs.map((crumb, index) => {
    const path = crumb.href ?? crumb.path ?? '/', label = crumb.label ?? crumb.title ?? crumb.name ?? path;
    const href = path.startsWith('/s/') || path.startsWith('http') ? path : `/s/${siteSlug}${path === '/' ? '' : path.startsWith('/') ? path : `/${path}`}`;
    return <Link key={`${href}-${index}`} href={href as never} asChild><Pressable accessibilityRole="link" style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 }}><ThemedText>{label}</ThemedText></Pressable></Link>;
  })}</View>;
}
