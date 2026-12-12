import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { StudioBtn } from './studio-btn';
import { FormField } from './form-field';
import { ChoiceRow } from './choice-row';
import { MediaPickerModal } from './media-picker-modal';
import { RelationDocPicker } from './relation-doc-picker';
import { RichtextEditor } from './richtext-editor';
import { BlocksEditor } from './blocks-editor';
import type { CmsComponent, CmsField } from '../types';
import type { CmsMediaItem } from '../api/cms-media-client';
import type { Block } from './blocks-model';
import type { RichtextDoc } from '../types-richtext';
import { ThemedText } from '@/components/themed-text';
import { useCmsQuery } from '@/cms/hooks/use-cms-query';
import { cmsTaxonomies } from '@/cms/api/cms-taxonomies-client';
import { useStudioSiteSlug } from './use-studio-site-slug';
export function DocFieldInput({ siteSlug, field, value, components = [], onChange }: { siteSlug: string; field: CmsField; value: unknown; components?: CmsComponent[]; onChange: (value: unknown) => void }) {
  const [mediaOpen, setMediaOpen] = useState(false);
  const stringValue = typeof value === 'string' ? value : value == null ? '' : JSON.stringify(value);
  if (field.fieldType === 'boolean') return <ChoiceRow options={['true', 'false']} selected={String(value ?? false)} onSelect={(next) => onChange(next === 'true')} />;
  if (field.fieldType === 'enum') return <ChoiceRow options={(field.validationRules?.enumValues as string[] | undefined) ?? []} selected={stringValue} onSelect={onChange} />;
  if (field.fieldType === 'taxonomy') return <TaxonomyInput siteSlug={siteSlug} field={field} value={value} onChange={onChange} />;
  if (field.fieldType === 'media') return <><ThemedText type="smallBold">{field.label || field.name}{field.required ? ' *' : ''}</ThemedText><StudioBtn accessibilityLabel={`${stringValue ? 'Changer' : 'Choisir'} le média ${field.label || field.name}`} onPress={() => setMediaOpen(true)}><ThemedText>{stringValue ? 'Changer le média' : 'Choisir un média'}</ThemedText></StudioBtn>{stringValue ? <ThemedText accessibilityLabel={`Média associé à ${field.label || field.name}`}>Média associé</ThemedText> : null}<MediaPickerModal siteSlug={siteSlug} visible={mediaOpen} onClose={() => setMediaOpen(false)} onSelect={(asset: CmsMediaItem) => onChange(asset.id)} /></>;
  if (field.fieldType === 'relation') return <RelationDocPicker siteSlug={siteSlug} entityUid={field.relationConfig?.targetEntityUid ?? ''} value={value} onChange={onChange} />;
  if (field.fieldType === 'richtext') return <RichtextEditor value={value} onChange={(next: RichtextDoc) => onChange(next)} />;
  if (field.fieldType === 'blocks') return <BlocksEditor components={components} value={Array.isArray(value) ? value as Block[] : []} onChange={(next: Block[]) => onChange(next)} />;
  if (field.fieldType === 'component') return <ComponentInput field={field} value={value} components={components} onChange={onChange} />;
  return <FormField label={`${field.label || field.name}${field.required ? ' *' : ''}`} value={stringValue} onChangeText={(text) => onChange(['number', 'integer', 'decimal', 'biginteger'].includes(field.fieldType) ? Number(text) : text)} secureTextEntry={field.fieldType === 'password'} multiline={['text', 'json', 'geo_point'].includes(field.fieldType)} keyboardType={['number', 'integer', 'decimal', 'biginteger'].includes(field.fieldType) ? 'numeric' : field.fieldType === 'email' ? 'email-address' : field.fieldType === 'url' ? 'url' : 'default'} />;
}
function ComponentInput({ field, value, components, onChange }: { field: CmsField; value: unknown; components: CmsComponent[]; onChange: (value: unknown) => void }) {
  const [uid, setUid] = useState(field.componentUid ?? ''); const component = components.find((item) => item.uid === uid); const data = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return <View><ChoiceRow options={components.map((item) => item.uid)} selected={uid} onSelect={setUid} />{component?.fields.map((item) => <FormField key={item.name} label={item.label || item.name} value={String(data[item.name] ?? '')} onChangeText={(text) => onChange({ ...data, [item.name]: text })} />)}</View>;
}

function TaxonomyInput({ siteSlug, field, value, onChange }: { siteSlug: string; field: CmsField; value: unknown; onChange: (value: unknown) => void }) {
  const slug = useStudioSiteSlug();
  const query = useCmsQuery(useCallback((signal: AbortSignal) => cmsTaxonomies.vocabularies(siteSlug || slug, signal), [siteSlug, slug]), `taxonomy-input:${siteSlug}`);
  const vocab = query.data?.items.find((v) => v.uid === field.uiHints?.taxonomyUid) ?? query.data?.items[0]; const vocabularyId = vocab?.id;
  const terms = useCmsQuery(useCallback((signal: AbortSignal) => vocabularyId ? cmsTaxonomies.terms(siteSlug || slug, vocabularyId, signal) : Promise.resolve({ items: [] }), [siteSlug, slug, vocabularyId]), `taxonomy-terms:${vocab?.id}`);
  const selected = Array.isArray(value) ? value.map(String) : value ? [String(value)] : [];
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{(terms.data?.items ?? []).map((term) => <StudioBtn key={term.id} onPress={() => onChange(selected.includes(term.slug ?? term.id) ? selected.filter((id) => id !== (term.slug ?? term.id)) : [...selected, term.slug ?? term.id])}><ThemedText>{selected.includes(term.slug ?? term.id) ? '✓ ' : ''}{term.name}</ThemedText></StudioBtn>)}</View>;
}
