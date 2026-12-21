import { expect, test, type Page } from '@playwright/test'
import { divisions, services, technologies } from '../../src/catalog/data'

async function expectPageToReflow(page: Page, description: string) {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const viewport = document.documentElement.clientWidth
          const clipped = [...document.querySelectorAll('main h1, .brand, .header-actions')].filter(
            (element) => {
              const { left, right, width } = element.getBoundingClientRect()
              return (
                width > 0 &&
                (left < -1 || right > viewport + 1 || element.scrollWidth > element.clientWidth + 1)
              )
            },
          )
          return [
            ...(document.documentElement.scrollWidth > viewport + 1 ? ['page overflow'] : []),
            ...clipped.map((element) => element.className || element.tagName),
          ]
        }),
      { message: description },
    )
    .toEqual([])
}

test('homepage, keyboard disclosure and linked division', async ({ page }) => {
  await page.goto('/')
  await expect(
    page.getByRole('heading', { name: /Designing the World.*Coding the Future/i }),
  ).toBeVisible()
  const disclosure = page.getByRole('button', { name: 'Services menu', exact: true })
  await disclosure.focus()
  await page.keyboard.press('Enter')
  await expect(disclosure).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(disclosure).toBeFocused()
  await expect(disclosure).toHaveAttribute('aria-expanded', 'false')
  await page.getByRole('link', { name: /DIV \/ 01.*CIVYAN Engineering/i }).click()
  await expect(page).toHaveURL(/\/divisions\/engineering$/)
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toBeVisible()
})

test('every internal homepage and header service or technology link has a catalog entry', async ({
  page,
}) => {
  await page.goto('/')
  const hrefs = await page
    .locator('a[href^="/services/"], a[href^="/technology/"], a[href^="/divisions/"]')
    .evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute('href')!))
  const allowed = new Set([
    ...divisions.map((item) => `/divisions/${item.slug}`),
    ...services.map((item) => `/services/${item.slug}`),
    ...technologies.map((item) => `/technology/${item.slug}`),
  ])
  expect([...new Set(hrefs)].filter((href) => !allowed.has(href))).toEqual([])
})

test('homepage hero, illustration and controls follow the saved theme', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('.hero')
  const scene = hero.locator('.convergence-scene')
  const terrain = scene.locator('.terrain-face').first()
  const technologyLink = hero.getByRole('link', { name: /Discover Our Technology/ })
  await expect(hero).toHaveCSS('background-color', 'rgb(8, 15, 28)')
  await expect(hero).toHaveCSS('background-image', /radial-gradient/)
  await expect(scene).toBeVisible()
  await expect(technologyLink).toHaveCSS('color', 'rgb(237, 245, 255)')
  const darkTerrain = await terrain.evaluate((face) => getComputedStyle(face).fill)

  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('.v-application')).toHaveClass(/v-theme--light/)
  await expect(hero).toHaveCSS('background-color', 'rgb(245, 248, 252)')
  await expect(technologyLink).toHaveCSS('color', 'rgb(16, 35, 53)')
  await expect(terrain).not.toHaveCSS('fill', darkTerrain)

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(page.locator('.v-application')).toHaveClass(/v-theme--light/)
  await expect(hero).toHaveCSS('background-color', 'rgb(245, 248, 252)')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(hero).toHaveCSS('background-color', 'rgb(245, 248, 252)')
  await expect(technologyLink).toHaveCSS('color', 'rgb(16, 35, 53)')

  await page.getByRole('button', { name: 'Alignment', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Alignment', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByText('The centerline and deck edges', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(hero).toHaveCSS('background-color', 'rgb(8, 15, 28)')
  await expect(terrain).toHaveCSS('fill', darkTerrain)
})

