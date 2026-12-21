<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useTheme } from 'vuetify'
import { usePreferencesStore } from './stores/preferences'

const route = useRoute()
const vuetify = useTheme()
const preferences = usePreferencesStore()
const { theme } = storeToRefs(preferences)
const brandImage = computed(() => `${import.meta.env.BASE_URL}civyan-logo-${theme.value}.png`)
const menu = ref<'Services' | 'Technology' | ''>('')
const mobile = ref(false)
const scrolled = ref(false)
const content = ref<HTMLElement>()
const header = ref<HTMLElement>()
const primaryNav = ref<HTMLElement>()
const mobileTrigger = ref<HTMLButtonElement>()
let compactNav: MediaQueryList | undefined
const nav = [
  ['Home', '/'],
  ['About', '/about'],
  ['Services', '/services'],
  ['Technology', '/technology'],
  ['Projects', '/projects'],
  ['Insights', '/insights'],
  ['Careers', '/careers'],
  ['Contact', '/contact'],
] as const
const decks = {
  Services: [
    {
      title: 'Engineering',
      note: 'Design the built environment.',
      links: [
        ['CIVYAN Engineering', '/divisions/engineering'],
        ['Transportation', '/services/transportation-engineering'],
        ['Land development', '/services/land-development'],
      ],
    },
    {
      title: 'Geospatial',
      note: 'Make location part of the decision.',
      links: [
        ['CIVYAN Geospatial', '/divisions/geospatial'],
        ['GIS services', '/services/gis-services'],
        ['Remote sensing', '/services/remote-sensing'],
      ],
    },
    {
      title: 'Software',
      note: 'Build technology for any industry.',
      links: [
        ['CIVYAN Software', '/divisions/software'],
        ['Application development', '/services/web-development'],
        ['Cloud computing', '/services/cloud-computing'],
        ['SAP and ERP', '/services/sap-and-erp'],
      ],
    },
    {
      title: 'Research',
      note: 'Explore what comes next.',
      links: [
        ['CIVYAN Labs', '/divisions/labs'],
        ['All services', '/services'],
      ],
    },
  ],
  Technology: [
    {
      title: 'Physical systems',
      note: 'Model, analyze and map.',
      links: [
        ['Engineering and CAD', '/technology/engineering-cad'],
        ['GIS and geospatial', '/technology/gis-geospatial'],
      ],
    },
    {
      title: 'Digital systems',
      note: 'Build, integrate and operate.',
      links: [
        ['Frontend technologies', '/technology/frontend'],
        ['Cloud platforms', '/technology/cloud'],
        ['Data engineering', '/technology/data-engineering'],
      ],
    },
    {
      title: 'Innovation',
      note: 'Investigate new approaches.',
      links: [
        ['CIVYAN Labs', '/divisions/labs'],
        ['Technology matrix', '/technology'],
      ],
    },
  ],
}

watch(theme, (value) => {
  vuetify.change(value)
  document.documentElement.dataset.theme = value
})
function closeMenus() {
  menu.value = ''
  mobile.value = false
}
function focusFirstNavLink() {
  primaryNav.value?.querySelector<HTMLAnchorElement>('a')?.focus({ preventScroll: true })
}
async function toggleMobile() {
  menu.value = ''
  mobile.value = !mobile.value
  await nextTick()
  if (mobile.value && primaryNav.value) {
    primaryNav.value.scrollTop = 0
    focusFirstNavLink()
  }
}
async function onNavLayoutChanged({ matches }: MediaQueryListEvent) {
  const active = document.activeElement
  const focusWasInNav = primaryNav.value?.contains(active)
  const focusWasOnTrigger = active === mobileTrigger.value
  closeMenus()
  await nextTick()
  if (matches && focusWasInNav) mobileTrigger.value?.focus({ preventScroll: true })
  if (!matches && focusWasOnTrigger) focusFirstNavLink()
}
function scrollChanged() {
  scrolled.value = window.scrollY > 24
}
function backToTop() {
  window.scrollTo({ top: 0 })
  content.value?.focus({ preventScroll: true })
}
function dismiss(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (menu.value) {
    const trigger = document.getElementById(`nav-${menu.value.toLowerCase()}`)
    menu.value = ''
    trigger?.focus()
  } else if (mobile.value) {
    mobile.value = false
    mobileTrigger.value?.focus()
  }
}
function outside(event: PointerEvent) {
  if (event.target instanceof Node && !header.value?.contains(event.target)) closeMenus()
}
watch(
  () => route.path,
  async () => {
    closeMenus()
    await nextTick()
    content.value?.focus({ preventScroll: true })
  },
)
onMounted(() => {
  scrollChanged()
  compactNav = window.matchMedia('(max-width: 1100px)')
  compactNav.addEventListener('change', onNavLayoutChanged)
  window.addEventListener('scroll', scrollChanged, { passive: true })
  document.addEventListener('keydown', dismiss)
  document.addEventListener('pointerdown', outside)
})
onUnmounted(() => {
  compactNav?.removeEventListener('change', onNavLayoutChanged)
  window.removeEventListener('scroll', scrollChanged)
  document.removeEventListener('keydown', dismiss)
  document.removeEventListener('pointerdown', outside)
})
</script>

