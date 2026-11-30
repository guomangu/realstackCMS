import { StyleSheet } from 'react-native';
import { Spacing, Radius } from '@/constants/theme';

export const styles = StyleSheet.create({
  panel: { padding: Spacing.three, gap: Spacing.two },
  card: { padding: Spacing.three, gap: Spacing.one },
  row: { flexDirection: 'row', gap: Spacing.three },
  input: { minHeight: 44, borderRadius: Radius.card, borderWidth: 1, paddingHorizontal: Spacing.three, fontSize: 15 },
  button: { minHeight: 44, paddingHorizontal: Spacing.three, borderRadius: Radius.pill, justifyContent: 'center', alignSelf: 'flex-start' },
  buttonText: { color: '#f3f9ff', fontWeight: '600' },
  link: { color: '#2f7fd0', fontWeight: '600' },
  danger: { color: '#d33', fontWeight: '600' },
  msg: { fontSize: 13 },
});
