<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import PageLead from '../components/PageLead.vue'
import CatalogWorkflow from './CatalogWorkflow.vue'
import {
  divisions,
  researchTopics,
  services,
  technologies,
  type ServiceDivision,
  type Workflow,
} from './data'

const route = useRoute()
const commercialDivisions = divisions.filter((division) => division.slug !== 'labs')
const divisionTitle = (slug: string) =>
  divisions.find((division) => division.slug === slug)?.title ?? ''
const slug = computed(() => (typeof route.params.slug === 'string' ? route.params.slug : ''))
const indexKind = computed(() =>
  route.name === 'services' || route.name === 'technology' ? route.name : null,
)
const isTechnologyIndex = computed(() => indexKind.value === 'technology')
const isLabs = computed(
  () => route.name === 'labs' || (route.name === 'division' && slug.value === 'labs'),
)

const selectedService = computed(() =>
  route.name === 'service' ? services.find((service) => service.slug === slug.value) : undefined,
)
const selectedTechnology = computed(() =>
  route.name === 'technology-detail'
    ? technologies.find((technology) => technology.slug === slug.value)
    : undefined,
)
const selectedDivision = computed(() => {
  const divisionSlug = isLabs.value
    ? 'labs'
    : route.name === 'division'
      ? slug.value
      : (selectedService.value?.division ?? selectedTechnology.value?.division)
  return divisions.find((division) => division.slug === divisionSlug)
})
const brief = computed(
  () => selectedService.value ?? selectedTechnology.value ?? selectedDivision.value,
)
const divisionServices = computed(() =>
  services.filter((service) => service.division === selectedDivision.value?.slug),
)
const relatedTechnologies = computed(() => {
  if (selectedService.value) {
    const slugs = selectedService.value.technologySlugs
    return slugs.flatMap((technologySlug) =>
      technologies.filter((technology) => technology.slug === technologySlug),
    )
  }
  return technologies.filter((technology) => technology.division === selectedDivision.value?.slug)
})
const technologyServices = computed(() => {
  const technology = selectedTechnology.value
  if (!technology) return []
  const matches = services.filter((service) => service.technologySlugs.includes(technology.slug))
  return [
    ...matches.filter((service) => service.division === technology.division),
    ...matches.filter((service) => service.division !== technology.division),
  ]
})
const projectLink = computed(() => {
  const technologyService = technologyServices.value.find(
    (service) => service.division === selectedTechnology.value?.division,
  )
  const service = selectedService.value ?? technologyService
  return {
    path: '/start-a-project',
    query: {
      division: selectedDivision.value?.slug,
      ...(service ? { service: service.slug } : {}),
    },
  }
})

const search = ref('')
const searchField = ref<HTMLInputElement>()
const divisionFilter = ref<ServiceDivision | ''>('')
watch(
  [indexKind, () => route.query.division],
  ([kind, query], previous) => {
    if (kind !== previous?.[0]) search.value = ''
    divisionFilter.value =
      query === 'engineering' || query === 'geospatial' || query === 'software' ? query : ''
  },
  { immediate: true },
)

const indexEntries = computed(() => (isTechnologyIndex.value ? technologies : services))
const filteredEntries = computed(() => {
  const terms = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  return indexEntries.value.filter((entry) => {
    if (divisionFilter.value && entry.division !== divisionFilter.value) return false
    const searchable = [entry.title, entry.summary, ...entry.capabilities, ...entry.tools]
      .join(' ')
      .toLowerCase()
    const words = searchable.split(/[^\p{L}\p{N}]+/u)
    return terms.every((term) =>
      term.length < 4 ? words.includes(term) : searchable.includes(term),
    )
  })
})
const resultLabel = computed(() => {
  const count = filteredEntries.value.length
  const noun = isTechnologyIndex.value ? 'technology brief' : 'service'
  return `${count} ${count === 1 ? noun : `${noun}s`}`
})
const serviceIndexWorkflow: Workflow = [
  'Choose a discipline',
  'Compare proposed scopes',
  'Bring a defined need to the inquiry',
]
const technologyIndexWorkflow: Workflow = [
  'Filter by discipline or tool',
  'Read an illustrative workflow',
  'Find services that could apply it',
]

function clearFilters() {
  divisionFilter.value = ''
  search.value = ''
  searchField.value?.focus()
}
</script>

