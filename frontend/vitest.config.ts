import path from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

const frontendNodeModules = path.resolve(__dirname, 'node_modules')
const rootNodeModules = path.resolve(__dirname, '../node_modules')
const hasReactModules = (modules: string) => existsSync(path.join(modules, 'react/index.js')) && existsSync(path.join(modules, 'react-dom/index.js'))
const hasReactPair = (modules: string) => {
  const reactPackage = path.join(modules, 'react/package.json')
  const reactDomPackage = path.join(modules, 'react-dom/package.json')
  if (!existsSync(reactPackage) || !existsSync(reactDomPackage)) return false
  return JSON.parse(readFileSync(reactPackage, 'utf8')).version === JSON.parse(readFileSync(reactDomPackage, 'utf8')).version
}
const reactNodeModules = hasReactPair(frontendNodeModules)
  ? frontendNodeModules
  : hasReactPair(rootNodeModules)
    ? rootNodeModules
    : hasReactModules(frontendNodeModules) ? frontendNodeModules : rootNodeModules
const reactNativeWebPackage = path.join(reactNodeModules, 'react-native-web/package.json')
const reactNativeWebEntry = existsSync(reactNativeWebPackage)
  ? path.resolve(reactNodeModules, 'react-native-web', JSON.parse(readFileSync(reactNativeWebPackage, 'utf8')).main ?? 'dist/cjs/index.js')
  : 'react-native-web'

export default defineConfig({
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      { find: /^react$/, replacement: path.join(reactNodeModules, 'react/index.js') },
      { find: /^react\/(.+)$/, replacement: `${path.join(reactNodeModules, 'react')}/$1` },
      { find: /^react-dom$/, replacement: path.join(reactNodeModules, 'react-dom/index.js') },
      { find: /^react-dom\/(.+)$/, replacement: `${path.join(reactNodeModules, 'react-dom')}/$1` },
      { find: /^react-native$/, replacement: reactNativeWebEntry },
      { find: /^react-native-web$/, replacement: reactNativeWebEntry },
      { find: /^@\//, replacement: `${path.resolve(__dirname, 'src')}/` },
      { find: /^expo-constants$/, replacement: `${path.resolve(__dirname, 'tests/mocks/expo-constants.ts')}` },
      { find: /^react-native-safe-area-context$/, replacement: `${path.resolve(__dirname, 'tests/mocks/safe-area.ts')}` },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    maxWorkers: 1,
    server: { deps: { inline: ['react', 'react-dom', 'react-native-web', '@testing-library/react'] } },
  },
})
