import { afterEach, expect, spyOn, test } from 'bun:test'
import worker from '../worker/index.ts'

const fetchSpy = spyOn(globalThis, 'fetch')
afterEach(() => fetchSpy.mockReset())

test('starts the workflow on main with the token', async () => {
  fetchSpy.mockResolvedValue(new Response(null, { status: 204 }))
  await worker.scheduled(null, { GITHUB_TOKEN: 'abc' })

  expect(fetchSpy).toHaveBeenCalledTimes(1)
  const [url, init] = fetchSpy.mock.calls[0]!
  expect(String(url)).toEndWith('/actions/workflows/morning-briefing.yml/dispatches')
  expect(init?.method).toBe('POST')
  expect(new Headers(init?.headers).get('authorization')).toBe('Bearer abc')
  expect(init?.body).toBe('{"ref":"main"}')
})

test('fails when GitHub refuses the request', async () => {
  fetchSpy.mockResolvedValue(new Response('Bad credentials', { status: 401 }))
  await expect(worker.scheduled(null, { GITHUB_TOKEN: 'expired' })).rejects.toThrow('401: Bad credentials')
})
