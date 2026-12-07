import { createContext } from 'react';
export type ThemeOverride = Record<string, string>;
export const ThemeOverrideContext = createContext<ThemeOverride | null>(null);
