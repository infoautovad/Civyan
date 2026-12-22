import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import HomeView from './views/HomeView.vue'

const catalog = () => import('./catalog/CatalogView.vue')
const collection = () => import('./views/CollectionView.vue')
const studio = () => import('./views/PagesView.vue')
const intake =
  import.meta.env.MODE === 'pages'
    ? () => import('./operations/PagesIntake.vue')
    : () => import('./operations/IntakeView.vue')

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: HomeView,
    meta: { title: 'Designing the World. Coding the Future.' },
  },
  { path: '/about', name: 'about', component: studio, meta: { title: 'About CIVYAN' } },
  {
    path: '/leadership',
    name: 'leadership',
    component: () => import('./views/LeadershipView.vue'),
    meta: { title: 'Leadership' },
  },
  { path: '/services', name: 'services', component: catalog, meta: { title: 'Services' } },
  { path: '/services/:slug', name: 'service', component: catalog, meta: { title: 'Service' } },
  { path: '/divisions/labs', name: 'labs', component: catalog, meta: { title: 'CIVYAN Labs' } },
  { path: '/divisions/:slug', name: 'division', component: catalog, meta: { title: 'Division' } },
  {
    path: '/technology',
    name: 'technology',
    component: catalog,
    meta: { title: 'Technology ecosystem' },
  },
  {
    path: '/technology/:slug',
    name: 'technology-detail',
    component: catalog,
    meta: { title: 'Technology brief' },
  },
  {
    path: '/projects',
    name: 'projects',
    component: collection,
    meta: { title: 'Projects', collection: 'projects' },
  },
  {
    path: '/projects/:slug',
    name: 'project',
    component: collection,
    meta: { title: 'Project', collection: 'projects' },
  },
  {
    path: '/insights',
    name: 'insights',
    component: collection,
    meta: { title: 'Insights', collection: 'articles' },
  },
  {
    path: '/insights/:slug',
    name: 'article',
    component: collection,
    meta: { title: 'Insight', collection: 'articles' },
  },
  {
    path: '/careers',
    name: 'careers',
    component: collection,
    meta: { title: 'Careers', collection: 'careers' },
  },
  {
    path: '/careers/:slug',
    name: 'job',
    component: collection,
    meta: { title: 'Role', collection: 'careers' },
  },
  {
    path: '/careers/:slug/apply',
    name: 'job-application',
    component: intake,
    meta: { title: 'Apply' },
  },
  { path: '/contact', name: 'contact', component: intake, meta: { title: 'Contact' } },
  {
    path: '/start-a-project',
    name: 'project-inquiry',
    component: intake,
    meta: { title: 'Start a Project' },
  },
  { path: '/talent-network', name: 'talent', component: intake, meta: { title: 'Talent network' } },
  { path: '/newsletter', name: 'newsletter', component: intake, meta: { title: 'Newsletter' } },
  { path: '/search', name: 'search', component: studio, meta: { title: 'Search' } },
  { path: '/sitemap', name: 'sitemap', component: studio, meta: { title: 'Site map' } },
  { path: '/maintenance', name: 'maintenance', component: studio, meta: { title: 'Maintenance' } },
  { path: '/error', name: 'error', component: studio, meta: { title: 'System error' } },
  { path: '/legal/:slug', name: 'legal', component: studio, meta: { title: 'Legal' } },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: studio,
    meta: { title: 'Alignment not found' },
  },
]

if (import.meta.env.MODE !== 'pages') {
  routes.push({
    path: '/admin',
    name: 'admin',
    component: () => import('./operations/AdminView.vue'),
    meta: { title: 'Administration', admin: true },
  })
}

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, _from, saved) {
    if (saved) return saved
    return to.hash ? { el: to.hash, top: 100 } : { top: 0 }
  },
})

export function updateMetadata(
  title: string,
  description = 'CIVYAN connects civil engineering, geospatial intelligence and advanced software development.',
) {
  const fullTitle = `CIVYAN — ${title}`
  document.title = fullTitle
  for (const [selector, value] of [
    ['meta[name="description"]', description],
    ['meta[property="og:title"]', fullTitle],
    ['meta[property="og:description"]', description],
  ] as const) {
    document.querySelector(selector)?.setAttribute('content', value)
  }
}

router.afterEach(async (to) => {
  updateMetadata(String(to.meta.title ?? 'Designing the World. Coding the Future.'))
  if (
    import.meta.env.MODE === 'pages' &&
    document.documentElement.hasAttribute('data-pages-indexing')
  ) {
    const { canonicalUrl, indexablePages } = await import('./pages-seo')
    if (router.currentRoute.value !== to) return
    const key = to.path.replace(/^\/|\/$/g, '')
    const page = indexablePages.get(key)
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute('content', page ? 'index, follow' : 'noindex, nofollow')
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    if (page) {
      const link = canonical ?? document.createElement('link')
      link.rel = 'canonical'
      link.href = canonicalUrl(key)
      if (!canonical) document.head.append(link)
      updateMetadata(page.title, page.summary)
      return
    }
    canonical?.remove()
  }
  if (!['service', 'division', 'technology-detail'].includes(String(to.name))) return
  const { divisions, services, technologies } = await import('./catalog/data')
  if (router.currentRoute.value.path !== to.path) return
  const entries =
    to.name === 'service' ? services : to.name === 'division' ? divisions : technologies
  const entry = entries.find((item) => item.slug === to.params.slug)
  if (entry) updateMetadata(entry.title, entry.summary)
})
