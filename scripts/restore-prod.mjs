#!/usr/bin/env node
import { closeSync, openSync } from 'node:fs'
import { compose, context, locked, options, report, runningWriters, verifyDump, verifyVolumes } from './backup-prod-common.mjs'
import { backupPath, copyMedia, emptyMedia, mediaManifest, verifyBackup } from './backup-prod-files.mjs'

const emptyDatabase = `SELECT
  (SELECT count(*) FROM pg_namespace WHERE nspname NOT IN ('pg_catalog','information_schema','public') AND nspname NOT LIKE 'pg_%') +
  (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','S','f')) +
  (SELECT count(*) FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public') +
  (SELECT count(*) FROM pg_type t JOIN pg_namespace n ON n.oid=t.typnamespace WHERE n.nspname='public' AND t.typtype IN ('e','d','c'))`

try {
  const ctx = context(options(process.argv.slice(2), 'restore'))
  const backup = backupPath(ctx.backup, ctx.data, true), manifest = await verifyBackup(backup)
  verifyVolumes(ctx, { allowMissingMedia: true })
  await locked(ctx, async () => {
    if (runningWriters(ctx).length) throw new Error('Stop application writers before restoring')
    if (!await emptyMedia(ctx.data + '/media')) throw new Error('Target media must be empty')
    const count = compose(ctx, ['exec', '-T', 'database', 'psql', '-XAt', '--no-password', '-v', 'ON_ERROR_STOP=1', '-U', ctx.app.POSTGRES_USER, '-d', ctx.app.POSTGRES_DB, '-c', emptyDatabase]).trim()
    if (count !== '0') throw new Error('Target database must be empty')
    const keyspace = compose(ctx, ['exec', '-T', 'redis', 'redis-cli', '--raw', 'INFO', 'keyspace'])
    if (!keyspace.includes('# Keyspace') || /^db\d+:/m.test(keyspace)) throw new Error('Target Redis must be empty')
    verifyDump(ctx, backup + '/database.dump')
    await copyMedia(backup + '/media', ctx.data + '/media')
    if (JSON.stringify(await mediaManifest(ctx.data + '/media')) !== JSON.stringify(manifest.media)) throw new Error('Restored media verification failed')
    const dump = openSync(backup + '/database.dump', 'r')
    try {
      compose(ctx, ['exec', '-T', 'database', 'pg_restore', '--single-transaction', '--exit-on-error', '--no-owner', '--no-acl', '--no-password', '-U', ctx.app.POSTGRES_USER, '-d', ctx.app.POSTGRES_DB], [dump, 'ignore', 'ignore'])
    } finally { closeSync(dump) }
  })
  console.log('Restore completed. Application writers remain stopped')
} catch (error) { report(error) }
