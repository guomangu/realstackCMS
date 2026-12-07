import { assertPublicHttpUrl } from '../security/public-http-url.js'

export type EmailProvider = 'console' | 'webhook' | 'smtp'
export interface EmailConfig {
  provider: EmailProvider
  configured: boolean
  from: string
  webhookUrl?: string
  smtpHost?: string
  smtpPort?: number
}
export interface EmailService {
  config(): EmailConfig
  update?(patch: Partial<EmailConfig>): EmailConfig
  send(to: string, subject: string, text: string): Promise<void>
}

export function createEmailService(env: NodeJS.ProcessEnv = process.env): EmailService {
  let provider = (env.EMAIL_PROVIDER ?? 'console') as EmailProvider
  let from = env.EMAIL_FROM ?? 'noreply@localhost'
  let webhookUrl = env.EMAIL_WEBHOOK_URL
  let smtpHost = env.SMTP_HOST
  let smtpPort = env.SMTP_PORT ? Number(env.SMTP_PORT) : undefined
  const config = (): EmailConfig => ({
    provider,
    configured: provider === 'console' || (provider === 'webhook' ? !!webhookUrl : !!smtpHost),
    from,
    ...(webhookUrl ? { webhookUrl } : {}),
    ...(smtpHost ? { smtpHost, smtpPort: smtpPort ?? 587 } : {}),
  })
  return {
    config,
    update: (patch) => {
      if (patch.provider) provider = patch.provider
      if (patch.from !== undefined) from = patch.from
      if (patch.webhookUrl !== undefined) webhookUrl = patch.webhookUrl
      if (patch.smtpHost !== undefined) smtpHost = patch.smtpHost
      if (patch.smtpPort !== undefined) smtpPort = patch.smtpPort
      return config()
    },
    send: async (to, subject, text) => {
      if (provider === 'console') {
        process.stdout.write(`[email] to=${to} subject=${subject}\n${text}\n`)
        return
      }
      if (provider === 'webhook' && webhookUrl) {
        await assertPublicHttpUrl(webhookUrl)
        const response = await fetch(webhookUrl, {
          method: 'POST',
          redirect: 'error',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ to, subject, text, from }),
        })
        if (!response.ok) throw new Error(`Email webhook failed: ${response.status}`)
        return
      }
      throw new Error('Email provider is not configured.')
    },
  }
}
