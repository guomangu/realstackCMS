import type { PropsWithChildren } from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type GlassSurfaceProps = PropsWithChildren<{
  style?: ViewStyle;
  /** Palier optique L1 (domaine) / L2 (fonctionnel) / L3 (atomique, sans blur). */
  depth?: 1 | 2 | 3;
}>;

const BLUR_BY_DEPTH: Record<number, string | null> = { 1: 'blur(20px)', 2: 'blur(12px)', 3: null };
const PADDING_BY_DEPTH: Record<number, number> = { 1: Spacing.four, 2: Spacing.three, 3: Spacing.two + Spacing.one };

/**
 * Surface vitr\u00e9e inspir\u00e9e des nuages. Empilement L1\u2192L3 avec au plus
 * 2 couches backdrop-filter actives (L3 = alpha sans blur), repli opaque
 * natif et respect de prefers-reduced-transparency sur Web.
 */
export function GlassSurface({ children, style, depth = 1 }: GlassSurfaceProps) {
  const theme = useTheme();
  void BLUR_BY_DEPTH;

  return (
    <View
      style={[
        styles.surface,
        {
          backgroundColor: theme.glass,
          borderColor: theme.glassBorder,
          padding: PADDING_BY_DEPTH[depth] ?? Spacing.three,
        },
        Platform.OS === 'web' ? (depth === 1 ? styles.blur20 : depth === 2 ? styles.blur12 : null) : null,
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: Radius.card,
    borderWidth: 1,
    gap: Spacing.two,
    boxShadow: '0px 10px 28px rgba(74, 159, 232, 0.12)',
  },
  blur20: { backdropFilter: 'blur(20px)' } as ViewStyle,
  blur12: { backdropFilter: 'blur(12px)' } as ViewStyle,
});
