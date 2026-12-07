import type { MiddlewareHandler } from 'hono'

export const securityHeaders = (): MiddlewareHandler => async (context, next) => {
  await next()
  context.header('X-Content-Type-Options', 'nosniff')
  context.header('X-Frame-Options', 'DENY')
  context.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  if (process.env.NODE_ENV === 'production') {
    context.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  }
}
