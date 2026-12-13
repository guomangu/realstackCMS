import { expect, type Locator, type Page } from '@playwright/test'
import type { P52Demo } from './helpers-p52-full-api'

export type P52Comments = { approve: { id: string; text: string }; reject: { id: string; text: string } }
async function assertPhoto(container: Page | Locator) {
  const image = container.locator('img[src*="/api/v1/media/"]')
  await expect(image).toHaveCount(1); await expect(image).toBeVisible()
  await expect(image).toHaveAttribute('src', /\/api\/v1\/media\//)
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
}
export async function loginP52Visitor(page: Page, demo: P52Demo) {
  await page.goto(`/s/${demo.slug}/compte`)
  await expect(page.getByTestId('visitor-portal-hydrated')).toBeAttached()
  await page.getByRole('button', { name: /Connexion visiteur/ }).click()
  await page.getByLabel('Email').fill(demo.visitor.email)
  await page.getByLabel("Nom d'utilisateur").fill(demo.visitor.handle)
  await page.getByLabel('Mot de passe').fill(demo.password)
  const logged = page.waitForResponse(r => r.url().endsWith(`/api/v1/public/${demo.slug}/auth/login`) && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Connexion', exact: true }).click()
  expect((await logged).status()).toBe(200)
  await expect(page.getByText(`Connecté : ${demo.visitor.email}`)).toBeVisible()
}
export async function verifyP52Feed(page: Page, demo: P52Demo) {
  await page.goto(`/s/${demo.slug}`)
  const card = page.locator(`a[href="/s/${demo.slug}/posts/${demo.postSlug}"]`)
  await expect(card).toHaveCount(1); await expect(card).toContainText(demo.title)
  await assertPhoto(card)
  await card.click(); await expect(page).toHaveURL(`/s/${demo.slug}/posts/${demo.postSlug}`)
  const detailTitle = page.getByRole('heading', { name: demo.title, exact: true })
  await expect(detailTitle).toHaveCount(1); await expect(detailTitle).toBeVisible()
  await assertPhoto(page)
  await page.reload(); await expect(page).toHaveURL(`/s/${demo.slug}/posts/${demo.postSlug}`)
  await expect(detailTitle).toHaveCount(1); await expect(detailTitle).toBeVisible()
  await assertPhoto(page)
}
async function submitP52Comment(page: Page, demo: P52Demo, text: string) {
  await page.getByLabel('Votre commentaire').fill(text)
  const sent = page.waitForResponse(r => r.url().includes(`/api/v1/public/${demo.slug}/social/posts/post/${demo.postId}/comments`) && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Envoyer le commentaire' }).click()
  const response = await sent; expect(response.status()).toBe(201)
  await expect(page.getByText('Il sera visible après modération.')).toBeVisible()
  const payload = await response.json() as { comment: { id: string } }
  return payload.comment.id
}
export async function exerciseP52Social(page: Page, demo: P52Demo): Promise<P52Comments> {
  await page.goto(`/s/${demo.slug}/posts/${demo.postSlug}`)
  await expect(page).toHaveURL(`/s/${demo.slug}/posts/${demo.postSlug}`)
  const like = page.getByTestId(`social-like-post-${demo.postId}`)
  await expect(like).toBeVisible(); await like.click()
  await expect(page.getByRole('button', { name: /Retirer le J'aime/ })).toBeVisible()
  await page.reload(); await expect(page.getByRole('button', { name: /Retirer le J'aime/ })).toBeVisible()
  await like.click(); await page.reload(); await expect(page.getByRole('button', { name: /^J'aime/ })).toBeVisible()
  const comments = { approve: { id: '', text: `Commentaire approuvé ${demo.slug}` }, reject: { id: '', text: `Commentaire rejeté ${demo.slug}` } }
  comments.approve.id = await submitP52Comment(page, demo, comments.approve.text)
  comments.reject.id = await submitP52Comment(page, demo, comments.reject.text)
  await expect(page.getByTestId('social-comment-status')).toHaveCount(2)
  await page.goto(`/s/${demo.slug}/membre/${demo.author.handle}`)
  await expect(page).toHaveURL(`/s/${demo.slug}/membre/${demo.author.handle}`)
  const postCard = page.locator(`a[href="/s/${demo.slug}/posts/${demo.postSlug}"]`)
  await expect(postCard).toHaveCount(1); await expect(postCard).toContainText(demo.title)
  const photo = postCard.locator('img[src*="/api/v1/media/"]')
  await expect(photo).toHaveCount(1); await expect(photo).toBeVisible()
  await expect(photo).toHaveAttribute('src', /\/api\/v1\/media\//)
  await expect.poll(() => photo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const follow = page.getByTestId('social-follow-button')
  await expect(follow).toHaveText(/^Suivre$/); await follow.click()
  await expect(follow).toHaveText(/Abonné·e/); await page.reload(); await expect(follow).toHaveText(/Abonné·e/)
  await follow.click(); await expect(page.getByText('Abonnés : 0', { exact: true })).toBeVisible()
  await page.reload(); await expect(follow).toHaveText(/^Suivre$/)
  return comments
}
