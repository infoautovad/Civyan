<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { ApiError } from '../api'
import CareerDescription from '../components/CareerDescription.vue'
import PageLead from '../components/PageLead.vue'
import { publishedEntry, publishedList, type Collection } from '../published'
import { updateMetadata } from '../router'

type Entry = Awaited<ReturnType<typeof publishedEntry>>
const staticPages = import.meta.env.MODE === 'pages'
const route = useRoute()
const configs = {
  projects: {
    heading: 'Projects and concepts.',
    label: 'Projects',
    path: '/projects',
    description:
      'Explore illustrative studies and published project profiles. Concept, research and verified client work are labeled separately.',
    cta: 'Read project',
    diagram: 'Project studies',
    motif: 'terrain',
    tone: 'teal',
  },
  articles: {
    heading: 'Engineering. Software. Insights.',
    label: 'Insights',
    path: '/insights',
    description:
      'Technical perspectives on infrastructure, geospatial data and independently useful software.',
    cta: 'Read insight',
    diagram: 'Technical perspectives',
    motif: 'layers',
    tone: undefined,
  },
  careers: {
    heading: 'Build What Comes Next.',
    label: 'Careers',
    path: '/careers',
    description:
      'CIVYAN aims to bring together civil engineers, GIS professionals, software developers, security specialists, enterprise consultants and researchers.',
    cta: 'View role',
    diagram: 'Careers',
    motif: 'signal',
    tone: 'violet',
  },
} as const
const collection = computed(() => route.meta.collection as Collection)
const config = computed(() => configs[collection.value] ?? configs.projects)
const slug = computed(() => (typeof route.params.slug === 'string' ? route.params.slug : ''))
const entry = ref<Entry>()
const entries = ref<Entry[]>([])
const query = ref('')
const category = ref('')
const division = ref('')
const kind = ref('')
const loading = ref(false)
const error = ref('')
const missing = ref(false)
const retry = ref(0)
const shareStatus = ref('')
const fields = (key: 'kind' | 'division' | 'category') =>
  [...new Set(entries.value.map((item) => item[key]).filter(Boolean))].sort()
