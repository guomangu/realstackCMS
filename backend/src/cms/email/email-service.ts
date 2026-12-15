import { sendSignedEmailWebhook } from './signed-webhook.js'
import { isStrongBootstrapToken } from '../auth/bootstrap-security.js'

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
    configured: provider === 'console' ? env.NODE_ENV !== 'production' :
      provider === 'webhook' && !!webhookUrl && isStrongBootstrapToken(env.EMAIL_WEBHOOK_SECRET),
    from,
    ...(webhookUrl ? { webhookUrl } : {}),
    ...(smtpHost ? { smtpHost, smtpPort: smtpPort ?? 587 } : {}),
  })
  return {
    config,
    update: (patch) => {
      if (env.NODE_ENV === 'production' && patch.provider && patch.provider !== 'webhook') {
        throw new Error('Production email requires webhook')
      }
      if (patch.provider) provider = patch.provider
      if (patch.from !== undefined) from = patch.from
      if (patch.webhookUrl !== undefined) webhookUrl = patch.webhookUrl
      if (patch.smtpHost !== undefined) smtpHost = patch.smtpHost
      if (patch.smtpPort !== undefined) smtpPort = patch.smtpPort
      return config()
    },
    send: async (to, subject, text) => {
      if (env.NODE_ENV === 'production' && provider !== 'webhook') throw new Error('Production email requires webhook')
      if (provider === 'console') {
        process.stdout.write(`[email] to=${to} subject=${subject}\n${text}\n`)
        return
      }
      if (provider === 'webhook' && webhookUrl) {
        if ([env.AUTH_SECRET, env.CMS_BOOTSTRAP_ADMIN_TOKEN].includes(env.EMAIL_WEBHOOK_SECRET)) {
          throw new Error('Email webhook signing key must be distinct')
        }
        await sendSignedEmailWebhook(webhookUrl, JSON.stringify({ to, subject, text, from }),
          env.EMAIL_WEBHOOK_SECRET ?? '', env.NODE_ENV === 'production')
        return
      }
      throw new Error('Email provider is not configured.')
    },
  }
}
