import { createPinia } from 'pinia'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from '../../src/api'
import { readTheme } from '../../src/preferences'
import { divisions, services, technologies } from '../../src/catalog/data'
import { usePreferencesStore } from '../../src/stores/preferences'

afterEach(() => vi.unstubAllGlobals())

describe('local preview foundation', () => {
  it('uses the dark theme when no valid preference is available', () => {
    expect(readTheme({ getItem: () => 'light' })).toBe('light')
    expect(readTheme({ getItem: () => 'unsupported' })).toBe('dark')
    expect(
      readTheme({
        getItem: () => {
          throw new Error('disabled')
        },
      }),
    ).toBe('dark')
  })

  it('initializes the Pinia theme from local storage and persists user changes', () => {
    let saved = 'light'
    const setItem = vi.fn((_key: string, value: string) => {
      saved = value
    })
    vi.stubGlobal('window', { localStorage: { getItem: () => saved, setItem } })

    const store = usePreferencesStore(createPinia())
    expect(store.theme).toBe('light')
    store.toggleTheme()
    expect(store.theme).toBe('dark')
    expect(setItem).toHaveBeenCalledWith('civyan.theme', 'dark')
    expect(usePreferencesStore(createPinia()).theme).toBe('dark')
  })

  it('still changes theme in memory when local storage is unavailable', () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new Error('Storage disabled')
      },
    })

    const store = usePreferencesStore(createPinia())
    expect(store.theme).toBe('dark')
    store.toggleTheme()
    expect(store.theme).toBe('light')
  })

  it('uses same-origin credentials without setting multipart boundaries', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"reference":"CV-TEST"}'))
    vi.stubGlobal('fetch', fetch)
    const data = new FormData()
    data.set('name', 'Test')
    expect(await api('/contact', { method: 'POST', body: data })).toEqual({ reference: 'CV-TEST' })
    const [url, options] = fetch.mock.calls[0]!
    expect(url).toBe('/api/v1/contact')
    expect(options.credentials).toBe('same-origin')
    expect(options.headers.has('Content-Type')).toBe(false)
  })

  it('provides a usable message when server validation returns field errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('{"detail":[{"msg":"invalid"}]}', { status: 422 })),
    )
    await expect(api('/contact')).rejects.toMatchObject({
      status: 422,
      message: 'Check the submitted fields and try again.',
    } satisfies Partial<ApiError>)
  })

  it('has unique routable slugs and independent engineering and software briefs', () => {
    for (const list of [divisions, services, technologies]) {
      expect(new Set(list.map((item) => item.slug)).size).toBe(list.length)
      expect(list.every((item) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug))).toBe(true)
    }
    expect(
      services.filter((item) => item.division === 'engineering').length,
    ).toBeGreaterThanOrEqual(5)
    expect(services.filter((item) => item.division === 'software').length).toBeGreaterThanOrEqual(
      18,
    )
    expect(
      services.every((item) => divisions.some((division) => division.slug === item.division)),
    ).toBe(true)
  })
})
