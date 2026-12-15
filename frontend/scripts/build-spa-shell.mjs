import { readFile, writeFile } from 'node:fs/promises'
import { createSpaShell } from './spa-shell.mjs'

const dist = new URL('../dist/', import.meta.url)
const html = await readFile(new URL('index.html', dist), 'utf8')
await writeFile(new URL('spa-fallback.html', dist), createSpaShell(html))
