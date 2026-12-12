import { expect, test } from '@playwright/test'
import { loginAdmin } from '../helpers-p10-photo'
import { expectPublicPhoto } from '../helpers-p10-public-photo'
import {
  applyP12SocialRecipe, createAndPublishP12Post, createP12Site, deleteP12Photo,
  deleteP12Document, deleteP12SeedContent, deleteP12Site, deleteP12Visitor, logoutP12Visitor,
  registerP12Visitor, uploadP12Photo,
} from '../helpers-p12-instagram'

test('Studio crée un site Instagram photo et vérifie les interactions UI persistantes', async ({ page, context }) => {
  test.setTimeout(180_000)
  const email = process.env.P10_ADMIN_EMAIL, password = process.env.P10_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set local P10 admin credentials to run this UI-only journey.')
  const cleanupPage = await context.newPage()
  const suffix = Date.now().toString(36), site = `p12-instagram-${suffix}`
  const target = `p12-${suffix}-target`, visitor = `p12-${suffix}-visitor`
  const targetEmail = `${target}@realstack.test`, visitorEmail = `${visitor}@realstack.test`
  const postSlug = `p12-photo-${suffix}`, title = `P12 photo ${suffix}`, filename = `p12-image-${suffix}.png`
  const comment = `P12 commentaire ${suffix}`, visitorPassword = 'E2e-Instagram-12345'
  let adminLoggedIn = false, siteCreated = false

  try {
    await loginAdmin(page, email!, password!)
    adminLoggedIn = true
    await createP12Site(page, `P12 Instagram ${suffix}`, site, () => { siteCreated = true })
    await applyP12SocialRecipe(page, site)
    await registerP12Visitor(page, site, { email: targetEmail, username: target, password: visitorPassword })
    await logoutP12Visitor(page)
    await uploadP12Photo(page, site, filename)
    await createAndPublishP12Post(page, site, { title, slug: postSlug, author: target, filename })

    await page.goto(`/s/${site}`); await expect(page.getByText(title).first()).toBeVisible()
    await expectPublicPhoto(page, filename)
    await page.reload()
    await expectPublicPhoto(page, filename)
    await page.goto(`/s/${site}/posts/${postSlug}`)
    await expect(page.getByText(title).first()).toBeVisible()
    await expectPublicPhoto(page, filename)

    await registerP12Visitor(page, site, { email: visitorEmail, username: visitor, password: visitorPassword })
    await page.goto(`/s/${site}/posts/${postSlug}`)
    await page.getByRole('button', { name: /J'aime/ }).click()
    await expect(page.getByRole('button', { name: /Retirer le J'aime/ })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: /Retirer le J'aime/ })).toBeVisible()
    await page.getByRole('button', { name: /Retirer le J'aime/ }).click()
    await page.reload()
    await expect(page.getByRole('button', { name: /^J'aime \(/ })).toBeVisible()

    await page.getByLabel('Votre commentaire').fill(comment)
    const sent = page.waitForResponse(r => r.url().includes(`/api/v1/public/${site}/social/posts/post/`) && r.url().endsWith('/comments') && r.request().method() === 'POST')
    await page.getByRole('button', { name: 'Envoyer le commentaire' }).click()
    expect((await sent).status()).toBe(201)
    await expect(page.getByText('Il sera visible après modération.')).toBeVisible()
    await page.goto(`/s/${site}/posts/${postSlug}`); await expect(page.getByText(comment, { exact: true })).toHaveCount(0)
    await page.goto(`/studio/${site}/social`)
    const commentRow = page.getByTestId(/^social-comment-row-/).filter({ hasText: comment })
    await expect(commentRow).toBeVisible()
    await commentRow.getByRole('button', { name: 'Approuver' }).click()
    await expect(page.getByText('Commentaire approuvé et publié.')).toBeVisible()
    await page.goto(`/s/${site}/posts/${postSlug}`)
    await expect(page.getByText(comment, { exact: true })).toBeVisible()

    await page.goto(`/s/${site}/membre/${target}`); await expect(page.getByText(title).first()).toBeVisible(); await expect(page.getByText('Contributions : 1', { exact: true })).toBeVisible()
    await expectPublicPhoto(page, filename)
    await page.reload(); await expect(page.getByText(title).first()).toBeVisible(); await expect(page.getByText('Contributions : 1', { exact: true })).toBeVisible(); await expectPublicPhoto(page, filename)
    await expect(page.getByTestId('social-follow-button')).toHaveText(/^Suivre$/)
    await page.getByTestId('social-follow-button').click()
    await expect(page.getByTestId('social-follow-button')).toHaveText(/Abonné·e/)
    await expect(page.getByText('Abonnés : 1', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByTestId('social-follow-button')).toHaveText(/Abonné·e/)
    await page.getByTestId('social-follow-button').click()
    await expect(page.getByText('Abonnés : 0', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByTestId('social-follow-button')).toHaveText(/^Suivre$/)
  } finally {
    try {
      if (adminLoggedIn) {
        const pageForCleanup = page.isClosed() ? cleanupPage : page
        if (pageForCleanup === cleanupPage) await loginAdmin(pageForCleanup, email!, password!)
        let cleanupError: unknown
        const cleanupTasks = siteCreated ? [
          () => deleteP12Visitor(pageForCleanup, site, visitorEmail),
          () => deleteP12Visitor(pageForCleanup, site, targetEmail),
          () => deleteP12Document(pageForCleanup, site, 'post', postSlug),
          () => deleteP12SeedContent(pageForCleanup, site),
          () => deleteP12Photo(pageForCleanup, site, filename),
          () => deleteP12Site(pageForCleanup, site),
        ] : [() => deleteP12Site(pageForCleanup, site)]
        for (const cleanup of cleanupTasks) {
          try { await cleanup() } catch (error) { cleanupError ??= error }
        }
        if (cleanupError) throw cleanupError
      }
    } finally { if (!cleanupPage.isClosed()) await cleanupPage.close() }
  }
})
