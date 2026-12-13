import { expect, type Page } from '@playwright/test'
import type { P52Demo } from './helpers-p52-full-api'
import type { P52Comments } from './helpers-p52-public-ui'

export async function inspectP52Accounts(page: Page, demo: P52Demo) {
  const loaded = page.waitForResponse(r => r.url().includes(`/api/v1/admin/sites/${demo.slug}/end-users`) && r.request().method() === 'GET')
  await page.goto(`/studio/${demo.slug}/end-users`)
  expect((await loaded).status()).toBe(200)
  const rows = page.getByTestId(/^end-user-row-/)
  await expect(rows).toHaveCount(3)
  for (const user of [demo.author, demo.otherAuthor, demo.visitor]) {
    const row = page.getByTestId(`end-user-row-${user.id}`)
    await expect(row).toContainText(user.email)
  }
}

export async function moderateP52Comments(page: Page, demo: P52Demo, comments: P52Comments) {
  await page.goto(`/studio/${demo.slug}/social`)
  const approved = page.getByTestId(`social-comment-row-${comments.approve.id}`)
  await expect(approved).toContainText(comments.approve.text)
  const approveResponse = page.waitForResponse(r => r.url().endsWith(`/social/comments/${comments.approve.id}`) && r.request().method() === 'PATCH')
  await page.getByTestId(`social-comment-approve-${comments.approve.id}`).click()
  expect((await approveResponse).status()).toBe(200)
  await expect(page.getByText('Commentaire approuvé et publié.')).toBeVisible()
  await expect(approved).toHaveCount(0)
  const rejected = page.getByTestId(`social-comment-row-${comments.reject.id}`)
  await expect(rejected).toContainText(comments.reject.text)
  const rejectResponse = page.waitForResponse(r => r.url().endsWith(`/social/comments/${comments.reject.id}`) && r.request().method() === 'PATCH')
  await page.getByTestId(`social-comment-reject-${comments.reject.id}`).click()
  expect((await rejectResponse).status()).toBe(200)
  await expect(page.getByText('Commentaire rejeté.')).toBeVisible()
  await expect(rejected).toHaveCount(0)
}
