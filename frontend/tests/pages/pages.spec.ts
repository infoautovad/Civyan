import { access, readFile, readdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const dist = new URL('../../dist-pages/', import.meta.url)
const origin = 'https://www.civyan.com'
const production =
  process.env.PAGES_SITE_URL?.replace(/\/+$/, '') === origin &&
  !process.env.PAGES_BASE_PATH?.replace(/\/+$/, '')
const readOutput = (file: string) => readFile(new URL(file, dist), 'utf8')

test('build contains deep links and no operational or demo artifacts', async () => {
  await Promise.all(
    [
      '.nojekyll',
      '404.html',
      'careers/gis-engineer/index.html',
      'divisions/labs/index.html',
      'leadership/index.html',
      'services/drainage/index.html',
      'technology/engineering-cad/index.html',
      'contact/index.html',
    ].map((file) => access(new URL(file, dist))),
  )
  const files = await readdir(dist, { recursive: true })
  expect(files.filter((file) => /(?:admin|IntakeView|\.sqlite|\.db\b|\.pdf)/i.test(file))).toEqual(
    [],
  )
  expect(files.some((file) => file.includes('local-preview-example-role'))).toBe(false)
})

test('only the production sitemap routes are indexable and canonical', async () => {
  const [robots, home] = await Promise.all([readOutput('robots.txt'), readOutput('index.html')])
  if (!production) {
    expect(robots).toContain('Disallow: /')
    expect(home).toContain('content="noindex, nofollow"')
    expect(home).not.toContain('rel="canonical"')
    await expect(readOutput('sitemap.xml')).rejects.toMatchObject({ code: 'ENOENT' })
    return
  }

  expect(robots).toContain('Allow: /')
  expect(robots).toContain(`Sitemap: ${origin}/sitemap.xml`)
  expect(robots).not.toContain('Disallow: /')
  const sitemap = await readOutput('sitemap.xml')
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]!)
  expect(urls).toEqual(
    expect.arrayContaining(
      [
        '/',
        '/services/drainage/',
        '/careers/gis-engineer/',
        '/legal/privacy/',
        '/legal/terms/',
      ].map((path) => `${origin}${path}`),
    ),
  )
  expect(new Set(urls).size).toBe(urls.length)
  await Promise.all(
    urls.map(async (url) => {
      expect(url).toMatch(/^https:\/\/www\.civyan\.com\/(?:[a-z0-9-]+\/)*$/)
      const html = await readOutput(`${new URL(url).pathname.slice(1)}index.html`)
      expect(html).toContain('content="index, follow"')
      expect(html).toContain(`rel="canonical" href="${url}"`)
      expect(html).not.toContain('content="noindex, nofollow"')
    }),
  )
  const excluded = [
    '404.html',
    ...[
      'projects',
      'insights',
      'contact',
      'search',
      'legal/cookies',
      'legal/accessibility',
      'careers/gis-engineer/apply',
    ].map((route) => `${route}/index.html`),
  ]
  await Promise.all(
    excluded.map(async (file) => {
      const html = await readOutput(file)
      expect(html).toContain('content="noindex, nofollow"')
      expect(html).not.toContain('rel="canonical"')
      expect(urls).not.toContain(`${origin}/${file.replace('index.html', '')}`)
    }),
  )
})

test('public policies describe the Pages site and preserve indexing across navigation', async ({
  page,
}) => {
  await page.goto('./legal/privacy/')
  await expect(page.getByRole('heading', { name: 'Privacy Policy', level: 1 })).toBeVisible()
  await expect(
    page.getByText('The public website does not accept form submissions', { exact: false }),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'GitHub Privacy Statement' })).toBeVisible()
  await expect(page.getByText('Draft for qualified legal review.', { exact: false })).toHaveCount(0)
  const robots = page.locator('meta[name="robots"]')
  const canonical = page.locator('link[rel="canonical"]')
  if (production) {
    await expect(robots).toHaveAttribute('content', 'index, follow')
    await expect(canonical).toHaveAttribute('href', `${origin}/legal/privacy/`)
  }

  const legal = page.getByRole('navigation', { name: 'Legal' })
  await legal.getByRole('link', { name: 'Terms' }).click()
  await expect(page.getByRole('heading', { name: 'Terms and Conditions', level: 1 })).toBeVisible()
  await expect(
    page.getByText('A job listing is not an offer of employment.', { exact: false }),
  ).toBeVisible()
  await expect(page.getByText('Draft for qualified legal review.', { exact: false })).toHaveCount(0)
  if (production) await expect(canonical).toHaveAttribute('href', `${origin}/legal/terms/`)

  await legal.getByRole('link', { name: 'Cookies' }).click()
  await expect(page.getByText('Draft for qualified legal review.', { exact: false })).toBeVisible()
  await expect(robots).toHaveAttribute('content', 'noindex, nofollow')
  await expect(canonical).toHaveCount(0)
  await legal.getByRole('link', { name: 'Privacy' }).click()
  await expect(robots).toHaveAttribute(
    'content',
    production ? 'index, follow' : 'noindex, nofollow',
  )
})

