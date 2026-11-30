import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassSurface } from '@/components/glass-surface';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { styles } from './login-styles';
import { useTheme } from '@/hooks/use-theme';
import { cmsAuth } from '@/cms/api/cms-auth-client';
import { ClientApiError } from '@/lib/api';

/** Connexion Studio : email/mot de passe (sessions cookies HttpOnly) + bouton OIDC dynamique. */
export default function LoginScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    setError(null);
    try {
      await cmsAuth.login(email.trim(), password);
      router.replace('/studio');
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : 'Erreur de connexion.');
    } finally {
      setLoading(false);
    }
  };

  const oidc = async () => {
    setError(null);
    try {
      const { authorizationUrl } = await cmsAuth.oidcLogin();
      if (Platform.OS === 'web') window.location.href = authorizationUrl;
    } catch (e) {
      setError(e instanceof ClientApiError ? e.message : "OIDC non configuré sur ce serveur.");
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.container, { paddingTop: Platform.OS === 'web' ? 88 : insets.top + Spacing.three, paddingBottom: insets.bottom + BottomTabInset + Spacing.four }]}>
      <View style={styles.inner}>
        <ThemedText type="subtitle" style={styles.heading}>Connexion Studio</ThemedText>
        <GlassSurface>
          <ThemedText type="smallBold" style={styles.label}>Email</ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="vous@exemple.com"
            placeholderTextColor={theme.textSecondary}
          />
          <ThemedText type="smallBold" style={styles.label}>Mot de passe</ThemedText>
          <TextInput
            style={[styles.input, { backgroundColor: theme.glass, color: theme.text, borderColor: theme.glassBorder }]}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={theme.textSecondary}
            onSubmitEditing={() => void submit()}
          />
          {error ? <ThemedText style={[styles.error, { color: theme.accent }]}>{error}</ThemedText> : null}
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => void submit()}
            style={[styles.button, { backgroundColor: theme.accent }, loading && styles.pressed]}>
            <ThemedText style={styles.buttonText}>{loading ? 'Connexion…' : 'Se connecter'}</ThemedText>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => void oidc()} style={[styles.button, styles.oidc, { borderColor: theme.glassBorder }]}>
            <ThemedText style={[styles.buttonText, { color: theme.text }]}>Connexion OIDC (SSO)</ThemedText>
          </Pressable>
        </GlassSurface>
      </View>
    </ScrollView>
  );
}
