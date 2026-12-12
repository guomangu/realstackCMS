import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { CmsField } from '../types';
import { ChoiceRow } from './choice-row';
import { FormField } from './form-field';
import { StudioBtn } from './studio-btn';
import { MediaPickerModal } from './media-picker-modal';
import { enumValuesOf } from './doc-create-helpers';

export function DocCreateFields({ siteSlug, fields, values, set }: { siteSlug: string; fields: CmsField[]; values: Record<string, string>; set: (name: string, value: string) => void }) {
  const theme = useTheme();
  return <>
    {fields.map((field) => {
      const label = (field.label || field.name) + (field.required ? ' *' : '');
      const options = enumValuesOf(field);
      const isChoice = field.fieldType === 'enum' || field.fieldType === 'boolean';
      return <View key={field.name}>
        {isChoice ? <ThemedText style={{ fontSize: 13, color: theme.textSecondary }}>{label}</ThemedText> : null}
        {field.fieldType === 'media' ? <MediaCreateField siteSlug={siteSlug} field={field} value={values[field.name] ?? ''} onSelect={(value) => set(field.name, value)} />
          : field.fieldType === 'enum' && options.length ? <ChoiceRow options={options} selected={values[field.name] ?? ''} onSelect={(value) => set(field.name, value)} />
          : field.fieldType === 'boolean' ? <View style={styles.row}>
            {['true', 'false'].map((option) => <Pressable key={option} accessibilityRole="button" onPress={() => set(field.name, option)} style={[styles.choice, { backgroundColor: (values[field.name] ?? 'false') === option ? theme.accent : theme.backgroundElement, borderColor: theme.glassBorder }]}>
              <ThemedText style={{ color: (values[field.name] ?? 'false') === option ? '#fff' : theme.text }}>{option === 'true' ? 'Oui' : 'Non'}</ThemedText>
            </Pressable>)}
          </View> : <FormField label={label} value={values[field.name] ?? ''} onChangeText={(value) => set(field.name, value)}
            placeholder={['number', 'integer'].includes(field.fieldType) ? '0' : field.fieldType === 'date' ? 'AAAA-MM-JJ' : field.label || field.name}
            keyboardType={['number', 'integer'].includes(field.fieldType) ? 'numeric' : field.fieldType === 'email' ? 'email-address' : field.fieldType === 'url' ? 'url' : 'default'} multiline={field.fieldType === 'text'} />}
      </View>;
    })}
  </>;
}

function MediaCreateField({ siteSlug, field, value, onSelect }: { siteSlug: string; field: CmsField; value: string; onSelect: (id: string) => void }) {
  const [visible, setVisible] = useState(false);
  const [filename, setFilename] = useState('');
  return <View style={{ gap: 6 }}>
    <ThemedText>{(field.label || field.name) + (field.required ? ' *' : '')}</ThemedText>
    <StudioBtn accessibilityLabel={value ? 'Changer le média' : 'Choisir un média'} onPress={() => setVisible(true)}><ThemedText>{value ? 'Changer le média' : 'Choisir un média'}</ThemedText></StudioBtn>
    {value ? <ThemedText accessibilityLabel={`Média sélectionné : ${filename || value}`}>{filename || `Média associé · ${value}`}</ThemedText> : null}
    <MediaPickerModal siteSlug={siteSlug} visible={visible} onClose={() => setVisible(false)} onSelect={(asset) => { onSelect(asset.id); setFilename(asset.filename); }} />
  </View>;
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: Spacing.two }, choice: { minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: 999, borderWidth: 1, justifyContent: 'center' } });
