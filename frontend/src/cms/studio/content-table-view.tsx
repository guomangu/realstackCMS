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
export function ContentTableView({ siteSlug, entityUid, documents, fields, site, onOpen, onReload }: { siteSlug: string; entityUid: string; documents: CmsDocument[]; fields: CmsField[]; site: CmsSite | null; onOpen: (doc: CmsDocument) => void; onReload: () => void }) {
  const [query, setQuery] = useState(''); const [status, setStatus] = useState('Tous'); const [locale, setLocale] = useState('Toutes les langues');
  const [filterField, setFilterField] = useState(''); const [operator, setOperator] = useState('$eq'); const [filterValue, setFilterValue] = useState('');
  const [selected, setSelected] = useState<string[]>([]); const [page, setPage] = useState(0); const [size, setSize] = useState(10); const [sort, setSort] = useState('updatedAt'); const [config, setConfig] = useState(false); const [columns, setColumns] = useState<string[] | null>(null);
  const [conditions, setConditions] = useState<{match:'all'|'any';rules:{field:string;operator:string;value:string}[]}>({match:'all',rules:[]});
  const activeColumns = columns ?? fields.map((field) => field.name);
  const [error, setError] = useState(''); const [view,setView]=useState<'table'|'cards'>('table');
  const locales = site?.locales ?? [];
  const rows = useMemo(() => documents.filter((doc) => (!query || `${doc.slug ?? ''} ${JSON.stringify(doc.data)}`.toLowerCase().includes(query.toLowerCase())) && (status === 'Tous' || doc.status === ({ Brouillon: 'draft', Publié: 'published', Modifié: 'modified' } as Record<string, string>)[status]) && (locale === 'Toutes les langues' || doc.locale === locale) && (!filterField || compare(doc.data[filterField], operator, filterValue)) && matchesConditions(doc, conditions)).sort((a, b) => String(b[sort as keyof CmsDocument] ?? '').localeCompare(String(a[sort as keyof CmsDocument] ?? ''))), [documents, query, status, locale, sort, filterField, operator, filterValue, conditions]);
  const bulk = async (action: 'publish' | 'unpublish' | 'delete') => { try { const ids = selected; if (action === 'publish') await cmsContent.bulkPublish(siteSlug, entityUid, ids); if (action === 'unpublish') await cmsContent.bulkUnpublish(siteSlug, entityUid, ids); if (action === 'delete') await cmsContent.bulkDelete(siteSlug, entityUid, ids); setSelected([]); setError(''); onReload(); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Action groupée impossible.'); } };
  const saveLayout = async (next: string[], defaultSort: string) => { try { await cmsAdmin.saveEntityLayout(siteSlug, entityUid, { columns: next, defaultSort }); setColumns(next); setSort(defaultSort); setError(''); } catch (reason) { setError(reason instanceof Error ? reason.message : 'Configuration impossible à enregistrer.'); } };
  const exportRows=(format:'csv'|'json')=>{const selectedRows=documents.filter(doc=>selected.includes(doc.id));const body=format==='json'?JSON.stringify(selectedRows,null,2):['id,slug,status',...selectedRows.map(d=>`${d.id},${d.slug??''},${d.status}`)].join('\n');if(typeof window!=='undefined'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([body],{type:format==='json'?'application/json':'text/csv'}));a.download=`entries.${format}`;a.click();URL.revokeObjectURL(a.href)}};
  const toggle = (id: string) => setSelected((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  return <View style={{ gap: 10 }}>
    <ContentFilterBar query={query} status={status} locale={locale} locales={locales} fields={fields} filterField={filterField} operator={operator} filterValue={filterValue} onQuery={(value) => { setQuery(value); setPage(0); }} onStatus={setStatus} onLocale={setLocale} onField={setFilterField} onOperator={setOperator} onValue={setFilterValue} />
    <View testID="condition-builder"><ThemedText>Créer une condition</ThemedText><ConditionBuilder onChange={setConditions}/></View>
    <View style={{flexDirection:'row',gap:8}}><StudioBtn onPress={()=>setView('table')}><ThemedText>Tableau</ThemedText></StudioBtn><StudioBtn onPress={()=>setView('cards')}><ThemedText>Cartes</ThemedText></StudioBtn></View><StudioBtn onPress={() => setConfig(true)}><ThemedText>Configurer les colonnes</ThemedText></StudioBtn><StudioBtn onPress={()=>void cmsCraft.saveView(siteSlug,{entityUid,query,status,locale,filterField,operator,filterValue,columns:activeColumns}).catch(()=>setError('Vue impossible à enregistrer.'))}><ThemedText>Enregistrer cette vue</ThemedText></StudioBtn>
    <ListConfigModal visible={config} fields={fields} initial={activeColumns} onClose={() => setConfig(false)} onSave={(next, defaultSort) => void saveLayout(next, defaultSort)} />
    {error ? <ThemedText accessibilityRole="alert">{error}</ThemedText> : null}
    {selected.length ? <><FooterActionBar count={selected.length} onAction={action=>action==='csv'||action==='json'?exportRows(action):void bulk(action)}/><View style={studioButtonStyles.rowWrap}>{[['Publier', 'publish'], ['Dépublier', 'unpublish'], ['Supprimer', 'delete']].map(([label, action]) => <StudioBtn key={action} variant={action === 'delete' ? 'danger' : 'secondary'} onPress={() => void bulk(action as 'publish' | 'unpublish' | 'delete')}><ThemedText>{label} ({selected.length})</ThemedText></StudioBtn>)}</View></> : null}
    {view==='cards'?<ElementCardGrid documents={rows} onOpen={onOpen}/>:<ScrollView horizontal><View style={{ minWidth: '100%' }}><View style={{ flexDirection: 'row', gap: 10 }}>{['slug', ...fields.map((field) => field.name), 'status'].map((key) => <StudioBtn key={key} onPress={() => setSort(key)}><ThemedText>{key} {sort === key ? '↓' : ''}</ThemedText></StudioBtn>)}</View>
      {rows.slice(page * size, (page + 1) * size).map((doc) => <GlassSurface key={doc.id}><Pressable testID="entry-row" accessibilityLabel={`Sélectionner la ligne ${doc.slug ?? doc.id}`} accessibilityState={{selected:selected.includes(doc.id)}} onPress={() => toggle(doc.id)} style={{ flexDirection: 'row', gap: 8, alignItems:'center' }}><StudioBtn accessibilityLabel={`Sélectionner ${doc.slug ?? doc.id}`} accessibilityRole="checkbox" accessibilityState={{ checked: selected.includes(doc.id) }} onPress={event => {event.stopPropagation();toggle(doc.id)}}><ThemedText>{selected.includes(doc.id) ? '☑' : '□'}</ThemedText></StudioBtn><StudioBtn accessibilityLabel={`Ouvrir ${doc.slug ?? doc.id}`} onPress={event => {event.stopPropagation();onOpen(doc)}}><ThemedText>{doc.slug ?? doc.id}</ThemedText></StudioBtn><ContextualFlowButtons siteSlug={siteSlug} document={doc}/>{fields.filter((field) => activeColumns.includes(field.name)).map((field) => <ThemedText key={field.name}>{String(doc.data?.[field.name] ?? (doc as unknown as Record<string, unknown>)[field.name] ?? '—')}</ThemedText>)}<CraftStatusPill status={doc.status==='published'?'Publié':doc.status==='scheduled'?'Programmé':doc.status==='expired'?'Expiré':doc.status==='disabled'?'Désactivé':'Brouillon'}/></Pressable></GlassSurface>)}</View></ScrollView>}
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