<template>
  <v-app>
    <a class="skip" href="#main">Skip to content</a>
    <header
      v-if="!route.meta.admin"
      ref="header"
      class="site-header"
      :class="{
        'home-header': route.name === 'home',
        solid: scrolled || route.name !== 'home' || mobile || menu,
      }"
    >
      <div class="shell header-inner">
        <RouterLink class="brand" to="/" aria-label="CIVYAN home">
          <img :src="brandImage" alt="" width="440" height="95" />
        </RouterLink>
        <nav
          id="primary-nav"
          ref="primaryNav"
          class="primary-nav"
          :class="{ 'mobile-open': mobile }"
          aria-label="Primary"
        >
          <div v-for="[label, path] in nav" :key="path" class="nav-unit">
            <RouterLink
              :to="path"
              :class="{ 'related-route': path !== '/' && route.path.startsWith(path + '/') }"
              @click="closeMenus"
              >{{ label }}</RouterLink
            >
            <template v-if="label === 'Services' || label === 'Technology'">
              <button
                :id="`nav-${label.toLowerCase()}`"
                type="button"
                class="disclosure"
                :aria-label="`${label} menu`"
                :aria-expanded="menu === label"
                :aria-controls="`deck-${label.toLowerCase()}`"
                @click="menu = menu === label ? '' : label"
              >
                <svg width="11" height="8" viewBox="0 0 11 8" aria-hidden="true">
                  <path d="m1 2 4.5 4L10 2" fill="none" stroke="currentColor" stroke-width="1.5" />
                </svg>
              </button>
              <div
                v-show="menu === label"
                :id="`deck-${label.toLowerCase()}`"
                class="nav-deck"
                :class="{ 'three-deck': label === 'Technology' }"
              >
                <section v-for="group in decks[label]" :key="group.title">
                  <h2>{{ group.title }}</h2>
                  <p>{{ group.note }}</p>
                  <RouterLink
                    v-for="[text, link] in group.links"
                    :key="link"
                    :to="link"
                    @click="closeMenus"
                    >{{ text }} <span aria-hidden="true">↗</span></RouterLink
                  >
                </section>
              </div>
            </template>
          </div>
          <RouterLink to="/start-a-project" class="button mobile-project" @click="closeMenus"
            >Start a Project <span aria-hidden="true">↗</span></RouterLink
          >
        </nav>
        <div class="header-actions">
          <RouterLink to="/search" class="icon-button" aria-label="Search">
            <svg
              viewBox="0 0 24 24"
              width="17"
              height="17"
              fill="none"
              stroke="currentColor"
              stroke-width="1.65"
              aria-hidden="true"
            >
              <circle cx="10.6" cy="10.6" r="6.1" />
              <path d="m15 15 5 5" />
            </svg>
          </RouterLink>
          <button
            type="button"
            class="icon-button"
            :aria-label="`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`"
            @click="preferences.toggleTheme()"
          >
            <svg
              v-if="theme === 'dark'"
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2" />
            </svg>
            <svg
              v-else
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              aria-hidden="true"
            >
              <path d="M16 16A8 8 0 0 1 11 4a8 8 0 1 0 9 11c-1.3.8-2.7 1.1-4 1Z" />
            </svg>
          </button>
          <v-btn class="header-project" to="/start-a-project" color="primary" variant="outlined"
            >Start a Project <span aria-hidden="true">↗</span></v-btn
          >
          <button
            ref="mobileTrigger"
            type="button"
            class="icon-button mobile-trigger"
            :aria-expanded="mobile"
            aria-controls="primary-nav"
            :aria-label="mobile ? 'Close navigation' : 'Open navigation'"
            @click="toggleMobile"
          >
            <svg
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              aria-hidden="true"
            >
              <path :d="mobile ? 'm5 5 14 14M19 5 5 19' : 'M3 6h18M3 12h18M3 18h18'" />
            </svg>
          </button>
        </div>
      </div>
    </header>
    <main id="main" ref="content" tabindex="-1">
      <RouterView />
    </main>
    <footer v-if="!route.meta.admin" class="site-footer">
      <div class="shell footer-main">
        <div>
          <RouterLink class="brand" to="/" aria-label="CIVYAN home">
            <img :src="brandImage" alt="" width="440" height="95" />
          </RouterLink>
          <p>Designing the World. Coding the Future.</p>
          <p class="muted">
            Civil engineering, geospatial intelligence and software. One multidisciplinary company.
          </p>
        </div>
        <div>
          <h2>Divisions</h2>
          <RouterLink
            v-for="name in ['Engineering', 'Geospatial', 'Software', 'Labs']"
            :key="name"
            :to="`/divisions/${name.toLowerCase()}`"
            >{{ name }}</RouterLink
          >
        </div>
        <div>
          <h2>Explore</h2>
          <RouterLink to="/about">About</RouterLink
          ><RouterLink to="/technology">Technology</RouterLink
          ><RouterLink to="/insights">Insights</RouterLink
          ><RouterLink to="/careers">Careers</RouterLink>
        </div>
        <div>
          <h2>Get in touch</h2>
          <RouterLink to="/contact">Contact</RouterLink
          ><RouterLink to="/start-a-project">Start a Project</RouterLink
          ><RouterLink to="/newsletter">Newsletter</RouterLink
          ><RouterLink to="/talent-network">Talent network</RouterLink>
        </div>
      </div>
      <div class="shell footer-base">
        <small>© {{ new Date().getFullYear() }} CIVYAN</small>
        <nav aria-label="Legal">
          <RouterLink to="/legal/privacy">Privacy</RouterLink
          ><RouterLink to="/legal/terms">Terms</RouterLink
          ><RouterLink to="/legal/cookies">Cookies</RouterLink
          ><RouterLink to="/legal/accessibility">Accessibility</RouterLink
          ><RouterLink to="/sitemap">Sitemap</RouterLink>
        </nav>
        <button type="button" class="text-button" @click="backToTop">Back to top ↑</button>
      </div>
    </footer>
  </v-app>
</template>
