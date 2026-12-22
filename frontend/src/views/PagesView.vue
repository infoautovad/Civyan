<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { divisions, services, technologies } from '../catalog/data'
import PageLead from '../components/PageLead.vue'
import { publishedList } from '../published'
import { publicPolicies } from '../site-policies'

const route = useRoute(),
  router = useRouter()
const legal = {
  privacy: {
    title: 'Privacy Policy',
    paragraphs: [
      'This local preview is for testing. Use fictitious contact details and sample attachments. A submitted form can store the information entered, the consent choice and an operational reference in the local database. Where enabled, private attachments are available only to authorized staff.',
      'Contact and project information supports replying to requests. Recruitment data supports evaluating applications or recording future interest. Newsletter and talent forms record voluntary opt-ins; no mailing system or external analytics are enabled in this preview.',
      'Before publication, identify the controller and privacy contact, applicable legal bases, final retention periods, access and deletion processes, service providers, cross-border transfers and jurisdiction-specific rights. No legal compliance determination is made here.',
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    paragraphs: [
      'This local preview describes proposed capabilities and illustrative work. No website description, consultation request or automated receipt constitutes a service agreement, offer of employment or professional engagement.',
      'A future project requires a separately agreed scope, deliverables, data handling obligations, approvals and applicable terms. Approved ownership, terms of use, jurisdiction and limitations must be confirmed before publication.',
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    paragraphs: [
      'The local preview stores a theme preference in local storage when you select a theme. Administrator sign-in uses a session cookie to keep authorized access active. These are functional purposes; the preview has no advertising or analytics trackers.',
      'Before using optional tracking, document the provider, duration and purpose. Where consent is required, optional tracking must remain disabled until a visitor agrees and can change that choice.',
    ],
  },
  accessibility: {
    title: 'Accessibility Statement',
    paragraphs: [
      'CIVYAN aims to make the public website usable with a keyboard, assistive technology and reduced-motion preferences. The local preview does not represent a verified WCAG conformance claim.',
      'Before publication, record the assessed scope, known exceptions, assistive technology and device results and an approved accessibility contact route.',
    ],
  },
  disclaimer: {
    title: 'Website Disclaimer',
    paragraphs: [
      'Examples are illustrations unless explicitly labeled as verified client work. Tool names identify potential technologies and do not imply partnerships, certifications or endorsements.',
      'The information is introductory and should not be relied on as engineering, security or other professional advice.',
    ],
  },
  engineering: {
    title: 'Engineering and Technology Disclaimer',
    paragraphs: [
      'Regulated engineering work is subject to applicable professional licensing, jurisdictional requirements and qualified professional oversight. Website visualizations are conceptual and are not for design, construction or regulatory submissions.',
      'Security testing requires explicit authorization and an agreed scope. AI use requires evaluation, data protection, monitoring and human oversight as appropriate. Proposed capabilities depend on the verified requirements and qualified resources for each engagement.',
    ],
  },
} as const
const publicPolicy = computed(() => {
  const slug = route.params.slug
  return import.meta.env.MODE === 'pages' && (slug === 'privacy' || slug === 'terms')
    ? publicPolicies[slug]
    : undefined
})
const legalPage = computed(() => legal[route.params.slug as keyof typeof legal])
const eyebrow = computed(() => {
  if (route.name !== 'legal') return 'CIVYAN / FIELD NOTES'
  return publicPolicy.value ? 'CIVYAN / WEBSITE POLICIES' : 'LOCAL PREVIEW / REVIEW DRAFT'
})
const links = [
  ['/', 'Home'],
  ['/about', 'About'],
  ['/leadership', 'Leadership', 'Meet Agastya Reddy and explore his background in cloud security.'],
  ['/services', 'Services'],
  ['/technology', 'Technology'],
  ['/projects', 'Projects'],
  ['/insights', 'Insights'],
  ['/careers', 'Careers'],
  ['/contact', 'Contact'],
  ['/start-a-project', 'Start a Project'],
  ['/talent-network', 'Talent network'],
  ['/newsletter', 'Newsletter'],
] as const
const staticResults = computed(() => [
  ...links.map(([href, title, summary = '']) => ({ href, title, summary })),
  ...divisions.map((item) => ({
    href: `/divisions/${item.slug}`,
    title: item.title,
    summary: item.summary,
  })),
  ...services.map((item) => ({
    href: `/services/${item.slug}`,
    title: item.title,
    summary: item.summary,
  })),
  ...technologies.map((item) => ({
    href: `/technology/${item.slug}`,
    title: item.title,
    summary: item.summary,
  })),
])
type SearchItem = { href: string; title: string; summary: string }
const keywords = computed(() =>
  typeof route.query.q === 'string' ? route.query.q.trim().slice(0, 120) : '',
)
const search = ref('')
const remote = ref<SearchItem[]>([])
const incomplete = ref(false)
const searching = ref(false)
const matches = computed(() => {
  const terms = keywords.value.toLowerCase().split(/\s+/).filter(Boolean)
  return terms.length
    ? [...staticResults.value, ...remote.value].filter((item) =>
        terms.every((term) => `${item.title} ${item.summary}`.toLowerCase().includes(term)),
      )
    : []
})
watch(
  [() => route.name, keywords],
  async ([name, query], _before, onCleanup) => {
    if (name !== 'search') return
    search.value = query
    remote.value = []
    incomplete.value = false
    searching.value = false
    if (!query) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    searching.value = true
    const pairs = [
      ['projects', 'projects'],
      ['articles', 'insights'],
      ['careers', 'careers'],
    ] as const
    const results = await Promise.allSettled(
      pairs.map(async ([group, root]) => {
        const entries = await publishedList(group, controller.signal)
        return entries.map((item) => ({ ...item, href: `/${root}/${item.slug}` }))
      }),
    )
    if (controller.signal.aborted) return
    remote.value = results.flatMap((result) => (result.status === 'fulfilled' ? result.value : []))
    incomplete.value = results.some((result) => result.status === 'rejected')
    searching.value = false
  },
  { immediate: true },
)
const title = computed(() => {
  if (route.name === 'legal') {
    return publicPolicy.value?.title ?? legalPage.value?.title ?? '404 — Alignment Not Found'
  }
  if (route.name === 'not-found') return '404 — Alignment Not Found'
  if (route.name === 'about') return 'One company. Two worlds.'
  if (route.name === 'maintenance') return 'Maintenance in progress.'
  if (route.name === 'error') return '500 — Signal Interrupted.'
  return String(route.meta.title ?? '')
})
</script>

<template>
  <div class="interior" :data-tone="route.name === 'about' ? 'teal' : undefined">
    <PageLead
      :eyebrow="eyebrow"
      :title="title"
      :diagram="route.name === 'about' ? 'Physical × Digital' : String(route.meta.title)"
      :motif="route.name === 'about' ? 'terrain' : route.name === 'legal' ? 'layers' : 'signal'"
    >
      <template #breadcrumb>
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Home</RouterLink><span aria-hidden="true">/</span
          ><span aria-current="page">{{ route.name === 'legal' ? title : route.meta.title }}</span>
        </nav>
      </template>
      <p v-if="route.name === 'about'">
        CIVYAN combines engineering for the physical world and software for the systems that power
        it.
      </p>
      <div v-if="route.name === 'about'" class="actions">
        <RouterLink class="button button-outline" to="/leadership">Explore Leadership</RouterLink>
      </div>
    </PageLead>
    <section class="interior-section shell">
      <template v-if="route.name === 'about'">
        <div class="content-grid about-principles">
          <article class="content-panel">
            <h2>Mission</h2>
            <p>
              To transform the way infrastructure is designed and businesses operate by integrating
              engineering expertise, intelligent software, geospatial technologies and innovative
              digital solutions.
            </p>
          </article>
          <article class="content-panel">
            <h2>Vision</h2>
            <p>
              To become a globally recognized engineering and technology organization that bridges
              the physical and digital worlds, shaping smarter infrastructure and developing
              intelligent technologies for future generations.
            </p>
          </article>
          <article class="content-panel">
            <h2>How we think about the work</h2>
            <p>
              Engineering begins by checking the real constraints: survey inputs, affected
              communities, design criteria and environmental conditions. Software starts with user
              needs, clear contracts, testable behavior and responsible operations. Labs tests the
              assumptions that connect these ways of working.
            </p>
          </article>
          <article class="content-panel">
            <h2>Conceptual evolution</h2>
            <p>
              Traditional Engineering → Digital Engineering → Computational Engineering →
              Intelligent Engineering
            </p>
            <p>
              Traditional Software → Cloud Computing → Connected Enterprises → Intelligent Digital
              Systems
            </p>
          </article>
          <article class="content-panel">
            <h2>Core values</h2>
            <p>
              Innovation, integrity, engineering excellence, technical precision, sustainability,
              collaboration, continuous learning, accountability, intelligent problem-solving and
              long-term impact.
            </p>
          </article>
          <article class="content-panel">
            <h2>Future direction</h2>
            <p>
              Bring together the next generation of engineering and technology practitioners,
              strengthen each discipline independently, and explore shared methods for data-driven
              design and automation.
            </p>
          </article>
        </div>
        <div class="actions">
          <RouterLink
            v-for="item in divisions"
            :key="item.slug"
            class="button button-outline"
            :to="`/divisions/${item.slug}`"
            >{{ item.title }} ↗</RouterLink
          >
        </div>
      </template>
      <template v-else-if="route.name === 'search'">
        <form
          class="filter-row search-form"
          role="search"
          @submit.prevent="router.push({ name: 'search', query: { q: search.trim() } })"
        >
          <label for="site-search">Search CIVYAN</label>
          <div class="search-controls">
            <input
              id="site-search"
              v-model="search"
              type="search"
              maxlength="120"
              placeholder="Try transportation or SAP"
            />
            <button class="button" type="submit">Search</button>
          </div>
        </form>
        <p v-if="searching" class="muted" role="status">Searching published content…</p>
        <p v-else-if="keywords" class="muted search-status" role="status">
          {{ matches.length }} result(s) for “{{ keywords }}”.
        </p>
        <p v-if="incomplete" class="muted">
          Some published collections are unavailable. Core site pages are still searchable.
        </p>
        <div class="content-grid">
          <RouterLink
            v-for="item in matches"
            :key="item.href"
            class="content-panel collection-card"
            :to="item.href"
            ><h3>{{ item.title }}</h3>
            <p v-if="item.summary" class="muted">{{ item.summary }}</p>
            <span class="text-link">Open page ↗</span></RouterLink
          >
        </div>
      </template>
      <template v-else-if="route.name === 'sitemap'">
        <div class="content-grid">
          <div class="content-panel">
            <h3>Main pages</h3>
            <ul>
              <li v-for="[href, label] in links" :key="href">
                <RouterLink class="text-link" :to="href">{{ label }}</RouterLink>
              </li>
            </ul>
          </div>
          <div class="content-panel">
            <h3>Services</h3>
            <ul>
              <li v-for="item in services" :key="item.slug">
                <RouterLink class="text-link" :to="`/services/${item.slug}`">{{
                  item.title
                }}</RouterLink>
              </li>
            </ul>
          </div>
          <div class="content-panel">
            <h3>Policies and notices</h3>
            <ul>
              <li v-for="(item, id) in legal" :key="id">
                <RouterLink class="text-link" :to="`/legal/${id}`">{{ item.title }}</RouterLink>
              </li>
            </ul>
          </div>
        </div>
      </template>
      <article
        v-else-if="route.name === 'legal' && publicPolicy"
        class="readable content-panel reading-panel"
      >
        <template v-for="section in publicPolicy.sections" :key="section.heading">
          <h2>{{ section.heading }}</h2>
          <p>{{ section.text }}</p>
        </template>
        <p v-if="route.params.slug === 'privacy'">
          See the
          <a
            class="text-link"
            href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement"
            >GitHub Privacy Statement</a
          >
          for details about its data practices.
        </p>
      </article>
      <div
        v-else-if="route.name === 'legal' && legalPage"
        class="readable content-panel reading-panel"
      >
        <p class="reading-note">
          Draft for qualified legal review. Not approved for public launch.
        </p>
        <p v-for="paragraph in legalPage.paragraphs" :key="paragraph">{{ paragraph }}</p>
      </div>
      <div v-else class="content-panel reading-panel">
        <p class="muted">
          {{
            route.name === 'maintenance'
              ? 'Please return later or go back to the homepage.'
              : route.name === 'error'
                ? 'The page could not complete its request. Try again from the homepage.'
                : 'Even the best-engineered paths can take an unexpected turn.'
          }}
        </p>
        <div class="actions">
          <RouterLink to="/" class="button">Return Home ↗</RouterLink
          ><RouterLink to="/services" class="button button-outline">Explore Services</RouterLink
          ><RouterLink to="/search" class="button button-outline">Search</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.search-form {
  display: grid;
  gap: 8px;
}
.search-form label {
  font-weight: 650;
}
.search-controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 10px;
}
.search-controls input,
.search-controls button {
  min-height: 54px;
  font-size: 1rem;
  padding-inline: 16px;
}
.search-controls input {
  min-width: 0;
  width: 100%;
}
.search-controls button {
  padding-inline: 24px;
}
@media (max-width: 560px) {
  .search-controls {
    grid-template-columns: minmax(0, 1fr);
  }
}
.search-status {
  overflow-wrap: anywhere;
}
.about-principles {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: clamp(12px, 2vw, 22px);
}
.about-principles h2 {
  margin-bottom: 12px;
  font-size: clamp(1.25rem, 2vw, 1.65rem);
}
.about-principles p {
  color: var(--muted);
}
.about-principles p + p {
  margin-top: 8px;
}
</style>