for (const width of [390, 1440]) {
  test(`Services menu opens Drainage and CIVYAN Labs at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('./')
    if (width === 390) await page.getByRole('button', { name: 'Open navigation' }).click()
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await expect(nav.getByRole('link', { name: 'Technology', exact: true })).toHaveCount(0)
    await nav.getByRole('button', { name: 'Services menu', exact: true }).click()
    await expect(nav.locator('#deck-services h2')).toHaveText([
      'Engineering',
      'Geospatial',
      'Software',
      'Research',
    ])
    const engineering = page.locator('#deck-services section').filter({
      has: page.getByRole('heading', { name: 'Engineering', exact: true }),
    })
    await engineering.getByRole('link', { name: 'Drainage', exact: true }).click()
    await expect(page).toHaveURL(/\/services\/drainage$/)
    await expect(
      page.getByRole('heading', { name: 'Stormwater and drainage', level: 1 }),
    ).toBeVisible()

    if (width === 390) await page.getByRole('button', { name: 'Open navigation' }).click()
    await nav.getByRole('button', { name: 'Services menu', exact: true }).click()
    const research = nav.locator('#deck-services section').filter({
      has: page.getByRole('heading', { name: 'Research', exact: true }),
    })
    await research.getByRole('link', { name: 'CIVYAN Labs', exact: true }).click()
    await expect(page).toHaveURL(/\/divisions\/labs$/)
    await expect(page.getByRole('heading', { name: 'CIVYAN Labs', level: 1 })).toBeVisible()
  })
}

test('Technology stays accessible from services, the footer, and existing URLs', async ({
  page,
}) => {
  await page.goto('./services/drainage/')
  const methods = page.getByRole('region', { name: 'Tools and methods' })
  await methods.getByRole('link', { name: /Hydrologic and hydraulic modeling/ }).click()
  await expect(page).toHaveURL(/\/technology\/hydrologic-modeling$/)
  await expect(
    page.getByRole('region', { name: 'Related services' }).getByRole('link', {
      name: /Stormwater and drainage/,
    }),
  ).toBeVisible()

  await page.getByRole('contentinfo').getByRole('link', { name: 'Technology directory' }).click()
  await expect(page).toHaveURL(/\/technology$/)
  await expect(page.getByRole('heading', { name: 'Technology ecosystem', level: 1 })).toBeVisible()

  const response = await page.goto('./technology/engineering-cad/')
  expect(response?.status()).toBe(200)
  await expect(
    page.getByRole('heading', { name: 'Civil CAD and model exchange', level: 1 }),
  ).toBeVisible()
})

test('Leadership is available from the responsive navigation and as a direct link', async ({
  page,
}) => {
  for (const width of [390, 1101, 1161, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('./about/')
    if (width === 390) {
      await page.getByRole('button', { name: 'Open navigation' }).click()
    } else {
      const fits = await page.locator('.header-inner').evaluate((header) => {
        const nav = header.querySelector('.primary-nav')!.getBoundingClientRect()
        const actions = header.querySelector('.header-actions')!.getBoundingClientRect()
        return nav.right <= actions.left && actions.right <= header.getBoundingClientRect().right
      })
      expect(fits, `desktop header at ${width}px`).toBe(true)
    }
    await page
      .getByRole('navigation', { name: 'Primary' })
      .getByRole('link', { name: 'Leadership' })
      .click()
    await expect(page.getByRole('heading', { name: 'Leadership', level: 1 })).toBeVisible()
    const portrait = page.getByRole('img', { name: 'Agastya Reddy', exact: true })
    await portrait.scrollIntoViewIfNeeded()
    await expect(portrait).toHaveJSProperty('naturalWidth', 480)
    const bounds = await portrait.boundingBox()
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width)
  }

  const response = await page.goto('./leadership/')
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Agastya Reddy' })).toBeVisible()
  await expect(page.getByText('His role at we45 ended in 2025.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'View LinkedIn profile' })).toHaveAttribute(
    'href',
    'https://www.linkedin.com/in/agastya-reddy-630a0a238/',
  )

  await page.goto('./search/?q=Agastya+Reddy')
  await expect(page.getByRole('main').getByRole('link', { name: /Leadership/ })).toBeVisible()
})

test('the site search fills its container and keeps the submit button easy to tap', async ({
  page,
}) => {
  await page.goto('./search/')
  const search = page.getByRole('search')
  const field = search.getByRole('searchbox', { name: 'Search CIVYAN' })
  const submit = search.getByRole('button', { name: 'Search', exact: true })
  await expect(field).toBeVisible()

  for (const width of [280, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    const [input, button, row] = await Promise.all([
      field.boundingBox(),
      submit.boundingBox(),
      search.locator('.search-controls').boundingBox(),
    ])
    expect(input!.height).toBeGreaterThanOrEqual(54)
    expect(button!.height).toBeGreaterThanOrEqual(54)
    expect(row!.x + row!.width).toBeLessThanOrEqual(width)
    if (width <= 560) {
      expect(input!.width).toBe(row!.width)
      expect(button!.width).toBe(row!.width)
      expect(button!.y).toBeGreaterThan(input!.y + input!.height)
    } else {
      expect(input!.width).toBeGreaterThan(row!.width * 0.75)
      expect(button!.y).toBe(input!.y)
    }
  }
})

test('Pages runs without API requests and supports direct links, search and theme assets', async ({
  page,
}) => {
  const apiRequests: string[] = []
  await page.route('**/api/**', (route) => {
    apiRequests.push(route.request().url())
    return route.abort()
  })
  const job = await page.goto('./careers/gis-engineer/')
  expect(job?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'GIS Engineer', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Key responsibilities' })).toBeVisible()
  await expect(page.getByText('Online applications are not accepted on this site.')).toBeVisible()

  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect
    .poll(() =>
      page.locator('.site-header .brand img').evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBe(440)

  await page.getByRole('link', { name: 'Search', exact: true }).click()
  await page.getByRole('searchbox').fill('GIS Engineer')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByRole('link', { name: /GIS Engineer/ })).toBeVisible()

  await page.goto('./contact/')
  await expect(
    page.getByRole('heading', { name: 'Online submissions are unavailable' }),
  ).toBeVisible()
  await expect(page.locator('form')).toHaveCount(0)
  await page.goto('./admin')
  await expect(page.getByRole('heading', { name: /Alignment Not Found/ })).toBeVisible()
  expect(apiRequests).toEqual([])
})
