import { useMemo, useState } from 'react';
import { StudioBtn, studioButtonStyles } from '@/cms/studio/studio-btn';
import { Pressable, ScrollView, View } from 'react-native';
import { cmsContent } from '../api/cms-content-client';
import { cmsAdmin } from '../api/cms-admin-client';
import type { CmsDocument, CmsField, CmsSite } from '../types';
import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { ContentFilterBar } from './content-filter-bar';
import { ListConfigModal } from './list-config-modal';
import { ContextualFlowButtons } from './contextual-flow-buttons';
import { CraftStatusPill } from './craft-status-pill';
import { ElementCardGrid } from './element-card-grid';
import { FooterActionBar } from './footer-action-bar';
import { ConditionBuilder } from './condition-builder';
import { cmsCraft } from '../api/cms-craft-client';
import { IndexInlineRow } from './index-inline-row';
import { cmsCraftProOps } from '../api/cms-craft-pro-ops-client';
export function ContentTableView({ siteSlug, entityUid, documents, fields, site, listConfig, onOpen, onReload }: { siteSlug: string; entityUid: string; documents: CmsDocument[]; fields: CmsField[]; site: CmsSite | null; listConfig?: Record<string, unknown>; onOpen: (doc: CmsDocument) => void; onReload: () => void }) {
  const [query, setQuery] = useState(''); const [status, setStatus] = useState('Tous'); const [locale, setLocale] = useState('Toutes les langues');
  const [filterField, setFilterField] = useState(''); const [operator, setOperator] = useState('$eq'); const [filterValue, setFilterValue] = useState('');
  const [selected, setSelected] = useState<string[]>([]); const [page, setPage] = useState(0); const [size, setSize] = useState(10); const [sort, setSort] = useState<string | null>(null); const [config, setConfig] = useState(false); const [columns, setColumns] = useState<string[] | null>(null);
  const [conditions, setConditions] = useState<{match:'all'|'any';rules:{field:string;operator:string;value:string}[]}>({match:'all',rules:[]});
  const configuredColumns = useMemo(() => Array.isArray(listConfig?.columns) ? listConfig.columns.filter((value): value is string => typeof value === 'string') : null, [listConfig]);
  const defaultColumns = useMemo(() => fields.map((field) => field.name), [fields]);
  const activeColumns = columns ?? configuredColumns ?? defaultColumns;
  const activeSort = sort ?? (typeof listConfig?.defaultSort === 'string' ? listConfig.defaultSort : 'updatedAt');
  const [error, setError] = useState(''); const [view,setView]=useState<'table'|'cards'|'structure'>('table'); const [inline,setInline]=useState(false);const [order,setOrder]=useState<string[]>([]);
  const locales = site?.locales ?? [];
  const rows = useMemo(() => documents.filter((doc) => (!query || `${doc.slug ?? ''} ${JSON.stringify(doc.data)}`.toLowerCase().includes(query.toLowerCase())) && (status === 'Tous' || doc.status === ({ Brouillon: 'draft', Publié: 'published', Modifié: 'modified' } as Record<string, string>)[status]) && (locale === 'Toutes les langues' || doc.locale === locale) && (!filterField || compare(doc.data[filterField], operator, filterValue)) && matchesConditions(doc, conditions)).sort((a, b) => String(b[activeSort as keyof CmsDocument] ?? '').localeCompare(String(a[activeSort as keyof CmsDocument] ?? ''))), [documents, query, status, locale, activeSort, filterField, operator, filterValue, conditions]);
  const bulk = async (action: 'publish' | 'unpublish' | 'delete') => { try { const ids = selected; if (action === 'publish') await cmsContent.bulkPublish(siteSlug, entityUid, ids); if (action === 'unpublish') await cmsContent.bulkUnpublish(siteSlug, entityUid, ids); if (action === 'delete') await cmsContent.bulkDelete(siteSlug, entityUid, ids); setSelected([]); setError(''); onReload(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Action groupée impossible.'); } };
  const saveLayout = async (next: string[], nextSort: string) => { try { await cmsAdmin.saveEntityLayout(siteSlug, entityUid, { listConfig: { ...(listConfig ?? {}), columns: next, defaultSort: nextSort } }); setColumns(next); setSort(nextSort); setError(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Configuration impossible à enregistrer.'); } };
  const exportRows=(format:'csv'|'json')=>{const selectedRows=documents.filter(doc=>selected.includes(doc.id));const body=format==='json'?JSON.stringify(selectedRows,null,2):['id,slug,status',...selectedRows.map(d=>`${d.id},${d.slug??''},${d.status}`)].join('\n');if(typeof window!=='undefined'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:format==='json'?'application/json':'text/csv'}));a.download=`entries.${format}`;a.click();URL.revokeObjectURL(a.href)}};
  const toggle = (id: string) => setSelected((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  return <View style={{ gap: 10 }}>
    <ContentFilterBar query={query} status={status} locale={locale} locales={locales} fields={fields} filterField={filterField} operator={operator} filterValue={filterValue} onQuery={(value) => { setQuery(value); setPage(0); }} onStatus={setStatus} onLocale={setLocale} onField={setFilterField} onOperator={setOperator} onValue={setFilterValue} />
    <View testID="condition-builder"><ThemedText>Créer une condition</ThemedText><ConditionBuilder onChange={setConditions}/></View>
    <View style={{flexDirection:'row',gap:8}}><StudioBtn onPress={()=>setView('table')}><ThemedText>Tableau</ThemedText></StudioBtn><StudioBtn onPress={()=>setView('cards')}><ThemedText>Cartes</ThemedText></StudioBtn><StudioBtn onPress={()=>setView('structure')}><ThemedText>Structure</ThemedText></StudioBtn><StudioBtn onPress={()=>setInline(v=>!v)}><ThemedText>{inline?'Fermer':'Bulk Inline Editing'}</ThemedText></StudioBtn><StudioBtn onPress={() => setConfig(true)}><ThemedText>⚙ Colonnes</ThemedText></StudioBtn><StudioBtn onPress={()=>void cmsCraft.saveView(siteSlug,{entityUid,query,status,locale,filterField,operator,filterValue,columns:activeColumns}).catch(()=>setError('Vue impossible à enregistrer.'))}><ThemedText>Enregistrer cette vue</ThemedText></StudioBtn></View>
    <ListConfigModal key={JSON.stringify([activeColumns, activeSort])} visible={config} fields={fields} initial={activeColumns} initialSort={activeSort} onClose={() => setConfig(false)} onSave={(next, defaultSort) => void saveLayout(next, defaultSort)} />
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
    {selected.length ? <><FooterActionBar count={selected.length} onAction={action=>action==='csv'||action==='json'?exportRows(action):void bulk(action)}/><View style={studioButtonStyles.rowWrap}>{[['Publier', 'publish'], ['Dépublier', 'unpublish'], ['Supprimer', 'delete']].map(([label, action]) => <StudioBtn key={action} variant={action === 'delete' ? 'danger' : 'secondary'} onPress={() => void bulk(action as 'publish' | 'unpublish' | 'delete')}><ThemedText>{label} ({selected.length})</ThemedText></StudioBtn>)}</View></> : null}
    {view==='cards'?<ElementCardGrid documents={rows} onOpen={onOpen}/>:view==='structure'?<View>{[...rows].sort((a,b)=>(order.indexOf(a.id)<0?rows.indexOf(a):order.indexOf(a.id))-(order.indexOf(b.id)<0?rows.indexOf(b):order.indexOf(b.id))).map((doc,index)=><View key={doc.id} style={{padding:8,marginLeft:treeDepth(doc,rows)*20,borderBottomWidth:1,borderColor:'#ddd'}}><ThemedText>{doc.slug??doc.id}</ThemedText><StudioBtn onPress={()=>{const next=[...rows.map(r=>r.id).sort((a,b)=>(order.indexOf(a)<0?rows.findIndex(r=>r.id===a):order.indexOf(a))-(order.indexOf(b)<0?rows.findIndex(r=>r.id===b):order.indexOf(b)))];if(index>0){[next[index-1],next[index]]=[next[index],next[index-1]];setOrder(next);void cmsCraftProOps.moveEntry(siteSlug,doc.id,index-1).catch(()=>setError('Réorganisation impossible.'))}}}><ThemedText>↑</ThemedText></StudioBtn><StudioBtn accessibilityLabel="Descendre" onPress={()=>{const next=[...rows.map(r=>r.id)];if(index<next.length-1){[next[index+1],next[index]]=[next[index],next[index+1]];setOrder(next);void cmsCraftProOps.moveEntry(siteSlug,doc.id,index+1).catch(()=>setError('Réorganisation impossible.'))}}}><ThemedText>↓</ThemedText></StudioBtn><StudioBtn onPress={()=>onOpen(doc)}><ThemedText>Ouvrir</ThemedText></StudioBtn></View>)}</View>:<ScrollView horizontal><View style={{ minWidth: '100%' }}><View style={{ flexDirection: 'row', gap: 10 }}>{['slug', ...fields.map((field) => field.name), 'status'].map((key) => <StudioBtn key={key} onPress={() => setSort(key)}><ThemedText>{key} {activeSort === key ? '↓' : ''}</ThemedText></StudioBtn>)}</View>
      {rows.slice(page * size, (page + 1) * size).map((doc) => <GlassSurface key={doc.id}><Pressable testID="entry-row" accessibilityLabel={`Sélectionner la ligne ${doc.slug ?? doc.id}`} accessibilityState={{selected:selected.includes(doc.id)}} onPress={() => {if(!inline)toggle(doc.id)}} style={{ flexDirection: 'row', gap: 8, alignItems:'center' }}><StudioBtn accessibilityLabel={`Sélectionner ${doc.slug ?? doc.id}`} accessibilityRole="checkbox" accessibilityState={{ checked: selected.includes(doc.id) }} onPress={event => {event.stopPropagation();toggle(doc.id)}}><ThemedText>{selected.includes(doc.id) ? '☑' : '□'}</ThemedText></StudioBtn><StudioBtn accessibilityLabel={`Ouvrir ${doc.slug ?? doc.id}`} onPress={event => {event.stopPropagation();onOpen(doc)}}><ThemedText>{doc.slug ?? doc.id}</ThemedText></StudioBtn>{inline&&selected.includes(doc.id)?<IndexInlineRow id={doc.id} slug={doc.slug??doc.id} title={String(doc.data?.title??doc.slug??doc.id)} enabled={doc.status==='published'} onSave={(id,data)=>void cmsCraftProOps.saveInline(siteSlug,id,{title:data.title,slug:data.slug,status:data.enabled?'published':'draft'}).then(onReload).catch(()=>setError('Modification groupée impossible.'))}/>:<ContextualFlowButtons siteSlug={siteSlug} document={doc}/>}{fields.filter((field) => activeColumns.includes(field.name)).map((field) => <ThemedText key={field.name}>{String(doc.data?.[field.name] ?? (doc as unknown as Record<string, unknown>)[field.name] ?? '—')}</ThemedText>)}<CraftStatusPill status={doc.status==='published'?'Publié':doc.status==='scheduled'?'Programmé':doc.status==='expired'?'Expiré':doc.status==='disabled'?'Désactivé':'Brouillon'}/></Pressable></GlassSurface>)}</View></ScrollView>}
    <View style={{ flexDirection: 'row', gap: 12 }}><StudioBtn onPress={() => setPage(Math.max(0, page - 1))}><ThemedText>Précédent</ThemedText></StudioBtn><ThemedText>{page + 1} / {Math.max(1, Math.ceil(rows.length / size))}</ThemedText><StudioBtn onPress={() => setPage(Math.min(Math.ceil(rows.length / size) - 1, page + 1))}><ThemedText>Suivant</ThemedText></StudioBtn><StudioBtn onPress={() => { setSize(size === 10 ? 25 : 10); setPage(0); }}><ThemedText>{size} lignes</ThemedText></StudioBtn></View>
  </View>;
}
function compare(raw: unknown, operator: string, value: string) {
  if (operator === '$containsi') return String(raw ?? '').toLowerCase().includes(value.toLowerCase());
  const left = Number(raw); const right = Number(value);
  if (operator === '$gt') return left > right;
  if (operator === '$lt') return left < right;
  return String(raw ?? '') === value;
}
function matchesConditions(doc: CmsDocument, condition: {match:'all'|'any';rules:{field:string;operator:string;value:string}[]}) {
  const rules = condition.rules.filter((rule) => rule.field.trim() && rule.value.trim());
  if (!rules.length) return true;
  const results = rules.map((rule) => compare(doc.data?.[rule.field], rule.operator === 'equals' ? '$eq' : rule.operator === 'contains' ? '$containsi' : rule.operator, rule.value));
  return condition.match === 'all' ? results.every(Boolean) : results.some(Boolean);
}

function treeDepth(doc:CmsDocument,rows:CmsDocument[]){let depth=0,parent=(doc as unknown as {parentId?:string}).parentId,seen=new Set<string>();while(parent&&!seen.has(parent)){seen.add(parent);depth++;parent=(rows.find(row=>row.id===parent) as unknown as {parentId?:string}|undefined)?.parentId}return depth}
