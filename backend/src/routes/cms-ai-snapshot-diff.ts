import type { Hono } from 'hono'
import type { Authorizer } from '../cms/auth/authorizer.js'
import type { SnapshotServiceDeps } from '../cms/ai/snapshot-service.js'
import { exportBlueprint } from '../cms/ai/snapshot-service.js'
import { diffBlueprints } from '../cms/ai/blueprint-diff.js'
import type { Blueprint } from '../cms/ai/blueprint.schema.js'
import { snapshotNotFound } from '../cms/ai/snapshot-store.js'
export function registerSnapshotDiff(router:Hono,deps:SnapshotServiceDeps,auth:Authorizer){router.get('/api/v1/ai/snapshots/:snapshotId/diff',async c=>{await auth.authorize(c,'ai:read');const snapshot=await deps.snapshots.findById(c.req.param('snapshotId'));if(!snapshot)snapshotNotFound(c.req.param('snapshotId'));const previous=snapshot.payload.blueprint as Blueprint,current=await exportBlueprint(deps,snapshot.siteId,false);return c.json({snapshotId:snapshot.id,siteId:snapshot.siteId,createdAt:snapshot.createdAt,diff:diffBlueprints(previous,current)})})}
