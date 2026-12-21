import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { divisions, services, technologies } from '../src/catalog/data.ts'
import { pagesContent } from '../src/pages-content.ts'

const dist = fileURLToPath(new URL('../dist-pages/', import.meta.url))
const roots = { projects: 'projects', articles: 'insights', careers: 'careers' } as const
const routes = new Set([
  'about',
  'services',
  'technology',
  'projects',
  'insights',
  'careers',
  'contact',
  'start-a-project',
  'talent-network',
  'newsletter',
  'search',
  'sitemap',
  'maintenance',
  'error',
  ...['privacy', 'terms', 'cookies', 'accessibility', 'disclaimer', 'engineering'].map(
    (slug) => `legal/${slug}`,
  ),
  ...divisions.map(({ slug }) => `divisions/${slug}`),
  ...services.map(({ slug }) => `services/${slug}`),
  ...technologies.map(({ slug }) => `technology/${slug}`),
])

for (const entry of pagesContent) {
  const root = roots[entry.type as keyof typeof roots]
  if (
    !root ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug) ||
    entry.status !== 'published' ||
    entry.demo !== false
  ) {
    throw new Error('Pages content must be explicitly published, non-demo, and have a valid slug.')
  }
  routes.add(`${root}/${entry.slug}`)
  if (root === 'careers') routes.add(`careers/${entry.slug}/apply`)
}

const html = await readFile(join(dist, 'index.html'), 'utf8')
for (const route of routes) {
  await mkdir(join(dist, route), { recursive: true })
  await writeFile(join(dist, route, 'index.html'), html)
}
await writeFile(join(dist, '404.html'), html)
await writeFile(join(dist, '.nojekyll'), '')
console.log(`Prepared ${routes.size} direct-entry routes and the GitHub Pages fallback.`)
