import { createElement } from 'react';
import { Platform, Text, View, type ColorValue } from 'react-native';
const PATHS: Record<string, string> = {
  entities: 'M4 5h16M4 12h16M4 19h16', views: 'M3 5h18M3 12h12M3 19h8', cards: 'M4 4h7v7H4zM14 4h6v7h-6zM4 14h7v6H4zM14 14h6v6h-6z',
  pages: 'M6 3h9l4 4v14H6zM15 3v5h5M9 12h7M9 16h7', media: 'M4 5h16v14H4zM4 15l5-5 4 4 3-3 4 4', plus: 'M12 5v14M5 12h14',
};
const GLYPHS: Record<string, string> = { entities: '☷', views: '≡', cards: '▦', pages: '▤', media: '▧', plus: '+' };
export function StudioTabIcon({ name, color }: { name: string; color: ColorValue }) {
  return Platform.OS === 'web'
    ? createElement('svg' as never, { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, createElement('path' as never, { d: PATHS[name] ?? PATHS.plus }))
    : <View accessibilityElementsHidden><Text style={{ color, fontSize: 20 }}>{GLYPHS[name] ?? '+'}</Text></View>;
}
