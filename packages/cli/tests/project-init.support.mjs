import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

export async function tempProject(t) {
  const cwd = await mkdtemp(join(tmpdir(), 'realstack-project-test-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  return cwd
}

export const config = { baseUrl: 'https://cms.example.com', token: 'private-test-token' }
export const args = ['my-project', '--slug', 'demo', '--preset', 'blog', '--name', 'Demo']
export const blueprint = { site: { slug: 'demo', name: 'Demo', defaultLocale: 'fr' }, entityTypes: [], pages: [{ slug: 'articles', path: '/articles', title: 'Articles', pageKind: 'collection' }] }

export function mockCompiler() {
  const calls = []
  return {
    calls,
    async post(path, body) {
      calls.push({ path, body })
      return { compiled: true, request: { blueprint: structuredClone(blueprint) } }
    },
  }
}
