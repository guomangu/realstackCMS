import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'

export const targetKey = '11111111-1111-4111-8111-111111111111.png'
export const otherKey = '22222222-2222-4222-8222-222222222222.jpg'
export const hashA = '0123456789abcdef01234567'
export const hashB = '89abcdef0123456789abcdef0123456789abcdef'
export async function withMediaDir<T>(run: (dir: string) => Promise<T>): Promise<T> {
  const dir = await mkdtemp(path.join(tmpdir(), 'media-variant-invalidation-'))
  const previous = process.env.CMS_MEDIA_DIR
  process.env.CMS_MEDIA_DIR = dir
  try { return await run(dir) } finally {
    if (previous === undefined) delete process.env.CMS_MEDIA_DIR
    else process.env.CMS_MEDIA_DIR = previous
    await rm(dir, { recursive: true, force: true })
  }
}
export function variantPath(dir: string, key: string, hash: string, ext: string): string {
  return path.join(dir, 'variants', `${key}.${hash}.${ext}`)
}
export async function seedVariant(file: string): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, Buffer.from(`variant:${path.basename(file)}`))
}

export async function fileExists(file: string): Promise<boolean> {
  try { await access(file); return true } catch { return false }
}