<template>
  <div
    class="catalog interior"
    :data-tone="
      selectedDivision?.slug === 'labs' || selectedDivision?.slug === 'software'
        ? 'violet'
        : selectedDivision?.slug === 'geospatial' || isTechnologyIndex
          ? 'teal'
          : undefined
    "
  >
    <template v-if="indexKind">
      <header class="catalog-hero">
        <div class="shell catalog-split">
          <div class="catalog-copy">
            <p class="eyebrow">
              {{ isTechnologyIndex ? 'CIVYAN / TECHNOLOGY MATRIX' : 'CIVYAN / CAPABILITY CATALOG' }}
            </p>
            <h1>{{ isTechnologyIndex ? 'Technology ecosystem' : 'Services' }}</h1>
            <p class="catalog-lede" v-if="isTechnologyIndex">
              Explore the tools, standards and patterns behind physical and digital systems. Each
              brief shows where a technology is useful and what to verify before choosing it.
            </p>
            <p class="catalog-lede" v-else>
              Explore civil engineering, geospatial and software scopes. Choose the discipline that
              fits your work or combine them where the problem calls for it.
            </p>
            <p class="catalog-note muted" v-if="isTechnologyIndex">
              Named technologies are examples, not claims of partnership, endorsement or
              certification.
            </p>
            <p class="catalog-note muted" v-else>
              These are proposed offerings. Regulated engineering is subject to applicable
              licensing; cybersecurity work requires explicit authorization.
            </p>
          </div>
          <CatalogWorkflow
            :discipline="isTechnologyIndex ? 'software' : 'catalog'"
            :label="isTechnologyIndex ? 'Read the matrix' : 'Explore a scope'"
            :steps="isTechnologyIndex ? technologyIndexWorkflow : serviceIndexWorkflow"
          />
        </div>
      </header>

      <section
        v-if="!isTechnologyIndex"
        class="section catalog-block"
        aria-labelledby="catalog-divisions"
      >
        <div class="shell">
          <p class="eyebrow">01 / DISCIPLINES</p>
          <h2 id="catalog-divisions">CIVYAN divisions</h2>
          <ul class="catalog-grid division-grid" role="list">
            <li v-for="division in divisions" :key="division.slug">
              <RouterLink
                class="catalog-card"
                :data-tone="
                  division.slug === 'geospatial'
                    ? 'teal'
                    : division.slug === 'labs' || division.slug === 'software'
                      ? 'violet'
                      : undefined
                "
                :to="`/divisions/${division.slug}`"
              >
                <span class="eyebrow"
                  >{{ division.number }} /
                  {{ division.slug === 'labs' ? 'RESEARCH ONLY' : 'PROPOSED SERVICES' }}</span
                >
                <h3>{{ division.title }} <span aria-hidden="true">↗</span></h3>
                <p class="muted">{{ division.summary }}</p>
              </RouterLink>
            </li>
          </ul>
        </div>
      </section>

      <section class="section catalog-block" aria-labelledby="catalog-directory">
        <div class="shell">
          <p class="eyebrow">{{ isTechnologyIndex ? '01 / TECHNOLOGY' : '02 / SERVICES' }}</p>
          <h2 id="catalog-directory">
            {{ isTechnologyIndex ? 'Technology matrix' : 'Find a service' }}
          </h2>
          <form
            class="catalog-filters"
            role="search"
            :aria-label="isTechnologyIndex ? 'Filter technology briefs' : 'Filter services'"
            @submit.prevent
          >
            <label for="catalog-search">
              <span>{{ isTechnologyIndex ? 'Search technologies' : 'Search services' }}</span>
              <input
                id="catalog-search"
                ref="searchField"
                v-model="search"
                type="search"
                aria-controls="catalog-results"
              />
            </label>
            <label for="catalog-discipline">
              <span>Discipline</span>
              <select
                id="catalog-discipline"
                v-model="divisionFilter"
                aria-controls="catalog-results"
              >
                <option value="">All disciplines</option>
                <option
                  v-for="division in commercialDivisions"
                  :key="division.slug"
                  :value="division.slug"
                >
                  {{ division.title }}
                </option>
              </select>
            </label>
            <button
              type="button"
              class="button button-outline"
              :disabled="!search && !divisionFilter"
              @click="clearFilters"
            >
              Clear filters
            </button>
          </form>
          <p class="catalog-count muted" role="status" aria-atomic="true">{{ resultLabel }}</p>
          <div id="catalog-results">
            <ul v-if="filteredEntries.length" class="catalog-grid" role="list">
              <li v-for="entry in filteredEntries" :key="entry.slug">
                <RouterLink
                  class="catalog-card"
                  :to="`/${isTechnologyIndex ? 'technology' : 'services'}/${entry.slug}`"
                >
                  <span class="eyebrow">{{ divisionTitle(entry.division) }}</span>
                  <h3>{{ entry.title }} <span aria-hidden="true">↗</span></h3>
                  <p class="muted">{{ entry.summary }}</p>
                </RouterLink>
              </li>
            </ul>
            <p v-else class="catalog-empty">
              No entries match those filters. Try a different keyword or discipline.
            </p>
          </div>
        </div>
      </section>
    </template>

    <template v-else-if="selectedDivision && brief">
      <header class="catalog-hero" :key="route.path">
        <div class="shell">
          <nav class="catalog-crumb" aria-label="Catalog breadcrumb">
            <RouterLink :to="selectedTechnology ? '/technology' : '/services'">{{
              selectedTechnology ? 'Technology' : 'Services'
            }}</RouterLink>
            <template v-if="selectedService">
              <span aria-hidden="true">/</span>
              <RouterLink :to="`/divisions/${selectedDivision.slug}`">{{
                selectedDivision.title
              }}</RouterLink>
            </template>
            <span aria-hidden="true">/</span><span aria-current="page">{{ brief.title }}</span>
          </nav>
          <div class="catalog-split">
            <div class="catalog-copy">
              <p class="eyebrow">
                {{ selectedDivision.number }} /
                {{
                  isLabs
                    ? 'RESEARCH ONLY'
                    : selectedTechnology
                      ? `${selectedDivision.title} TECHNOLOGY`
                      : selectedService
                        ? `${selectedDivision.title} SERVICE`
                        : 'CIVYAN DIVISION'
                }}
              </p>
              <h1>{{ isLabs ? 'CIVYAN Labs' : brief.title }}</h1>
              <p class="catalog-lede">{{ brief.summary }}</p>
              <p class="catalog-note muted">
                <template v-if="isLabs"
                  >Research directions only. These are not commercial offerings, completed client
                  projects or product announcements.</template
                >
                <template v-else-if="selectedTechnology"
                  >Illustrative technology brief. Names are examples, not claims of partnership,
                  endorsement or certification.</template
                >
                <template v-else
                  >Proposed offering. Scope, prerequisites and availability are confirmed for each
                  engagement.</template
                >
                <template v-if="selectedDivision.slug === 'engineering'">
                  Regulated engineering is subject to applicable licensing and agreed sign-off
                  responsibilities.</template
                >
                <template
                  v-if="
                    selectedService?.slug === 'cybersecurity' ||
                    selectedTechnology?.slug === 'security-controls' ||
                    (!selectedService &&
                      !selectedTechnology &&
                      selectedDivision.slug === 'software')
                  "
                >
                  Cybersecurity work requires prior written authorization and a defined defensive
                  scope.</template
                >
              </p>
              <RouterLink v-if="!isLabs" class="button" :to="projectLink"
                >Start a project <span aria-hidden="true">↗</span></RouterLink
              >
            </div>
            <CatalogWorkflow
              :discipline="selectedDivision.slug"
              :label="
                isLabs
                  ? 'Research method'
                  : selectedTechnology
                    ? 'Illustrative workflow'
                    : 'Proposed approach'
              "
              :steps="brief.approach"
            />
          </div>
        </div>
      </header>

      <section class="section catalog-block" aria-labelledby="catalog-need">
        <div class="shell catalog-split">
          <div class="catalog-copy">
            <p class="eyebrow">01 / CONTEXT</p>
            <h2 id="catalog-need">{{ isLabs ? 'Why research it' : 'The need' }}</h2>
            <p class="catalog-lede">{{ brief.need }}</p>
          </div>
          <div class="catalog-sheet">
            <h3>{{ isLabs ? 'Research areas' : 'Capabilities' }}</h3>
            <ul class="catalog-capabilities">
              <li v-for="capability in brief.capabilities" :key="capability">{{ capability }}</li>
            </ul>
            <h3>{{ isLabs ? 'Research methods and tools' : 'Example tools and artifacts' }}</h3>
            <ul class="catalog-tags" role="list">
              <li v-for="tool in brief.tools" :key="tool">{{ tool }}</li>
            </ul>
          </div>
        </div>
      </section>

      <section class="section catalog-block" aria-labelledby="catalog-related">
        <div class="shell">
          <p class="eyebrow">02 / {{ isLabs ? 'RESEARCH QUESTIONS' : 'CONNECTED SCOPES' }}</p>
          <h2 id="catalog-related">
            {{
              isLabs
                ? 'What Labs could investigate'
                : selectedTechnology
                  ? 'Related services'
                  : selectedService
                    ? 'Related technologies'
                    : 'Proposed services'
            }}
          </h2>
          <ul v-if="isLabs" class="catalog-grid" role="list">
            <li v-for="topic in researchTopics" :key="topic.slug">
              <article class="catalog-card">
                <span class="eyebrow">CONCEPT STUDY</span>
                <h3>{{ topic.title }}</h3>
                <p>{{ topic.question }}</p>
                <p class="muted">{{ topic.evidence }}</p>
                <RouterLink :to="`/technology/${topic.slug}`"
                  >Read the technology brief <span aria-hidden="true">↗</span></RouterLink
                >
              </article>
            </li>
          </ul>
          <ul v-else-if="selectedService" class="catalog-grid" role="list">
            <li v-for="technology in relatedTechnologies" :key="technology.slug">
              <RouterLink class="catalog-card" :to="`/technology/${technology.slug}`">
                <span class="eyebrow">{{ divisionTitle(technology.division) }}</span>
                <h3>{{ technology.title }} <span aria-hidden="true">↗</span></h3>
                <p class="muted">{{ technology.summary }}</p>
              </RouterLink>
            </li>
          </ul>
          <ul v-else class="catalog-grid" role="list">
            <li
              v-for="service in selectedTechnology ? technologyServices : divisionServices"
              :key="service.slug"
            >
              <RouterLink class="catalog-card" :to="`/services/${service.slug}`">
                <span class="eyebrow">{{ divisionTitle(service.division) }}</span>
                <h3>{{ service.title }} <span aria-hidden="true">↗</span></h3>
                <p class="muted">{{ service.summary }}</p>
              </RouterLink>
            </li>
          </ul>
          <RouterLink
            v-if="!isLabs && !selectedTechnology"
            class="catalog-next button button-outline"
            :to="{ path: '/technology', query: { division: selectedDivision.slug } }"
            >Browse {{ selectedDivision.title.toLowerCase() }} technologies
            <span aria-hidden="true">↗</span></RouterLink
          >
        </div>
      </section>

      <section
        class="section catalog-block"
        aria-labelledby="catalog-questions"
        :key="`questions-${route.path}`"
      >
        <div class="shell catalog-split">
          <div>
            <p class="eyebrow">03 / QUESTIONS</p>
            <h2 id="catalog-questions">Frequently asked questions</h2>
          </div>
          <div class="catalog-faq">
            <details v-for="question in brief.faqs" :key="question.question">
              <summary>{{ question.question }}</summary>
              <p class="muted">{{ question.answer }}</p>
            </details>
          </div>
        </div>
      </section>

      <section v-if="!isLabs" class="section catalog-block" aria-labelledby="catalog-project">
        <div class="shell">
          <div class="catalog-cta">
            <div>
              <p class="eyebrow">04 / PROJECT INQUIRY</p>
              <h2 id="catalog-project">What do you need to solve?</h2>
              <p class="muted">
                Share the current situation, your constraints and what a useful outcome would look
                like.
              </p>
            </div>
            <RouterLink class="button" :to="projectLink"
              >Start a project <span aria-hidden="true">↗</span></RouterLink
            >
          </div>
        </div>
      </section>
    </template>

    <PageLead
      v-else
      title="Catalog entry not found"
      eyebrow="CIVYAN / CATALOG"
      summary="This address does not match a public catalog entry."
      diagram="Catalog"
    >
      <div class="actions">
        <RouterLink
          class="button"
          :to="route.name === 'technology-detail' ? '/technology' : '/services'"
          >Back to {{ route.name === 'technology-detail' ? 'technology' : 'services' }}</RouterLink
        >
      </div>
    </PageLead>
  </div>