test('supplied CIVYAN branding switches with the theme and loads on narrow screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 640 })
  await page.goto('/')
  const logos = page.locator('.brand img')
  const expectLogos = async (theme: 'light' | 'dark') => {
    await expect(logos).toHaveCount(2)
    for (const logo of await logos.all()) {
      await expect(logo).toHaveAttribute('src', `/civyan-logo-${theme}.png`)
      await expect
        .poll(() => logo.evaluate((image: HTMLImageElement) => image.naturalWidth))
        .toBe(440)
    }
  }
  await expectLogos('dark')
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/civyan-favicon.png')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expectLogos('light')
  const primary = page.getByRole('link', { name: /Explore Our Solutions/ })
  await expect(primary).toHaveCSS('background-color', 'rgb(97, 213, 247)')
  await page.reload()
  await expectLogos('light')
  await expectPageToReflow(page, 'CIVYAN branding at 280px')
})

test('homepage respects reduced motion and puts the scene below the CTA on mobile', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  const scene = page.locator('.scene-frame')
  const cta = page.getByRole('link', { name: /Discover Our Technology/ })
  await expect(scene).toHaveCSS('animation-name', 'none')
  await expect(scene.locator('.road-signal')).toHaveCSS('animation-name', 'none')
  await expect(page.locator('.division-section .division-grid')).toHaveCSS('animation-name', 'none')
  await expect(cta).toBeVisible()
  await expect(scene).toBeVisible()
  const ctaBox = await cta.boundingBox()
  const sceneBox = await scene.boundingBox()
  expect(sceneBox!.y).toBeGreaterThan(ctaBox!.y + ctaBox!.height)
})

test('mobile menu connects to search and shows a software result', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const menu = page.getByRole('button', { name: 'Open navigation' })
  await menu.focus()
  await page.keyboard.press('Enter')
  const nav = page.getByRole('navigation', { name: 'Primary' })
  const firstLink = nav.getByRole('link', { name: 'Home', exact: true })
  await expect(firstLink).toBeFocused()
  await page.keyboard.press('Tab')
  // WebKit can tab directly to the disclosure button, depending on link navigation settings.
  await expect(nav.locator(':focus')).toHaveCount(1)
  await expect(firstLink).not.toBeFocused()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await page.getByRole('link', { name: 'Search', exact: true }).click()
  await page.getByRole('searchbox').fill('SAP')
  await page.getByRole('button', { name: 'Search', exact: true }).click()
  await expect(page.getByRole('heading', { name: /SAP/ }).first()).toBeVisible()
})

