import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pagesContent } from '../src/pages-content.ts'
import { canonicalOrigin, canonicalUrl, indexablePages } from '../src/pages-seo.ts'

const dist = fileURLToPath(new URL('../dist-pages/', import.meta.url))
const production =
  process.env.PAGES_SITE_URL?.replace(/\/+$/, '') === canonicalOrigin &&
  !process.env.PAGES_BASE_PATH?.replace(/\/+$/, '')

const routes = new Set([
  ...indexablePages.keys(),
  'projects',
  'insights',
  'contact',
  'start-a-project',
  'talent-network',
  'newsletter',
  'search',
  'sitemap',
  'maintenance',
  'error',
  ...['cookies', 'accessibility', 'disclaimer', 'engineering'].map((slug) => `legal/${slug}`),
  ...pagesContent
    .filter(({ type }) => type === 'careers')
    .map(({ slug }) => `careers/${slug}/apply`),
])

function escapeMarkup(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function renderPage(template: string, route?: string) {
  const page = route === undefined ? undefined : indexablePages.get(route)
  let html = production ? template.replace('<html ', '<html data-pages-indexing="" ') : template
  if (!page || route === undefined) return html

  const title = escapeMarkup(`CIVYAN — ${page.title}`)
  const summary = escapeMarkup(page.summary)
  html = html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(
      /(<meta\s+name="description"\s+content=")[^"]*"/,
      (_, prefix) => `${prefix}${summary}"`,
    )
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*"/, (_, prefix) => `${prefix}${title}"`)
    .replace(
      /(<meta\s+property="og:description"\s+content=")[^"]*"/,
      (_, prefix) => `${prefix}${summary}"`,
    )
  return production
    ? html.replace(
        '<meta name="robots" content="noindex, nofollow" />',
        () =>
          `<meta name="robots" content="index, follow" />\n    <link rel="canonical" href="${escapeMarkup(canonicalUrl(route))}" />`,
      )
    : html
}

const template = await readFile(join(dist, 'index.html'), 'utf8')
for (const route of routes) {
  await mkdir(join(dist, route), { recursive: true })
  await writeFile(join(dist, route, 'index.html'), renderPage(template, route))
}
await writeFile(join(dist, '404.html'), renderPage(template))

if (production) {
  const urls = [...indexablePages.keys()].map(
    (route) => `  <url><loc>${escapeMarkup(canonicalUrl(route))}</loc></url>`,
  )
  await writeFile(
    join(dist, 'sitemap.xml'),
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      '</urlset>',
      '',
    ].join('\n'),
  )
  await writeFile(
    join(dist, 'robots.txt'),
    `User-agent: *\nAllow: /\nSitemap: ${canonicalOrigin}/sitemap.xml\n`,
  )
}
await writeFile(join(dist, '.nojekyll'), '')
console.log(
  `Prepared ${routes.size} page routes and the GitHub Pages fallback. Indexing: ${production ? 'enabled' : 'disabled'}.`,
)
