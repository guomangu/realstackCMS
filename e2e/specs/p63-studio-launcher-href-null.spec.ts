import { expect, test } from '@playwright/test'
import { loginFirstE2EUser, withSiteGuFixture } from '../helpers-sitegu-fixture'
import { openStudioFeature } from '../helpers-feature-site'

const launcherTargets = [
  { label: 'Statistiques', route: 'analytics', heading: 'Statistiques' },
  { label: 'Commerce', route: 'commerce', heading: 'Commerce' },
]

test.setTimeout(180_000)
test('launcher navigates to representative routes that were hidden from tabs', async ({ page }) => {
  await withSiteGuFixture(async slug => {
    await loginFirstE2EUser(page)

    await test.step('redirect the site root to its dashboard', async () => {
      await page.goto(`/studio/${slug}`)
      await expect(page).toHaveURL(url => url.pathname === `/studio/${slug}/dashboard`)
      await expect(page.getByRole('main').getByRole('heading', { name: 'Tableau de bord', exact: true })).toBeVisible()
    })

    for (const target of launcherTargets) {
      await test.step(`open ${target.route} from the Studio launcher`, async () => {
        await openStudioFeature(page, slug, target.label, target.route)
        const main = page.getByRole('main')
        await expect(main).toBeVisible()
        await expect(main.getByRole('heading', { name: target.heading, level: 1, exact: true })).toBeVisible()
        await expect(main.getByRole('heading', { name: 'Entrées', exact: true })).toHaveCount(0)
      })
    }
  })
})

test('dynamic plugin slot deep link renders its explicit empty state', async ({ page }) => {
  await withSiteGuFixture(async slug => {
    await loginFirstE2EUser(page)
    const route = `/studio/${slug}/plugin/p63-test-slot`
    await page.goto(route)
    await expect(page).toHaveURL(url => url.pathname === route)
    const main = page.getByRole('main')
    await expect(main).toBeVisible()
    await expect(main.getByRole('heading', { name: 'Extension', level: 1 })).toBeVisible()
    await expect(main.getByText('Slot introuvable', { exact: true })).toBeVisible()
    await expect(main.getByRole('heading', { name: 'Entrées', exact: true })).toHaveCount(0)
  })
})
