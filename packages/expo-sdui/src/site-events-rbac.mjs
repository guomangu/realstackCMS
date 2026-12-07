const optionalText = (value) => value == null ? null : typeof value === 'string' && value.trim() ? value.trim() : undefined

export function parseSiteEventEnvelope(raw) {
  let envelope
  try { envelope = typeof raw === 'string' ? JSON.parse(raw) : raw } catch { return null }
  if (!envelope || typeof envelope !== 'object' || Array.isArray(envelope)) return null
  const data = envelope.payload && typeof envelope.payload === 'object' ? envelope.payload : envelope.data && typeof envelope.data === 'object' ? envelope.data : envelope
  const type = optionalText(envelope.type ?? data.type)
  if (!type) return null
  const occurredAt = optionalText(envelope.occurredAt ?? data.occurredAt)
  if (occurredAt && !Number.isFinite(Date.parse(occurredAt))) return null
  const fields = ['entityUid', 'documentId', 'formUid', 'moderationStatus']
  const normalized = Object.fromEntries(fields.map((key) => [key, optionalText(data[key])]))
  if (Object.values(normalized).some((value) => value === undefined)) return null
  return { type, ...normalized, occurredAt }
}

const capabilities = {
  public: { canRead: true, canComment: false, canSubmit: false, canModerate: false, canEditWiki: false },
  authenticated: { canRead: true, canComment: true, canSubmit: true, canModerate: false, canEditWiki: false },
  member: { canRead: true, canComment: true, canSubmit: true, canModerate: false, canEditWiki: false },
  contributor: { canRead: true, canComment: true, canSubmit: true, canModerate: false, canEditWiki: true },
  moderator: { canRead: true, canComment: true, canSubmit: true, canModerate: true, canEditWiki: true },
  editor: { canRead: true, canComment: true, canSubmit: true, canModerate: true, canEditWiki: true },
}

export function resolveEndUserCapabilities(roleSlug) {
  return { ...(capabilities[roleSlug] ?? { canRead: false, canComment: false, canSubmit: false, canModerate: false, canEditWiki: false }) }
}
