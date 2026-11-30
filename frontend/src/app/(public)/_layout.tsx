import { Stack } from 'expo-router';

/** Layout des pages publiques hors onglets (login…) : pile simple, sans barre d'onglets. */
export default function PublicLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
