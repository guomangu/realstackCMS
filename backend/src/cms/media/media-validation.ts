const SIGNATURES: Record<string, (data: Buffer) => boolean> = {
  'image/png': (data) => data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/jpeg': (data) => data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff,
  'image/gif': (data) => ['GIF87a', 'GIF89a'].includes(data.subarray(0, 6).toString('ascii')),
  'image/webp': (data) => data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP',
  'application/pdf': (data) => data.toString('ascii', 0, 5) === '%PDF-',
}

export function validateMediaContent(mimeType: string, buffer: Buffer): Buffer {
  if (mimeType === 'image/svg+xml') return validateSvg(buffer)
  if (!SIGNATURES[mimeType]?.(buffer)) throw new Error('File content does not match declared MIME type')
  return buffer
}

function validateSvg(buffer: Buffer): Buffer {
  const source = buffer.toString('utf8').replace(/^\uFEFF/, '').trim()
  if (!/^(?:<\?xml\s[^?]*\?>\s*)?(?:<!--[^]*?-->\s*)*<svg(?:\s|>)/i.test(source)) {
    throw new Error('Invalid SVG document')
  }
  if (/<!DOCTYPE|<!ENTITY|<\s*script\b|<\s*foreignObject\b|\bon[a-z]+\s*=|javascript\s*:/i.test(source)) {
    throw new Error('Unsafe SVG content')
  }
  return Buffer.from(source, 'utf8')
}
