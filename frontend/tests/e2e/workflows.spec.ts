import { expect, test, type Page } from '@playwright/test'

async function enterContact(page: Page, address: string) {
  await page.getByLabel(/Full name/).fill('Local Test')
  await page.getByLabel(/Email address/).fill(address)
}

async function consentAndSubmit(page: Page, submit: string) {
  await page.getByRole('checkbox', { name: /I consent/ }).check()
  await page.getByRole('button', { name: submit, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Submission received' })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('CIV-')
}

test('contact stores a submission and project intake follows division selection', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('/contact')
  await enterContact(page, `contact-${browserName}@example.com`)
  await page.getByLabel(/Message/).fill('Synthetic contact workflow test.')
  await consentAndSubmit(page, 'Send message')
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('/start-a-project')
  await enterContact(page, `project-${browserName}@example.com`)
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByRole('combobox', { name: 'Division', exact: true }).selectOption('engineering')
  const service = page.getByRole('combobox', { name: 'Service', exact: true })
  await expect(service.locator('option[value="transportation-engineering"]')).toHaveCount(1)
  await expect(service.locator('option[value="web-development"]')).toHaveCount(0)
  await service.selectOption('transportation-engineering')
  await page.getByLabel(/Message/).fill('Synthetic project scope for the local preview.')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Review and consent' })).toBeVisible()
  await consentAndSubmit(page, 'Send project inquiry')
})

function sampleResume() {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((body, index) => {
    const offset = pdf.length
    pdf += `${index + 1} 0 obj\n${body}\nendobj\n`
    return offset
  })
  const xref = pdf.length
  pdf += `xref\n0 4\n0000000000 65535 f \n${offsets.map((n) => `${String(n).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return {
    name: 'synthetic-resume.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from(pdf, 'ascii'),
  }
}

test('a demo job accepts a private PDF and the talent network accepts consent', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/careers/local-preview-example-role')
  await page.getByRole('link', { name: /Try the demo application/ }).click()
  await enterContact(page, `application-${browserName}@example.com`)
  await page.getByLabel(/Relevant experience/).fill('Synthetic experience for a browser test.')
  await page.getByLabel('Resume (optional)').setInputFiles(sampleResume())
  await consentAndSubmit(page, 'Submit application')
  await page.goto('/talent-network')
  await enterContact(page, `talent-${browserName}@example.com`)
  await consentAndSubmit(page, 'Join talent network')
})

async function signIn(page: Page, role: 'admin' | 'editor') {
  await page.goto('/admin')
  await page.getByLabel('Email address').fill(`${role}@example.com`)
  await page.getByLabel('Password').fill(process.env.CIVYAN_E2E_PASSWORD!)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Overview', exact: true })).toBeVisible()
}

test('admin can publish a draft; editor is denied private inquiries', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page, 'admin')
  await page.getByRole('button', { name: 'Content', exact: true }).click()
  await page.getByRole('button', { name: 'New content', exact: true }).click()
  const slug = `browser-concept-${browserName}`
  const title = `Browser concept (${browserName})`
  await page.getByLabel(/Title \(required\)/).fill(title)
  await page.getByLabel(/Slug \(required\)/).fill(slug)
  await page.getByLabel(/Summary/).fill('An illustrative browser-test record.')
  await page.getByLabel(/Body/).fill('Only created in the disposable SQLite test database.')
  await page.getByRole('checkbox', { name: 'Mark as demo content' }).check()
  await page.getByRole('button', { name: /save.*draft/i }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible()
  expect((await page.request.get(`/api/v1/projects/${slug}`)).status()).toBe(404)
  await page.getByRole('button', { name: `Edit ${title}` }).click()
  await page.getByLabel('Publication status').selectOption('published')
  await page.getByRole('button', { name: /publish/i }).click()
  await expect
    .poll(async () => (await page.request.get(`/api/v1/projects/${slug}`)).status())
    .toBe(200)
  await page.getByRole('button', { name: 'Sign out', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Staff sign-in' })).toBeVisible()
  expect((await page.request.get('/api/v1/auth/me')).status()).toBe(401)
  await signIn(page, 'editor')
  await expect(page.getByRole('button', { name: 'Submissions', exact: true })).toHaveCount(0)
  expect((await page.request.get('/api/v1/admin/submissions')).status()).toBe(403)
})
