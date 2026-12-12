import { expect, test } from '@playwright/test'
import { expectPublicPhoto } from '../helpers-p10-public-photo'
import { ensureP12AdminSession } from '../helpers-p12-site'
import { cleanupP12Journey } from '../helpers-p12-cleanup'
import {
  applyP12SocialRecipe, createAndPublishP12Post, createP12Site, logoutP12Visitor,
  registerP12Visitor, uploadP12Photo,
} from '../helpers-p12-instagram'

test('Studio crée un site Instagram photo et vérifie les interactions UI persistantes', async ({ browser, page }) => {
  test.setTimeout(180_000)
  const email = process.env.P10_ADMIN_EMAIL, password = process.env.P10_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set local P10 admin credentials to run this UI-only journey.')
  const adminContext = await browser.newContext({ baseURL: test.info().project.use.baseURL as string })
  const adminPage = await adminContext.newPage()
  const suffix = Date.now().toString(36), site = `p12-instagram-${suffix}`
  const target = `p12-${suffix}-target`, visitor = `p12-${suffix}-visitor`
  const targetEmail = `${target}@realstack.test`, visitorEmail = `${visitor}@realstack.test`
  const postSlug = `p12-photo-${suffix}`, title = `P12 photo ${suffix}`, filename = `p12-image-${suffix}.png`
  const comment = `P12 commentaire ${suffix}`, visitorPassword = 'E2e-Instagram-12345'
  let adminLoggedIn = false, siteCreated = false, journeyStage = 'connexion administrateur'
  let journeyError: unknown; const cleanupErrors: unknown[] = []

  try {
    await ensureP12AdminSession(adminPage, email!, password!)
    adminLoggedIn = true
    journeyStage = 'création du site et de la recette sociale'
    await createP12Site(adminPage, `P12 Instagram ${suffix}`, site, () => { siteCreated = true })
    await applyP12SocialRecipe(adminPage, site)
    journeyStage = 'inscription du compte auteur'
    await registerP12Visitor(page, site, { email: targetEmail, username: target, password: visitorPassword })
    await logoutP12Visitor(page)
    journeyStage = 'import et publication de la photo'
    await uploadP12Photo(adminPage, site, filename)
    await createAndPublishP12Post(adminPage, site, { title, slug: postSlug, author: target, filename })

    journeyStage = 'rendu public du flux et du détail'
    await page.goto(`/s/${site}`); await expect(page.getByText(title).first()).toBeVisible()
    await expectPublicPhoto(page, filename)
    await page.reload()
    await expectPublicPhoto(page, filename)
    await page.goto(`/s/${site}/posts/${postSlug}`)
    await expect(page.getByText(title).first()).toBeVisible()
    await expectPublicPhoto(page, filename)

    journeyStage = 'like, commentaire et modération'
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
    await adminPage.goto(`/studio/${site}/social`)
    const commentRow = adminPage.getByTestId(/^social-comment-row-/).filter({ hasText: comment })
    await expect(commentRow).toBeVisible()
    await commentRow.getByRole('button', { name: 'Approuver' }).click()
    await expect(adminPage.getByText('Commentaire approuvé et publié.')).toBeVisible()
    await page.goto(`/s/${site}/posts/${postSlug}`)
    await expect(page.getByText(comment, { exact: true })).toBeVisible()

    journeyStage = 'profil auteur et follow/unfollow'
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
  } catch (error) {
    journeyError = new Error(`Parcours P12 échoué à l’étape « ${journeyStage} »`, { cause: error })
  } finally {
    cleanupErrors.push(...await cleanupP12Journey(adminContext, adminPage, {
      authenticated: adminLoggedIn, email: email!, password: password!, site, siteCreated,
      visitorEmail, targetEmail, postSlug, filename,
    }))
    await adminContext.close().catch(error => cleanupErrors.push(error))
  }
  if (journeyError || cleanupErrors.length) throw new AggregateError([journeyError, ...cleanupErrors].filter(Boolean), 'Échec du parcours P12 et/ou de son nettoyage UI')
})
