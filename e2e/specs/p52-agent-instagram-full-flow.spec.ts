import { expect, test } from '@playwright/test'
import { registerP52Admin, seedP52Instagram, cleanupP52Instagram } from '../helpers-p52-full-api'
import { exerciseP52Social, loginP52Visitor, verifyP52Feed } from '../helpers-p52-public-ui'
import { assertP53AnonymousFollowing, exerciseP53Following } from '../helpers-p53-following-ui'
import { inspectP52Accounts, moderateP52Comments } from '../helpers-p52-studio-ui'
import { ensureP12AdminSession } from '../helpers-p12-site'
import { observeRuntimeErrors } from '../helpers-p53-runtime-errors'

test.use({ trace: 'off', screenshot: 'off' })

test('P52 provisions through scoped HTTP and verifies the Instagram journey in UI', async ({ browser, page, request }) => {
  test.setTimeout(180_000)
  const email = process.env.P10_ADMIN_EMAIL, password = process.env.P10_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set P10 admin credentials in the local test environment.')
  const adminContext = await browser.newContext({ baseURL: test.info().project.use.baseURL as string })
  const adminPage = await adminContext.newPage()
  const runtimeErrors = observeRuntimeErrors([page, adminPage])
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  let demo: Awaited<ReturnType<typeof seedP52Instagram>> | undefined, complete = false
  let feedReadyMs = 0
  try {
    await registerP52Admin(request)
    demo = await seedP52Instagram(request, suffix)
    await verifyP52Feed(page, demo)
    feedReadyMs = Math.round(performance.now() - demo.startedAt)
    await assertP53AnonymousFollowing(page, request, demo)
    await loginP52Visitor(page, demo)
    await page.goto(`/s/${demo.slug}/posts/${demo.postSlug}`)
    await expect(page).toHaveURL(`/s/${demo.slug}/posts/${demo.postSlug}`)
    const comments = await exerciseP52Social(page, demo)
    await exerciseP53Following(page, demo)
    await ensureP12AdminSession(adminPage, email!, password!)
    await inspectP52Accounts(adminPage, demo)
    await moderateP52Comments(adminPage, demo, comments)
    await page.goto(`/s/${demo.slug}/posts/${demo.postSlug}`)
    await page.reload()
    await expect(page.getByText(comments.approve.text, { exact: true })).toBeVisible()
    await expect(page.getByText(comments.reject.text, { exact: true })).toHaveCount(0)
    runtimeErrors.report()
    expect(runtimeErrors.pageErrorCount()).toBe(0)
    expect(runtimeErrors.expectedHttp401Count()).toBeLessThanOrEqual(1)
    expect(runtimeErrors.unexpectedConsoleErrorCount()).toBe(0)
    console.info(`P53 complete slug=${demo.slug} duration_ms=${feedReadyMs} accounts=3 media=1 posts=3 approved=1 rejected=1 expected_http_401=${runtimeErrors.expectedHttp401Count()}`)
    complete = true
  } finally {
    try { if (demo && !(complete && process.env.P52_RETAIN_DEMO === '1')) await cleanupP52Instagram(request, demo) }
    finally { await adminContext.close() }
  }
})
