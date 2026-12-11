import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useCmsQuery } from '../src/cms/hooks/use-cms-query'

describe('useCmsQuery cache policy', () => {
  afterEach(() => localStorage.clear())

  it('keeps private Studio responses in memory instead of persistent storage', async () => {
    const response = { email: 'admin@example.test', scopes: ['admin'] }
    const fetcher = vi.fn().mockResolvedValue(response)
    const { result } = renderHook(() => useCmsQuery(fetcher, 'auth:session-policy'))

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0))
    })

    expect(result.current.data).toEqual(response)
    expect(localStorage.length).toBe(0)
  })
})
