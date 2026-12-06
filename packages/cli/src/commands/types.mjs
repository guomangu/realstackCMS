import { writeFile } from 'node:fs/promises'
export async function typesGenerateCommand({ client, site, out = 'realstack-types.d.ts' }) {
  const schema = await client.get(`/api/v1/ai/sdk/${encodeURIComponent(site)}`)
  const types = schema.types ?? schema
  const body = typeof types === 'string' ? types : `export type RealstackSchema = ${JSON.stringify(types, null, 2)}\n`
  await writeFile(out, body)
  return { out }
}
