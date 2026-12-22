import { divisions, services, technologies } from './catalog/data.ts'
import { pagesContent } from './pages-content.ts'
import { publicPolicies } from './site-policies.ts'

export const canonicalOrigin = 'https://www.civyan.com'
const collectionPaths = { projects: 'projects', articles: 'insights', careers: 'careers' }

export const indexablePages = new Map<string, { title: string; summary: string }>([
  [
    '',
    {
      title: 'Designing the World. Coding the Future.',
      summary:
        'CIVYAN connects civil engineering, geospatial intelligence and advanced software development.',
    },
  ],
  [
    'about',
    {
      title: 'About CIVYAN',
      summary: 'Learn how CIVYAN brings engineering and software together.',
    },
  ],
  [
    'leadership',
    {
      title: 'Leadership',
      summary: 'Meet Agastya Reddy and explore his cloud security background.',
    },
  ],
  [
    'services',
    {
      title: 'Services',
      summary: 'Explore engineering, geospatial and software services from CIVYAN.',
    },
  ],
  [
    'technology',
    {
      title: 'Technology ecosystem',
      summary: 'Explore the tools, standards and methods behind CIVYAN services.',
    },
  ],
  ['careers', { title: 'Careers', summary: 'Explore career opportunities at CIVYAN.' }],
  [
    'legal/privacy',
    {
      title: publicPolicies.privacy.title,
      summary: 'How the public CIVYAN website handles information, browser storage and hosting.',
    },
  ],
  [
    'legal/terms',
    {
      title: publicPolicies.terms.title,
      summary: 'Terms for using the public CIVYAN website and its content.',
    },
  ],
])

for (const [prefix, entries] of [
  ['divisions', divisions],
  ['services', services],
  ['technology', technologies],
] as const) {
  for (const { slug, title, summary } of entries) {
    indexablePages.set(`${prefix}/${slug}`, {
      title: slug === 'labs' ? 'CIVYAN Labs' : title,
      summary,
    })
  }
}

for (const entry of pagesContent) {
  const root = collectionPaths[entry.type as keyof typeof collectionPaths]
  if (
    !root ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.slug) ||
    entry.status !== 'published' ||
    entry.demo !== false
  ) {
    throw new Error('Pages content must be explicitly published, non-demo, and have a valid slug.')
  }
  indexablePages.set(`${root}/${entry.slug}`, { title: entry.title, summary: entry.summary })
  if (root === 'projects') {
    indexablePages.set(root, {
      title: 'Projects',
      summary: 'Browse published CIVYAN projects and concepts.',
    })
  } else if (root === 'insights') {
    indexablePages.set(root, {
      title: 'Insights',
      summary: 'Read CIVYAN perspectives on engineering, geospatial technology and software.',
    })
  }
}

export function canonicalUrl(route: string) {
  return `${canonicalOrigin}/${route ? `${route}/` : ''}`
}
