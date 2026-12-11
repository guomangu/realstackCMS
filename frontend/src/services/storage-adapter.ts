import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

/** Stockage persistant de donnees hors secret : localStorage Web, AsyncStorage natif. */
function webStorage(): Storage {
  if (typeof localStorage === 'undefined') {
    throw new Error('Persistent local storage is unavailable on this web runtime');
  }
  return localStorage;
}

export async function storageGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') return webStorage().getItem(key);
  return AsyncStorage.getItem(key);
}

export async function storageGetAllKeys(): Promise<string[]> {
  if (Platform.OS === 'web') return Object.keys(webStorage());
  return Array.from(await AsyncStorage.getAllKeys());
}

export async function storageSet(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    webStorage().setItem(key, value);
    return;
  }
  await AsyncStorage.setItem(key, value);
}

export async function storageRemove(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    webStorage().removeItem(key);
    return;
  }
  await AsyncStorage.removeItem(key);
}
