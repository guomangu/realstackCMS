import { Redirect } from 'expo-router'
import type { ComponentType } from 'react'
import { siteBuild } from '@/lib/site-build'

/** Les écrans d’administration restent accessibles dans le mode CMS habituel. */
export function guardStudioScreen(Screen: ComponentType) {
  return function GuardedScreen() {
    return siteBuild ? <Redirect href="/" /> : <Screen />
  }
}
