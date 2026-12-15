#!/usr/bin/env node
import { closeSync, existsSync, openSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { compose, context, engine, locked, options, report, runningWriters, verifyDump, verifyVolumes } from './backup-prod-common.mjs'
import { backupPath, copyMedia, createManifest, verifyBackup } from './backup-prod-files.mjs'

try {
  const ctx = context(options(process.argv.slice(2), 'backup'))
  const output = backupPath(ctx.output, ctx.data, false)
  if (existsSync(output)) throw new Error('Backup destination already exists')
  verifyVolumes(ctx)
  await locked(ctx, async () => {
    const writers = runningWriters(ctx)
    let stopping = false
    try {
      if (writers.length) { stopping = true; engine(ctx, ['stop', '--time', '30', ...writers]) }
      if (runningWriters(ctx).length) throw new Error('Application writers are still running')
      await mkdir(output, { mode: 0o700 })
      const dump = openSync(output + '/database.dump', 'wx', 0o600)
      try {
        compose(ctx, ['exec', '-T', 'database', 'pg_dump', '--no-password', '--format=custom', '--no-owner', '--no-acl', '-U', ctx.app.POSTGRES_USER, '-d', ctx.app.POSTGRES_DB], ['ignore', dump, 'ignore'])
      } finally { closeSync(dump) }
      verifyDump(ctx, output + '/database.dump')
      await mkdir(output + '/media', { mode: 0o700 })
      await copyMedia(ctx.data + '/media', output + '/media')
      const manifest = await createManifest(output)
      await writeFile(output + '/manifest.json', JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
      await verifyBackup(output)
    } finally {
      if (stopping) {
        try { engine(ctx, ['start', ...writers]) }
        catch { throw new Error('Unable to restart previous writers. Check the project immediately') }
      }
    }
  })
  console.log('Backup completed and verified')
} catch (error) { report(error) }
