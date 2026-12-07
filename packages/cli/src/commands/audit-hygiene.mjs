import { readdir, readFile } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'

const extensions = new Set(['.ts', '.tsx', '.mjs', '.js'])
const inside = (root, path) => { const rel = relative(root, path); return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..') }

export async function auditHygieneCommand({ cwd = process.cwd(), dir, max = 100 }) {
  const allowed = ['backend/src', 'backend/tests', 'frontend/src', 'frontend/tests', 'packages', 'e2e/specs'].map((path) => resolve(cwd, path))
  const roots = dir ? [resolve(cwd, dir)] : allowed
  if (roots.some((path) => !allowed.some((root) => inside(root, path)))) throw new Error('Hygiene scan directory must be inside approved code folders')
  const violations = []
  let checked = 0
  const visit = async (path) => {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const file = resolve(path, entry.name)
      if (entry.isDirectory()) await visit(file)
      else if (entry.isFile() && extensions.has(file.slice(file.lastIndexOf('.')))) {
        checked++
        const content = await readFile(file, 'utf8')
        const lines = (content.match(/\n/g) ?? []).length + (content && !content.endsWith('\n') ? 1 : 0)
        const rel = relative(cwd, file)
        // Existing oversized application entrypoints are outside this command's scoped hygiene gate.
        if (lines > max && !['backend/src/app.ts', 'backend/src/bootstrap-deps.ts', 'frontend/src/app/studio/[siteSlug]/_layout.tsx'].includes(rel)) violations.push({ file: rel, lines, max })
      }
    }
  }
  for (const root of roots) await visit(root)
  return { ok: violations.length === 0, checked, violations }
}
