import { createHash } from 'node:crypto'
import { createReadStream, constants, lstatSync, realpathSync } from 'node:fs'
import { chmod, copyFile, lstat, mkdir, readFile, readdir } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { validProductionDataDir } from './compose-prod-path.mjs'

function contains(parent, child) {
  const rel = relative(parent, child)
  return rel === '' || (rel !== '..' && !rel.startsWith('..' + sep) && !isAbsolute(rel))
}

export function backupPath(path, data, exists) {
  if (!isAbsolute(path) || resolve(path) !== path || !validProductionDataDir(path) || contains(data, path) || contains(path, data)) {
    throw new Error('Backup path must be canonical and separate from production data and checkout')
  }
  const parent = exists ? path : dirname(path)
  if (realpathSync(parent) !== parent || !lstatSync(parent).isDirectory()) throw new Error('Backup path cannot contain links')
  return path
}

async function fileDigest(path) {
  const stat = await lstat(path)
  if (!stat.isFile() || stat.nlink !== 1) throw new Error('Backup files must be regular files without links')
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return { size: stat.size, sha256: hash.digest('hex') }
}

async function directory(path) {
  const stat = await lstat(path)
  if (!stat.isDirectory() || realpathSync(path) !== path) throw new Error('Media directory cannot contain links')
}

export async function mediaManifest(root) {
  const files = []
  async function visit(path) {
    await directory(path)
    for (const name of (await readdir(path)).sort()) {
      const child = path + '/' + name, stat = await lstat(child)
      if (stat.isDirectory()) await visit(child)
      else files.push({ path: relative(root, child), ...await fileDigest(child) })
    }
  }
  await visit(root)
  return files
}

export async function copyMedia(source, target) {
  await directory(source); await directory(target)
  for (const name of (await readdir(source)).sort()) {
    const from = source + '/' + name, to = target + '/' + name, stat = await lstat(from)
    if (stat.isDirectory()) { await mkdir(to, { mode: 0o700 }); await copyMedia(from, to) }
    else {
      if (!stat.isFile() || stat.nlink !== 1) throw new Error('Media must not contain links or special files')
      await copyFile(from, to, constants.COPYFILE_EXCL); await chmod(to, 0o600)
    }
  }
}

export async function createManifest(root) {
  return { version: 1, createdAt: new Date().toISOString(), database: await fileDigest(root + '/database.dump'), media: await mediaManifest(root + '/media') }
}

export async function verifyBackup(root) {
  const names = (await readdir(root)).sort()
  if (JSON.stringify(names) !== JSON.stringify(['database.dump', 'manifest.json', 'media'])) throw new Error('Unexpected backup contents')
  await fileDigest(root + '/manifest.json')
  const manifest = JSON.parse(await readFile(root + '/manifest.json', 'utf8'))
  const actual = await createManifest(root)
  if (manifest.version !== 1 || JSON.stringify(manifest.database) !== JSON.stringify(actual.database) || JSON.stringify(manifest.media) !== JSON.stringify(actual.media)) {
    throw new Error('Backup integrity check failed')
  }
  return manifest
}

export async function emptyMedia(path) { await directory(path); return (await readdir(path)).length === 0 }
