import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

/** Read the token once and remove the fragment before displaying the form. */
export function consumeAuthLinkToken(): string {
  if (Platform.OS !== 'web' || typeof window === 'undefined' || !window.location.hash) return '';
  const token = new URLSearchParams(window.location.hash.slice(1)).get('token')?.trim() ?? '';
  try {
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
  } catch {
    return '';
  }
  return token.length <= 512 ? token : '';
}

export function useAuthLinkToken(): string | null {
  const captured = useRef<string | undefined>(undefined);
  const [token, setToken] = useState<string | null>(null);
  useEffect(() => {
    captured.current ??= consumeAuthLinkToken();
    const value = captured.current;
    let active = true;
    void Promise.resolve().then(() => { if (active) setToken(value); });
    return () => { active = false; };
  }, []);
  return token;
}
