// Petit serveur statique pour l'export Expo `output: static` (fichiers à plat : /login -> login.html).
// Usage : start.sh (sert frontend/dist sur $PORT, var STATIC_PORT) et CI e2e (STATIC_PORT=8081).
// Clean URLs (/login -> login.html) + fallback SPA (index.html).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const root = new URL('../frontend/dist/', import.meta.url).pathname
const port = Number(process.env.STATIC_PORT ?? 8081)
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.map': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

async function resolveFile(pathname) {
  const clean = normalize(pathname).replace(/^(\.\.[/\\])+/, '')
  const candidates = [join(root, clean.endsWith('/') ? `${clean}index.html` : clean), join(root, `${clean}.html`), join(root, 'index.html')]
  for (const file of candidates) {
    try {
      return { file, body: await readFile(file) }
    } catch {
      /* essaie le suivant */
    }
  }
  return null
}

createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
  const found = await resolveFile(pathname === '/' ? '/index.html' : pathname)
  if (!found) {
    res.writeHead(404).end('not found')
    return
  }
  res.writeHead(200, { 'content-type': TYPES[extname(found.file)] ?? 'application/octet-stream', 'cache-control': 'no-store' })
  res.end(found.body)
}).listen(port, () => console.log(`static dist servi sur :${port}`))
