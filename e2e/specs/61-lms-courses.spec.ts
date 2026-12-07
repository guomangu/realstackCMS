import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('LMS courses enroll learners and track completed lesson and quiz progress', async ({ request, page }) => {
  const slug = `lms-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'LMS E2E' }) })).status()).toBe(201)
    const courseResponse = await apiFetch(`/api/v1/admin/sites/${slug}/courses`, { method: 'POST', body: JSON.stringify({ title: 'E2E Course', slug: 'e2e-course', status: 'published' }) })
    expect(courseResponse.ok).toBeTruthy(); const course = await courseResponse.json()
    const lessonResponse = await apiFetch(`/api/v1/admin/sites/${slug}/courses/${course.id}/lessons`, { method: 'POST', body: JSON.stringify({ title: 'Lesson One', content: 'Learn', quiz: { questions: [{ question: 'Ready?', options: ['Yes'], answer: 0 }] } }) })
    expect(lessonResponse.ok).toBeTruthy(); const lesson = await lessonResponse.json()
    const enrollment = await request.post(`${API}/api/v1/render/${slug}/courses/${course.id}/enroll`, { data: { email: 'learner@example.test' } })
    expect([200, 201]).toContain(enrollment.status()); const learner = await enrollment.json()
    const completed = await request.post(`${API}/api/v1/render/${slug}/courses/${course.id}/lessons/${lesson.id}/complete`, { data: { token: learner.token, quizAnswers: [0] } })
    expect(completed.ok).toBeTruthy(); const progress = await completed.json()
    expect(progress.progress ?? progress.progressPct).toBe(100)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/courses`); await expect(page.getByText(/course|lesson/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
