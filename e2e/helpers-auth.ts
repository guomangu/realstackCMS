export interface FirstUserRegistration { status: number; code?: string; message?: string }
const defaultEmail = 'e2e@realstack.test', defaultPassword = 'E2e-Secret-123'
export function createFirstUserRegistrar(apiUrl: string, fetcher: typeof fetch = fetch) {
  let cachedDefault: Promise<FirstUserRegistration> | undefined
  const attempt = async (email: string, password: string): Promise<FirstUserRegistration> => {
    const response = await fetcher(`${apiUrl.replace(/\/+$/, '')}/api/v1/auth/register`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password, displayName: 'E2E' }) })
    if (response.ok) return { status: response.status }
    const payload = await response.json().catch(() => ({})) as { error?: { code?: unknown; message?: unknown } }, error = payload.error
    return { status: response.status, ...(typeof error?.code === 'string' ? { code: error.code } : {}), ...(typeof error?.message === 'string' ? { message: error.message.slice(0, 180) } : {}) }
  }
  return async (email = defaultEmail, password = defaultPassword): Promise<FirstUserRegistration> => {
    const isDefault = email === defaultEmail && password === defaultPassword
    if (isDefault && cachedDefault) return cachedDefault
    const pending = attempt(email, password)
    if (!isDefault) return pending
    cachedDefault = pending
    try {
      const result = await pending
      if (result.status !== 201 && !(result.status === 403 && result.code === 'INVITATION_REQUIRED')) cachedDefault = undefined
      return result
    } catch (error) {
      cachedDefault = undefined
      throw error
    }
  }
}
