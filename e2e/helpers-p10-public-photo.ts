import { expect, type Page } from '@playwright/test'

export async function expectPublicPhoto(page: Page, filename: string) {
  const image = page.getByRole('img', { name: filename, exact: true })
  await expect(image).toBeVisible()
  await expect(image).toHaveAttribute('src', /\/api\/v1\/media\//)
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
}