const matches = computed(() => {
  const q = query.value.trim().toLowerCase()
  return entries.value.filter(
    (item) =>
      (!q || [item.title, item.summary, item.category].join(' ').toLowerCase().includes(q)) &&
      (!category.value || item.category === category.value) &&
      (!division.value || item.division === division.value) &&
      (!kind.value || item.kind === kind.value),
  )
})
watch(
  [collection, slug, retry],
  async ([group, id], _before, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    entry.value = undefined
    entries.value = []
    error.value = ''
    missing.value = false
    shareStatus.value = ''
    query.value = ''
    category.value = ''
    division.value = ''
    kind.value = ''
    try {
      if (id) {
        const row = await publishedEntry(group, id, controller.signal)
        if (controller.signal.aborted) return
        entry.value = row
        updateMetadata(row.title, row.summary)
      } else {
        const response = await publishedList(group, controller.signal)
        if (!controller.signal.aborted) entries.value = response
      }
    } catch (e) {
      if (controller.signal.aborted) return
      missing.value = e instanceof ApiError && e.status === 404
      if (!missing.value)
        error.value = staticPages
          ? 'This catalog is unavailable. Please retry.'
          : 'This catalog is unavailable. Check that the local backend is running, then retry.'
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  },
  { immediate: true },
)

async function copyLink() {
  try {
    await navigator.clipboard.writeText(location.href)
    shareStatus.value = 'Link copied.'
  } catch {
    shareStatus.value = 'Could not copy the link. You can copy the URL from the address bar.'
  }
}
</script>

<template>
  <div class="interior" :data-tone="config.tone">
    <PageLead
      :eyebrow="`${entry?.kind || config.label}${entry?.demo ? ' / LOCAL DEMONSTRATION' : ''}`"
      :title="entry?.title || (missing ? 'Alignment Not Found' : config.heading)"
      :summary="entry?.summary || config.description"
      :diagram="config.diagram"
      :motif="config.motif"
    >
      <template #breadcrumb>
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Home</RouterLink><span aria-hidden="true">/</span
          ><RouterLink v-if="slug" :to="config.path">{{ config.label }}</RouterLink
          ><span v-else aria-current="page">{{ config.label }}</span
          ><template v-if="entry"
            ><span aria-hidden="true">/</span
            ><span aria-current="page">{{ entry.title }}</span></template
          >
        </nav>
      </template>
    </PageLead>
    <section class="interior-section shell">
      <p v-if="loading" role="status" class="muted">Loading {{ config.label.toLowerCase() }}…</p>
      <div v-else-if="error" class="content-panel">
        <p role="alert">{{ error }}</p>
        <button class="button button-outline" @click="retry++">Retry</button>
      </div>
      <div v-else-if="missing" class="content-panel">
        <p class="muted">This entry is unavailable or has not been published.</p>
        <RouterLink :to="config.path" class="text-link">Back to {{ config.label }} ↗</RouterLink>
      </div>
      <div v-else-if="entry && collection === 'careers'" class="career-layout">
        <aside class="content-panel career-actions" aria-label="Job application">
          <h2>Application</h2>
          <p v-if="staticPages" class="muted">Online applications are not accepted on this site.</p>
          <RouterLink v-else class="button" :to="`${config.path}/${entry.slug}/apply`">
            {{ entry.demo ? 'Try the demo application' : 'Apply for this role' }}
            <span aria-hidden="true">↗</span>
          </RouterLink>
          <button type="button" class="button button-outline" @click="copyLink">
            Copy page link
          </button>
          <p role="status" class="muted">{{ shareStatus }}</p>
        </aside>
        <article class="content-panel career-body" aria-label="Job description">
          <p v-if="entry.demo" class="reading-note">
            This entry is demonstration content for the local preview. It is not a confirmed
            vacancy.
          </p>
          <CareerDescription :body="entry.body" />
        </article>
      </div>
      <article v-else-if="entry" class="readable content-panel reading-panel">
        <p v-if="entry.demo" class="reading-note">
          This entry is demonstration content for the local preview. It is not a confirmed
          engagement, publication or vacancy.
        </p>
        <p
          v-for="(paragraph, i) in entry.body.split(/\n\s*\n/)"
          :key="i"
          style="white-space: pre-line"
        >
          {{ paragraph }}
        </p>
        <div class="actions">
          <RouterLink v-if="collection === 'projects'" class="button" to="/start-a-project"
            >Discuss a similar requirement ↗</RouterLink
          >
          <button type="button" class="button button-outline" @click="copyLink">
            Copy page link
          </button>
        </div>
        <p role="status" class="muted">{{ shareStatus }}</p>
      </article>
      <template v-else>
        <template v-if="entries.length">
          <div class="filter-row">
            <label
              >Search {{ config.label.toLowerCase() }}<input v-model="query" type="search"
            /></label>
            <label v-if="fields('category').length"
              >Category<select v-model="category">
                <option value="">All categories</option>
                <option v-for="item in fields('category')" :key="item">{{ item }}</option>
              </select></label
            >
            <label v-if="fields('division').length"
              >Division<select v-model="division">
                <option value="">All divisions</option>
                <option v-for="item in fields('division')" :key="item">{{ item }}</option>
              </select></label
            >
            <label v-if="fields('kind').length"
              >Type<select v-model="kind">
                <option value="">All types</option>
                <option v-for="item in fields('kind')" :key="item">{{ item }}</option>
              </select></label
            >
          </div>
          <p v-if="!matches.length" role="status" class="muted content-panel">
            No matching entries. Clear a filter to broaden your search.
          </p>
          <div v-else class="content-grid">
            <RouterLink
              v-for="item in matches"
              :key="item.id"
              class="content-panel collection-card"
              :to="`${config.path}/${item.slug}`"
            >
              <span class="eyebrow"
                >{{ item.kind || item.category
                }}<template v-if="item.demo"> / Local demo</template></span
              >
              <h3>{{ item.title }}</h3>
              <p class="muted">{{ item.summary }}</p>
              <span class="text-link">{{ config.cta }} ↗</span>
            </RouterLink>
          </div>
        </template>
        <div v-else class="content-panel">
          <p>No published {{ config.label.toLowerCase() }} to display.</p>
          <p v-if="collection === 'careers'" class="muted">
            No open positions are currently listed. You can register your interest below.
          </p>
        </div>
        <div v-if="collection === 'careers'" class="actions">
          <RouterLink class="button" to="/talent-network">Join Our Talent Network ↗</RouterLink>
        </div>
        <div v-if="collection === 'articles'" class="actions">
          <RouterLink class="button button-outline" to="/newsletter"
            >Register for newsletter updates ↗</RouterLink
          >
        </div>
      </template>
    </section>
  </div>
</template>

<style scoped>
.career-layout {
  display: grid;
  grid-template-areas: 'description application';
  grid-template-columns: minmax(0, 1fr) minmax(14rem, 0.4fr);
  gap: clamp(14px, 3vw, 36px);
  align-items: start;
  max-width: 72rem;
  margin-inline: auto;
}
.career-body {
  grid-area: description;
}
.career-body .reading-note {
  margin-bottom: 1.15rem;
}
.career-actions {
  grid-area: application;
  position: sticky;
  top: 96px;
  display: grid;
  gap: 0.7rem;
  padding: clamp(1rem, 2.4vw, 1.65rem);
}
.career-actions h2 {
  font-size: 1.35rem;
  margin-bottom: 0.25rem;
}
@media (max-width: 760px) {
  .career-layout {
    grid-template-areas: 'application' 'description';
    grid-template-columns: minmax(0, 1fr);
  }
  .career-actions {
    position: static;
  }
}
</style>
