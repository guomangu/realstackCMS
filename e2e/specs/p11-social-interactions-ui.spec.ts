import { expect, test } from '@playwright/test'
import { loginAdmin } from '../helpers-p10-photo'
import { createAndPublishTextPost, deleteCreatedSocialPost, deleteCreatedVisitorByEmail, logoutVisitor, registerVisitor } from '../helpers-p11-social'

const site = 'social-community-1'

test('visitors like, comment with moderation, and follow from the public site', async ({ page, browser }) => {
  test.setTimeout(120_000)
  const adminEmail = process.env.P10_ADMIN_EMAIL, adminPassword = process.env.P10_ADMIN_PASSWORD
  test.skip(!adminEmail || !adminPassword, 'Set local P10 admin credentials to run this UI-only social journey.')
  const suffix = Date.now().toString(36), handle = `p11-${suffix}-target`, slug = `p11-social-${suffix}`
  const targetEmail = `${handle}@realstack.test`, visitorEmail = `p11-${suffix}-visitor@realstack.test`, password = 'E2e-Social-12345'
  const title = `P11 social ${suffix}`, comment = `P11 commentaire ${suffix}`
  let targetId = '', visitorId = '', postId = '', adminLoggedIn = false

  try {
    await loginAdmin(page, adminEmail!, adminPassword!)
    adminLoggedIn = true
    await registerVisitor(page, { email: targetEmail, username: handle, password }, id => { targetId = id })
    await expect(page.getByText(`Connecté : ${targetEmail}`)).toBeVisible()
    await logoutVisitor(page)
    await createAndPublishTextPost(page, { title, slug, author: handle }, id => { postId = id })
    await registerVisitor(page, { email: visitorEmail, username: `p11-${suffix}-visitor`, password }, id => { visitorId = id })
    await expect(page.getByText(`Connecté : ${visitorEmail}`)).toBeVisible()

    await page.goto(`/s/${site}/posts/${slug}`)
    const like = page.getByRole('button', { name: /J'aime/ })
    await expect(like).toBeVisible()
    await like.click()
    await expect(page.getByRole('button', { name: /Retirer le J'aime/ })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: /Retirer le J'aime/ })).toBeVisible()
    await page.getByRole('button', { name: /Retirer le J'aime/ }).click()
    await page.reload()
    await expect(page.getByRole('button', { name: /^J'aime \(/ })).toBeVisible()

    await page.getByLabel('Votre commentaire').fill(comment)
    const commentResponse = page.waitForResponse(response => response.url().includes(`/api/v1/public/${site}/social/posts/post/`) && response.url().endsWith('/comments') && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Envoyer le commentaire' }).click()
    const commentPayload = await (await commentResponse).json() as { comment: { id: string } }
    await expect(page.getByText('Il sera visible après modération.')).toBeVisible()
    await expect(page.getByText(comment, { exact: true })).toBeVisible()

    await page.goto(`/studio/${site}/social`)
    const moderationRow = page.getByTestId(`social-comment-row-${commentPayload.comment.id}`)
    await expect(moderationRow).toContainText(comment)
    await moderationRow.getByRole('button', { name: 'Approuver' }).click()
    await expect(page.getByText('Commentaire approuvé et publié.')).toBeVisible()
    await page.goto(`/s/${site}/posts/${slug}`)
    await expect(page.getByText(comment, { exact: true })).toBeVisible()

    await page.goto(`/s/${site}/membre/${handle}`)
    const follow = page.getByTestId('social-follow-button')
    await expect(follow).toHaveText(/Suivre/)
    await follow.click()
    await expect(page.getByTestId('social-follow-button')).toHaveText(/Abonné·e/)
    await expect(page.getByText('Abonnés : 1', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByTestId('social-follow-button')).toHaveText(/Abonné·e/)
    await page.getByTestId('social-follow-button').click()
    await expect(page.getByText('Abonnés : 0', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByTestId('social-follow-button')).toHaveText(/^Suivre$/)
  } finally {
    if (adminLoggedIn) {
      const cleanupContext = page.isClosed() ? await browser.newContext() : undefined
      const cleanupPage = cleanupContext ? await cleanupContext.newPage() : page
      try {
        if (cleanupContext) {
          const adminEmail = process.env.P10_ADMIN_EMAIL, adminPassword = process.env.P10_ADMIN_PASSWORD
          if (!adminEmail || !adminPassword) throw new Error('Admin credentials unavailable for social test cleanup.')
          await loginAdmin(cleanupPage, adminEmail, adminPassword)
        }
        try { await deleteCreatedVisitorByEmail(cleanupPage, visitorEmail, visitorId) }
        finally {
          try { await deleteCreatedVisitorByEmail(cleanupPage, targetEmail, targetId) }
          finally { await deleteCreatedSocialPost(cleanupPage, postId, slug) }
        }
      } finally {
        await cleanupContext?.close()
      }
    }
  }
})
