import { View } from 'react-native';
import type { CmsField } from '../types';
import { ChoiceRow } from './choice-row';
import { FormField } from './form-field';
export function ContentFilterBar({ query, status, locale, locales, fields, filterField, operator, filterValue, onQuery, onStatus, onLocale, onField, onOperator, onValue }: {
  query: string; status: string; locale: string; locales: string[]; fields: CmsField[]; filterField: string; operator: string; filterValue: string;
  onQuery: (value: string) => void; onStatus: (value: string) => void; onLocale: (value: string) => void; onField: (value: string) => void; onOperator: (value: string) => void; onValue: (value: string) => void;
}) {
  return <View style={{ gap: 8 }}><FormField label="Rechercher des fiches" value={query} onChangeText={onQuery} placeholder="Rechercher…" />
    <ChoiceRow options={['Tous', 'Brouillon', 'Publié', 'Modifié']} selected={status} onSelect={onStatus} />
    {locales.length ? <ChoiceRow options={['Toutes les langues', ...locales]} selected={locale} onSelect={onLocale} /> : null}
    <ChoiceRow options={['Aucun filtre', ...fields.map((field) => field.name)]} selected={filterField || 'Aucun filtre'} onSelect={(value) => onField(value === 'Aucun filtre' ? '' : value)} />
    {filterField ? <><ChoiceRow options={['$eq', '$containsi', '$gt', '$lt']} selected={operator} onSelect={onOperator} /><FormField label="Valeur du filtre" value={filterValue} onChangeText={onValue} /></> : null}
  </View>;
}
