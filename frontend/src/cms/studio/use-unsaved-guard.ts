import { useEffect } from 'react';
import { Platform } from 'react-native';

export function confirmDiscardChanges(message = 'Des modifications ne sont pas enregistrées. Les abandonner ?'): boolean {
  return typeof window === 'undefined' || window.confirm(message);
}

export function useUnsavedGuard(dirty: boolean, message = 'Des modifications ne sont pas enregistrées.') {
  useEffect(() => {
    if (!dirty || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = message; return message; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, message]);
}
