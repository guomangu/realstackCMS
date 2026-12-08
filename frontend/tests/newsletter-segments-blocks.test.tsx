import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEmailCampaign } from '../src/cms/api/cms-emails-client'
import { createCampaign } from '../src/cms/api/cms-crm-client'

afterEach(() => vi.unstubAllGlobals())
const ok = () => Promise.resolve(new Response('{"id":"campaign-1"}', { status: 201 }))

describe('newsletter block builder and audience segments', () => {
  it('saves email content as ordered reusable blocks', async () => {
    const fetchMock = vi.fn().mockImplementation(ok)
    vi.stubGlobal('fetch', fetchMock)
    const create = createEmailCampaign as unknown as (site: string, input: unknown) => Promise<unknown>
    const payload = { name: 'Monthly update', subject: 'News', blocks: [{ type: 'heading', text: 'Hello' }, { type: 'button', text: 'Read more', url: '/news' }] }
    await create('demo', payload)
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ blocks: payload.blocks })
  })
  it('persists audience criteria with the CRM campaign segment', async () => {
    const fetchMock = vi.fn().mockImplementation(ok)
    vi.stubGlobal('fetch', fetchMock)
    const create = createCampaign as unknown as (site: string, input: unknown) => Promise<unknown>
    const segment = { tags: ['weekly', 'fr'], status: 'subscribed' }
    await create('demo', { name: 'French weekly', subject: 'News', content: 'Hello', segment })
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ segment })
  })
})