</template>

<style scoped>
.catalog {
  color: var(--ink);
  overflow-wrap: anywhere;
}
.catalog-split {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  gap: clamp(1.75rem, 5vw, 5rem);
  align-items: start;
}
.catalog-copy {
  max-width: 46rem;
}
.catalog h1 {
  margin: 0.4rem 0 1.1rem;
  font-size: clamp(2.6rem, 6vw, 5.2rem);
  line-height: 1.02;
  letter-spacing: -0.055em;
}
.catalog h2 {
  margin: 0.4rem 0 1.2rem;
  font-size: clamp(1.6rem, 3.8vw, 3rem);
  line-height: 1.1;
  letter-spacing: -0.035em;
}
.catalog h3 {
  margin: 0;
  line-height: 1.25;
}
.catalog-lede {
  max-width: 58ch;
  margin: 0;
  font-size: clamp(1.05rem, 2vw, 1.35rem);
  line-height: 1.55;
}
.catalog-note {
  max-width: 58ch;
  margin: 1.35rem 0;
  padding-inline-start: 0.8rem;
  border-inline-start: 2px solid var(--accent);
  font-size: 0.9rem;
  line-height: 1.55;
}
.catalog-copy > .button {
  margin-top: 0.5rem;
}
.catalog-crumb {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.6rem;
  margin: 0 0 1.5rem;
  font-size: 0.9rem;
  color: var(--muted);
}
.catalog-crumb a,
article.catalog-card a {
  color: var(--accent);
  text-underline-offset: 0.2em;
}
.catalog-block {
  border-top: 1px solid var(--line);
  padding-block: clamp(36px, 6vw, 88px);
}
.catalog-hero + .catalog-block {
  border-top: 0;
}
.catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 0.8rem;
  list-style: none;
  margin: 0;
  padding: 0;
}
.division-grid {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.catalog-card {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  height: 100%;
  padding: clamp(1rem, 2.4vw, 1.5rem);
  border: 1px solid color-mix(in srgb, var(--page-signal, var(--spectrum-blue)) 23%, var(--line));
  border-radius: 16px;
  background: linear-gradient(
    150deg,
    color-mix(in srgb, var(--page-glow, var(--glow-blue)) 24%, var(--panel)),
    var(--panel) 76%
  );
  color: var(--ink);
  text-decoration: none;
}
a.catalog-card {
  transition:
    border-color 0.25s ease,
    box-shadow 0.25s ease;
}
a.catalog-card:hover,
a.catalog-card:focus-visible {
  border-color: var(--page-signal, var(--accent));
  box-shadow: 0 12px 30px var(--glass-shadow);
}
.catalog-card h3 span {
  color: var(--accent);
  font-size: 0.85em;
}
.catalog-card p {
  margin: 0;
  line-height: 1.55;
}
article.catalog-card a {
  align-self: flex-start;
  margin-top: auto;
  padding-block: 0.4rem;
}
.catalog-filters {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) auto;
  align-items: end;
  gap: 0.8rem;
  padding: 1rem;
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--panel);
}
.catalog-filters label {
  display: grid;
  gap: 0.35rem;
  min-width: 0;
  font-size: 0.94rem;
}
.catalog-filters input,
.catalog-filters select {
  width: 100%;
  min-width: 0;
  min-height: 2.8rem;
  padding: 0.5rem 0.7rem;
  border: 1px solid var(--muted);
  border-radius: 8px;
  background: var(--bg);
  color: var(--ink);
  font: inherit;
}
.catalog-filters select {
  appearance: auto;
}
.catalog-filters .button {
  min-height: 2.8rem;
}
.catalog-filters .button:disabled {
  opacity: 0.6;
  cursor: default;
}
.catalog :is(a, button, input, select, summary):focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
.catalog-count {
  margin: 1rem 0;
}
.catalog-empty {
  margin: 0;
  padding: 1.2rem;
  border: 1px dashed var(--line);
}
.catalog-sheet,
.catalog-cta {
  padding: clamp(1rem, 3vw, 2rem);
  border: 1px solid var(--line);
  border-radius: 12px;
  background: var(--panel);
}
.catalog-sheet h3:not(:first-child) {
  margin-top: 1.5rem;
}
.catalog-capabilities {
  padding-inline-start: 1.2rem;
  margin: 0.7rem 0 0;
}
.catalog-capabilities li + li {
  margin-top: 0.35rem;
}
.catalog-capabilities li::marker {
  color: var(--accent);
}
.catalog-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin: 0.75rem 0 0;
  padding: 0;
  list-style: none;
}
.catalog-tags li {
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--line);
  color: var(--muted);
  font-size: 0.85rem;
}
.catalog-next {
  margin-top: 1rem;
}
.catalog-faq details {
  border-top: 1px solid var(--line);
}
.catalog-faq details:last-child {
  border-bottom: 1px solid var(--line);
}
.catalog-faq summary {
  padding: 0.85rem 0;
  font-weight: 650;
  cursor: pointer;
}
.catalog-faq summary::marker {
  color: var(--accent);
}
.catalog-faq p {
  margin: 0;
  padding: 0 0 1rem;
  line-height: 1.55;
}
.catalog-cta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem 2rem;
  border-inline-start: 3px solid var(--accent);
  background: linear-gradient(135deg, var(--panel-2), var(--panel) 72%);
}
.catalog-cta h2 {
  margin-bottom: 0.5rem;
}
.catalog-cta p:last-child {
  margin-bottom: 0;
}

@media (max-width: 58rem) {
  .division-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
@media (max-width: 48rem) {
  .catalog-split {
    grid-template-columns: minmax(0, 1fr);
  }
  .catalog-filters {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .catalog-filters .button {
    justify-self: start;
  }
}
@media (max-width: 32rem) {
  .division-grid,
  .catalog-filters {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
