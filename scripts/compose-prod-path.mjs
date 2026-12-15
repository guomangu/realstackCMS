import { lstatSync, realpathSync, statSync } from 'node:fs'
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const checkout = realpathSync(fileURLToPath(new URL('../', import.meta.url)))

// Resolve existing ancestors without creating the requested directory.
function canonicalPath(path) {
  let current = resolve(path)
  const missing = []
  for (;;) {
    try { return statSync(current).isDirectory() ? resolve(realpathSync(current), ...missing) : null } catch (error) {
      if (error.code !== 'ENOENT') return null
      try { lstatSync(current); return null } catch (statError) {
        if (statError.code !== 'ENOENT') return null
      }
      const parent = dirname(current)
      if (parent === current) return null
      missing.unshift(basename(current))
      current = parent
    }
  }
}

function contains(parent, child) {
  const rel = relative(parent, child)
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel))
}

export function validProductionDataDir(path) {
  if (!isAbsolute(path) || /[:\0]/.test(path) || path.split(/[\\/]/).includes('..')) return false
  const canonical = canonicalPath(path)
  return !!canonical && canonical !== dirname(canonical) && !contains(checkout, canonical) && !contains(canonical, checkout)
}
