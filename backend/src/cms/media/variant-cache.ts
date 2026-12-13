import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { mediaDir } from './media-storage.js'
import type { TransformParams } from './media-transformer.js'

/** Empreinte stable des paramètres de transformation (clé de variante en cache). */
export function hashParams(params: TransformParams): string {
  return createHash('sha256').update(JSON.stringify(params)).digest('hex').slice(0, 24)
}

/** Chemin de cache disque d'une variante (sous CMS_MEDIA_DIR/variants, clé assainie). */
export function variantPathFor(storageKey: string, hash: string, ext: string): string {
  const safe = storageKey.replace(/[^a-zA-Z0-9._-]/g, '_')
  const suffix = /^\.(?:webp|avif|jpeg|png)$/.test(ext) ? ext : '.webp'
  const digest = /^[a-f0-9]{24,64}$/i.test(hash) ? hash : createHash('sha256').update(hash).digest('hex').slice(0, 24)
  return path.join(path.resolve(mediaDir(), 'variants'), `${safe}.${digest}${suffix}`)
}

/** Remove only cached variants created for a generated UUID storage key. */
export async function deleteMediaVariants(storageKey: string): Promise<void> {
  // `storageKeyFor` can produce a lone dot for a filename ending in a dot.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\.[a-z0-9]{0,7})?$/.test(storageKey)) return
  const dir = path.resolve(mediaDir(), 'variants'), prefix = `${storageKey}.`
  let entries
  try { entries = await readdir(dir, { withFileTypes: true }) } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
    throw error
  }
  await Promise.all(entries.map(async (entry) => {
    if (!entry.isFile() || !entry.name.startsWith(prefix) || !/^[a-f0-9]{24,64}\.(?:webp|avif|jpeg|jpg|png)$/i.test(entry.name.slice(prefix.length))) return
    try { await unlink(path.join(dir, entry.name)) } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
  }))
}

export async function readVariant(filePath: string): Promise<Buffer | null> {
  try {
    return await readFile(filePath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

export async function writeVariant(filePath: string, buffer: Buffer): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true })
  await writeFile(filePath, buffer)
}
