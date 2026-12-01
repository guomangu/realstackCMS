// Petit serveur statique pour l'export Expo `output: static` (fichiers à plat : /login -> login.html).
// Usage : start.sh (sert frontend/dist sur $PORT, var STATIC_PORT) et CI e2e (STATIC_PORT=8081).
// Clean URLs (/login -> login.html) + fallback SPA (index.html).
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const root = new URL('../frontend/dist/', import.meta.url).pathname
const port = Number(process.env.STATIC_PORT ?? 8081)
// Injection runtime de l'env web (RS_API_BASE_URL) dans chaque page HTML servie :
// l'export statique n'inline pas EXPO_PUBLIC_API_URL -> window.__RS_ENV__ lu par src/lib/config.ts.
const ENV_SCRIPT = process.env.RS_API_BASE_URL
  ? `<script>window.__RS_ENV__=${JSON.stringify({ API_BASE_URL: process.env.RS_API_BASE_URL }).replace(/<\//g, '<\\/')}</script>`
  : ''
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
  const candidates = [join(root, clean.endsWith('/') ? `${clean}index.html` : clean), join(root, `${clean}.html`), join(root, clean, 'index.html')]
  for (const file of candidates) {
    try {
      return { file, body: await readFile(file) }
    } catch {
      /* essaie le suivant */
    }
  }
  return null
}

// Routes dynamiques (/s/:slug/..., /studio/:slug/...) : l'export statique n'a que des
// fichiers à littéraux `[siteSlug]` qui ne correspondent pas à l'URL demandée. Servir
// index.html (HTML pré-rendu d'une autre route) ferait hydrater le routeur client sur
// un DOM étranger → React #418. On sert donc une coquille SPA vide SANS le marqueur
// __EXPO_ROUTER_HYDRATE__ : React monte alors en createRoot (client-only), sans hydratation.
let spaShell = null
async function getSpaShell() {
  if (spaShell != null) return spaShell
  const html = await readFile(join(root, 'index.html'), 'utf8')
  spaShell = html
    .replace(/<script type="module">globalThis\.__EXPO_ROUTER_HYDRATE__=true;<\/script>/, '')
    .replace(/(<div id="root">)[\s\S]*?(<\/div>)(?=<script src="\/_expo\/static\/js)/, '$1$2')
  return spaShell
}

createServer(async (req, res) => {
  const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname)
  const found =
    (await resolveFile(pathname === '/' ? '/index.html' : pathname)) ?? {
      file: join(root, 'index.html'),
      body: Buffer.from(await getSpaShell()),
    }
  const type = TYPES[extname(found.file)] ?? 'application/octet-stream'
  let body = found.body
  if (type.startsWith('text/html') && ENV_SCRIPT) {
    // Injection DANS <head> — jamais avant <!DOCTYPE html> (sinon quirks mode + nœud en trop).
    const html = body.toString('utf8')
    body = html.includes('<head>') ? html.replace('<head>', '<head>' + ENV_SCRIPT) : ENV_SCRIPT + html
  }
  res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' })
  res.end(body)
}).listen(port, () => console.log(`static dist servi sur :${port}`))
