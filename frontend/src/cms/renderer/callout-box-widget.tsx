import { View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export const CALLOUT_VARIANTS = {
 info: { badge: 'Info', background: '#eff6ff', border: '#3b82f6' },
 tip: { badge: 'Conseil', background: '#f0fdf4', border: '#22c55e' },
 warning: { badge: 'Attention', background: '#fffbeb', border: '#f59e0b' },
 success: { badge: 'Succès', background: '#ecfdf5', border: '#10b981' },
} as const;
type Variant = keyof typeof CALLOUT_VARIANTS;
export function CalloutBoxWidget({ variant = 'info', title, text, presentation }: { variant?: string; title?: string; text?: string; presentation?: string }) {
 if (presentation === 'social-post') return <View style={{padding:14,backgroundColor:'#fff',gap:6}}>{title?<ThemedText type="smallBold">{title}</ThemedText>:null}{text?<ThemedText>{text}</ThemedText>:null}</View>;
 const style=CALLOUT_VARIANTS[variant as Variant]??CALLOUT_VARIANTS.info;
 return <View testID="callout-box-widget" style={{gap:6,padding:12,borderLeftWidth:4,borderRadius:8,borderColor:style.border,backgroundColor:style.background}}><ThemedText type="smallBold">{style.badge}</ThemedText>{title?<ThemedText type="subtitle">{title}</ThemedText>:null}{text?<ThemedText>{text}</ThemedText>:null}</View>;
}
