import { randomBytes, scryptSync } from 'node:crypto'
import type { EntityTypeDef } from '../registry/registry.types.js'

export function hashPasswordFields(entity: EntityTypeDef, data: Record<string, unknown>): Record<string, unknown> {
  const hashed = { ...data }
  for (const field of entity.fields.filter((item) => item.fieldType === 'password')) {
    const value = hashed[field.name]
    if (typeof value !== 'string' || value.startsWith('scrypt$')) continue
    const salt = randomBytes(16).toString('hex')
    hashed[field.name] = `scrypt$${salt}$${scryptSync(value, salt, 64).toString('hex')}`
  }
  return hashed
}
