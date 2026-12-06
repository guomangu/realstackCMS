import type { EntityTypeDef } from '../registry/registry.types.js'
import type { CanvasNode } from './canvas.types.js'
import { validateCanvasTree } from './canvas-validator.js'
export function generateCanvasTree(input: { prompt: string; entityUid?: string; entities?: EntityTypeDef[]; layout?: string }): CanvasNode[] {
 const title=input.prompt.trim().slice(0,160)||'Bienvenue', entity=input.entityUid?input.entities?.find(e=>e.uid===input.entityUid):undefined
 const tree:CanvasNode[]=[{type:'HeroBanner',props:{title}}]
 if(input.entityUid){const fields=entity?.fields.map(f=>f.name)??[], titleField=fields.includes('title')?'title':fields.includes('name')?'name':entity?.mainField??fields[0]??'title', summaryField=fields.includes('excerpt')?'excerpt':fields.includes('description')?'description':undefined
  const card:CanvasNode={type:'ContentCard',props:{title:{source:'loop_item',path:titleField},href:{source:'loop_item',path:'url'},...(summaryField?{summary:{source:'loop_item',path:summaryField}}:{})},slots:{actions:[{type:'ui.cta_button',props:{label:'Découvrir',href:{source:'loop_item',path:'url'}}}]}}
  const query:CanvasNode={type:'VisualQueryList',props:{entityUid:input.entityUid,limit:6},slots:{itemTemplate:[card]}}
  const container:CanvasNode={type:input.layout==='grid'?'Grid':'HorizontalCarousel',props:input.layout==='grid'?{columns:3,gap:16}:{columns:3,gap:16},slots:{items:[query]}}
  tree.push(container)
 }
 const errors=validateCanvasTree(tree);if(errors.length)throw new Error(`Generated Canvas tree invalid: ${errors.join('; ')}`)
 return tree
}
