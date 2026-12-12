import path from 'node:path'
import { existsSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

const frontendNodeModules = path.resolve(__dirname, 'node_modules')
const reactNodeModules = existsSync(path.join(frontendNodeModules, 'react/index.js'))
  ? frontendNodeModules
  : path.resolve(__dirname, '../node_modules')

export default defineConfig({
  resolve: {
    alias: [
      { find: /^react$/, replacement: path.join(reactNodeModules, 'react/index.js') },
      { find: /^react\/(.+)$/, replacement: `${path.join(reactNodeModules, 'react')}/$1` },
      { find: /^react-dom$/, replacement: path.join(reactNodeModules, 'react-dom/index.js') },
      { find: /^react-dom\/(.+)$/, replacement: `${path.join(reactNodeModules, 'react-dom')}/$1` },
      { find: /^react-native$/, replacement: 'react-native-web' },
      { find: /^@\//, replacement: `${path.resolve(__dirname, 'src')}/` },
      { find: /^expo-constants$/, replacement: `${path.resolve(__dirname, 'tests/mocks/expo-constants.ts')}` },
      { find: /^react-native-safe-area-context$/, replacement: `${path.resolve(__dirname, 'tests/mocks/safe-area.ts')}` },
    ],
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
    maxWorkers: 1,
  },
})
