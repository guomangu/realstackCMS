import type { PropsWithChildren } from 'react';
import Head from 'expo-router/head';
import { Platform, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { styles } from './login-styles';

export function AuthScreen({ title, children }: PropsWithChildren<{ title: string }>) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.container, {
        paddingTop: Platform.OS === 'web' ? 88 : insets.top + Spacing.three,
        paddingBottom: insets.bottom + BottomTabInset + Spacing.four,
      }]}>
      <View role={'main' as never} style={styles.inner}>
        <Head><title>{title} — RealStackCMS</title><meta name="robots" content="noindex, nofollow" /></Head>
        <ThemedText accessibilityRole="header" aria-level={1} type="subtitle" style={styles.heading}>{title}</ThemedText>
        {children}
      </View>
    </ScrollView>
  );
}
