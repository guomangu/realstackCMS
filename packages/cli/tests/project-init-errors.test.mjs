import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { readFile, readdir, mkdir, writeFile, symlink } from 'node:fs/promises'
import { join } from 'node:path'
import { projectInitCommand } from '../src/commands/project.mjs'
import { tempProject, config, args, mockCompiler } from './project-init.support.mjs'

const files = ['AGENTS.md', '.gitignore', 'realstack.config.json', 'realstack.blueprint.json']

describe('project init protections', () => {
  it('préserve chaque fichier existant, même invalide ou lié', async t => {
    const cwd = await tempProject(t)
    for (const [i, file] of files.entries()) {
      const dir = join(cwd, 'my-project')
      await mkdir(dir, { recursive: true })
      const target = join(dir, file)
      const sentinel = join(cwd, 'sentinel-' + i)
      await writeFile(sentinel, 'contenu original')
      if (i % 2) await symlink(sentinel, target)
      else await writeFile(target, '{ invalide')
      const previous = await readFile(target, 'utf8')
      await assert.rejects(projectInitCommand({ cwd, client: mockCompiler(), config, args }))
      assert.equal(await readFile(target, 'utf8'), previous)
      assert.deepEqual(await readdir(dir), [file])
      const { unlink } = await import('node:fs/promises')
      await unlink(target)
    }
  })

  it('ne crée pas de fichiers si le serveur échoue ou renvoie un résultat invalide', async t => {
    const cwd = await tempProject(t)
    for (const client of [
      { post: async () => { throw new Error('HTTP 403') } },
      { post: async () => ({ compiled: false }) },
      { post: async () => ({ compiled: true, request: {} }) },
      { post: async () => ({ compiled: true, request: { blueprint: { site: { slug: 'other' } } } }) },
    ]) {
      await assert.rejects(projectInitCommand({ cwd, client, config, args }))
      const entries = await readdir(cwd, { recursive: true })
      assert.ok(!entries.some(path => files.some(file => path.endsWith(file))))
    }
  })

  it('deux initialisations concurrentes ne s’écrasent pas', async t => {
    const cwd = await tempProject(t)
    const results = await Promise.allSettled([1, 2].map(() =>
      projectInitCommand({ cwd, client: mockCompiler(), config, args })))
    assert.equal(results.filter(result => result.status === 'fulfilled').length, 1)
    const dir = join(cwd, 'my-project')
    assert.deepEqual((await readdir(dir)).sort(), [...files].sort())
    assert.equal(JSON.parse(await readFile(join(dir, 'realstack.blueprint.json'), 'utf8')).site.slug, 'demo')
  })
})
