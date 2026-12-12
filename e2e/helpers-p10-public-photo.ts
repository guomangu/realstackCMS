import { expect, type Page } from '@playwright/test'

export async function expectPublicPhoto(page: Page, _filename: string) {
  const image = page.locator('img[src*="/api/v1/media/"]').first()
  await expect(image).toBeVisible()
  await expect(image).toHaveAttribute('src', /\/api\/v1\/media\//)
  await expect.poll(() => image.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
}
