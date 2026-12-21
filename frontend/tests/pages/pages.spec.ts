import { access, readdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

test('build contains deep links and no operational or demo artifacts', async () => {
  const dist = new URL('../../dist-pages/', import.meta.url)
  await Promise.all(
    [
      '.nojekyll',
      '404.html',
      'careers/gis-engineer/index.html',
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
