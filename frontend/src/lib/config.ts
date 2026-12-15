import { Platform } from 'react-native';
import { siteBuild } from './site-build';

const DEFAULT_API_URL = 'http://localhost:3000';

/**
 * Le serveur web local peut injecter window.__RS_ENV__ via RS_API_BASE_URL.
 * En production, Expo inclut EXPO_PUBLIC_API_URL dans l'export au build.
 */
function injectedApiUrl(): string | undefined {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as { __RS_ENV__?: { API_BASE_URL?: string } }
  return w.__RS_ENV__?.API_BASE_URL
}

/**
 * Résout l'URL de l'API : injection runtime (web) > EXPO_PUBLIC_API_URL > défaut.
 * Sur émulateur Android, localhost désigne l'émulateur : on le mappe vers 10.0.2.2.
 */
export function resolveApiBaseUrl(
  rawUrl = process.env.EXPO_PUBLIC_API_URL,
  os = Platform.OS,
  sameOrigin = process.env.EXPO_PUBLIC_USE_SAME_ORIGIN === 'true'
): string {
  if (siteBuild) return siteBuild.apiOrigin;
  // Le proxy de production expose /api sur chaque domaine du site.
  if (os === 'web' && sameOrigin) return '';
  const base = (injectedApiUrl()?.trim() || rawUrl?.trim() || DEFAULT_API_URL).replace(/\/+$/, '');
  if (os === 'android') {
    return base.replace(/^http:\/\/(localhost|127\.0\.0\.1)(?=[:/]|$)/, 'http://10.0.2.2');
  }
  return base;
}

export const API_BASE_URL = resolveApiBaseUrl();
