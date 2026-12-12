import { expect, test } from '@playwright/test'
import { ensurePostMediaField } from '../helpers-p10-schema'
import { expectPublicPhoto } from '../helpers-p10-public-photo'
import { cleanKnownTestArtifacts, createAndPublishPost, deletePost, deleteUploadedPhoto, loginAdmin, uploadPhoto } from '../helpers-p10-photo'

const site = 'social-community-1'

test('admin imports and publishes a photo post from Studio', async ({ page }) => {
  const suffix = Date.now().toString(36)
  const title = `QA photo ${suffix}`
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const author = `qa-p10-${suffix}`
  const mediaName = `qa-photo-${suffix}.png`
  const email = process.env.P10_ADMIN_EMAIL
  const password = process.env.P10_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set P10_ADMIN_EMAIL and P10_ADMIN_PASSWORD for the local test admin.')
  let loggedIn = false

  try {
    await loginAdmin(page, email!, password!)
    loggedIn = true
    await cleanKnownTestArtifacts(page)
    await uploadPhoto(page, mediaName)
    await ensurePostMediaField(page)
    await createAndPublishPost(page, { title, slug, author, mediaName })

    await page.goto(`/s/${site}`)
    await expect(page.getByText(title).first()).toBeVisible()
    await page.goto(`/s/${site}/posts/${slug}`)
    await expect(page.getByText(title).first()).toBeVisible()
    await expectPublicPhoto(page, mediaName)
    await page.goto(`/s/${site}/membre/${author}`)
    await expect(page.getByText(title).first()).toBeVisible()
    await expectPublicPhoto(page, mediaName)
  } finally {
    if (loggedIn) {
      await deletePost(page, slug)
      await expect(page.getByRole('button', { name: `Ouvrir ${slug}` })).toHaveCount(0)
      await deleteUploadedPhoto(page, mediaName)
    }
  }
})