test('hero CTA opens the technology directory and its filters open a brief', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /Discover Our Technology/ }).click()
  await expect(page.getByRole('heading', { name: 'Technology ecosystem' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Discipline', exact: true }).selectOption('engineering')
  await expect(page.locator('#catalog-results a[href="/technology/engineering-cad"]')).toBeVisible()
  await expect(page.locator('#catalog-results a[href="/technology/frontend"]')).toHaveCount(0)
  await page.locator('#catalog-results a[href="/technology/engineering-cad"]').click()
  await expect(page).toHaveURL(/\/technology\/engineering-cad$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText(/CAD/)
})

for (const width of [280, 320, 375, 390, 768, 821, 1024, 1101, 1440, 1920, 2560, 3440]) {
  test(`homepage has no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/')
    await expect(page.locator('h1')).toBeVisible()
    await expectPageToReflow(page, `Homepage at ${width}px`)
  })
}

test('catalog, collections, forms and admin reflow on phones, tablets and laptops', async ({
  page,
}) => {
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const route of [
    '/about',
    '/technology',
    '/technology/engineering-cad',
    '/projects',
    '/contact',
    '/legal/privacy',
    '/admin',
  ]) {
    await page.goto(route)
    await expect(page.locator('main h1')).toBeVisible()
    for (const width of [280, 768, 1366]) {
      await page.setViewportSize({ width, height: 768 })
      await expectPageToReflow(page, `${route} at ${width}px`)
    }
  }
})

test('interior page styling follows the active theme across navigation', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 })
  await page.goto('/about')
  const lead = page.locator('.page-lead')
  await expect(lead.locator('.page-signal')).toBeVisible()
  const readBackground = () => lead.evaluate((el) => getComputedStyle(el).backgroundImage)
  const darkBackground = await readBackground()
  expect(darkBackground).toContain('radial-gradient')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect.poll(readBackground).not.toBe(darkBackground)

  await page
    .getByRole('navigation', { name: 'Primary' })
    .getByRole('link', { name: 'Contact' })
    .click()
  await expect(lead.getByRole('heading', { name: 'Contact CIVYAN' })).toBeVisible()
  await expect(lead).toHaveCSS('background-color', 'rgb(245, 248, 252)')
  await expect(page.getByLabel(/Full name/)).toBeVisible()

  await page.setViewportSize({ width: 320, height: 640 })
  await expect(lead.locator('.page-signal')).toBeHidden()
  await expect(lead.locator('.eyebrow')).toBeInViewport()
  const header = await page.locator('.site-header').boundingBox()
  const eyebrow = await lead.locator('.eyebrow').boundingBox()
  expect(eyebrow!.y).toBeGreaterThanOrEqual(header!.y + header!.height)
  await expectPageToReflow(page, 'Contact at 320px in light mode')
})

test('job detail displays structured sections with a responsive application panel', async ({
  page,
}) => {
  await page.route('**/api/v1/careers/example-opening', (route) =>
    route.fulfill({
      json: {
        id: 1,
        title: 'Example opening',
        slug: 'example-opening',
        kind: 'Job opening',
        summary: 'A listing for testing the job detail layout.',
        body: '## Position overview\nHelp build useful systems.\n\n## Key responsibilities\n• Review designs.\n- Document decisions.',
        demo: false,
      },
    }),
  )

  await page.setViewportSize({ width: 1366, height: 900 })
  await page.goto('/careers/example-opening')
  const description = page.getByRole('article', { name: 'Job description' })
  const panel = page.getByRole('complementary', { name: 'Job application' })
  await expect(description.getByRole('heading', { name: 'Key responsibilities' })).toBeVisible()
  await expect(description.getByRole('listitem')).toHaveCount(2)
  await expect(panel.getByRole('link', { name: 'Apply for this role' })).toHaveAttribute(
    'href',
    '/careers/example-opening/apply',
  )
  const desktopBody = await description.boundingBox()
  const desktopPanel = await panel.boundingBox()
  expect(desktopBody!.y).toBeCloseTo(desktopPanel!.y, 0)
  expect(desktopBody!.x + desktopBody!.width).toBeLessThan(desktopPanel!.x)

  await page.setViewportSize({ width: 320, height: 640 })
  await expect(panel).toHaveCSS('position', 'static')
  const mobileBody = await description.boundingBox()
  const mobilePanel = await panel.boundingBox()
  expect(mobilePanel!.y + mobilePanel!.height).toBeLessThan(mobileBody!.y)
  await expectPageToReflow(page, 'Career detail at 320px')
})

test('a long search term wraps on a narrow phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  const keyword = 'a'.repeat(120)
  await page.goto(`/search?q=${keyword}`)
  await expect(page.getByRole('status')).toContainText(keyword)
  await expectPageToReflow(page, 'Search results at 320px')
})

test.describe('touch navigation', () => {
  test.use({ hasTouch: true, viewport: { width: 667, height: 375 } })

  test('the short landscape menu scrolls and resets across layout changes', async ({ page }) => {
    await page.goto('/')
    const collapsedTrigger = page.getByRole('button', { name: 'Open navigation' })
    const nav = page.getByRole('navigation', { name: 'Primary' })
    await collapsedTrigger.tap()
    const servicesMenu = nav.getByRole('button', { name: 'Services menu', exact: true })
    await servicesMenu.tap()
    await expect(servicesMenu).toHaveAttribute('aria-expanded', 'true')

    await page.setViewportSize({ width: 1366, height: 768 })
    await expect(collapsedTrigger).toBeHidden()
    await expect(servicesMenu).toHaveAttribute('aria-expanded', 'false')
    await page.setViewportSize({ width: 667, height: 375 })
    await expect(nav).toBeHidden()
    await collapsedTrigger.tap()
    const bounds = await nav.boundingBox()
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(375)
    expect(await nav.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)
    await nav.getByRole('link', { name: 'Contact', exact: true }).tap()
    await expect(page).toHaveURL(/\/contact$/)
    await expect(nav).toBeHidden()
  })
})
