export function accountLink(path: '/reset-password' | '/accept-invitation', token: string): string {
  const base = process.env.NODE_ENV === 'production' ? process.env.API_BASE_URL : 'http://localhost:8081'
  if (!base) throw new Error('Public account URL is not configured')
  const url = new URL(path, base)
  url.hash = new URLSearchParams({ token }).toString()
  return url.toString()
}
