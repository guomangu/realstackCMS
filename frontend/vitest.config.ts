import path from 'node:path'
import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

const rootNodeModules = path.resolve(__dirname, '../node_modules')
const reactNodeModules = rootNodeModules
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
      { find: /^@testing-library\/react$/, replacement: path.join(reactNodeModules, '@testing-library/react/dist/index.js') },
      { find: /^@\//, replacement: `${path.resolve(__dirname, 'src')}/` },
      { find: /^expo-constants$/, replacement: `${path.resolve(__dirname, 'tests/mocks/expo-constants.ts')}` },
      { find: /^expo-image-picker$/, replacement: `${path.resolve(__dirname, 'tests/mocks/expo-image-picker.ts')}` },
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
