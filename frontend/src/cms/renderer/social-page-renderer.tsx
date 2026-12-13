import type { CanvasNode, RenderedPage } from '../types';
import { CanvasRenderer } from './canvas-renderer';
import { SocialSiteShell } from './social-site-shell';

export function SocialPageRenderer({ rendered }: { rendered: RenderedPage }) {
  const { site, page, entity, viewsData } = rendered;
  const nodes = rendered.resolvedTree ?? rendered.canvasTree ?? (page as { tree?: CanvasNode[] } | null)?.tree ?? [];
  const data = [...(entity ? [{ ...entity.data, id: entity.id, entityUid: entity.entityUid, route_entity: { ...entity, ...entity.data, id: entity.id, entityUid: entity.entityUid } }] : []), ...Object.values(viewsData).flatMap((view) => view.items.map((item) => item.data))];
  return <SocialSiteShell siteSlug={site.slug} siteName={site.name} detail={page?.pageKind === 'entity_detail'}>
    {nodes.length ? <CanvasRenderer nodes={nodes} siteSlug={site.slug} data={data}/> : null}
  </SocialSiteShell>;
}
