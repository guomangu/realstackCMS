function normalizeFocal(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) ? Math.min(1, Math.max(0, number)) : fallback
}

function withFocalParams(mediaUrl, width, focalX, focalY) {
  const url = new URL(mediaUrl, 'https://sdui.invalid')
  url.searchParams.set('w', String(width))
  url.searchParams.set('focalX', String(focalX))
  url.searchParams.set('focalY', String(focalY))
  const result = `${url.pathname}${url.search}${url.hash}`
  return /^[a-z][a-z\d+.-]*:/i.test(mediaUrl) ? url.toString() : result
}

export function buildFocalSrcset(mediaUrl, { focalX = 0.5, focalY = 0.5, widths = [] } = {}) {
  if (typeof mediaUrl !== 'string' || !mediaUrl.trim()) return ''
  const x = normalizeFocal(focalX, 0.5)
  const y = normalizeFocal(focalY, 0.5)
  const sizes = [...new Set(widths.map(Number).filter((width) => Number.isInteger(width) && width > 0))]
    .sort((a, b) => a - b)
  return sizes.map((width) => `${withFocalParams(mediaUrl, width, x, y)} ${width}w`).join(', ')
}
