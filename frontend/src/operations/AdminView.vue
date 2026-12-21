<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { api } from '../api'

type Section = 'dashboard' | 'content' | 'submissions'
type Identity = { email: string; role: string; csrf: string }
type ContentType = 'projects' | 'articles' | 'careers'
type ContentStatus = 'draft' | 'published' | 'archived'
type SubmissionStatus = 'new' | 'in_review' | 'resolved' | 'archived'
type RecordId = number | string
type ContentInput = {
  type: ContentType
  title: string
  slug: string
  summary: string
  body: string
  category: string
  kind: string
  division: string
  status: ContentStatus
  demo: boolean
}
type ContentItem = ContentInput & { id: RecordId }
type Submission = {
  id: RecordId
  reference: string
  type: string
  status: SubmissionStatus
  created_at: string
  payload: Record<string, unknown>
  attachment_id?: string | null
}
type LoadState = { loading: boolean; loaded: boolean; error: string }

const sectionLabels = { dashboard: 'Overview', content: 'Content', submissions: 'Submissions' }
const allSections = Object.keys(sectionLabels) as Section[]
const contentTypes: Record<ContentType, string> = {
  projects: 'Projects',
  articles: 'Articles',
  careers: 'Careers',
}
const contentAccess: Record<string, ContentType[]> = {
  admin: ['projects', 'articles', 'careers'],
  editor: ['projects', 'articles'],
  recruiter: ['careers'],
}
const submissionRoles = new Set(['admin', 'recruiter', 'inquiries'])
const contentStatuses: Record<ContentStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  archived: 'Archived',
}
const submissionStatuses: Record<SubmissionStatus, string> = {
  new: 'New',
  in_review: 'In review',
  resolved: 'Resolved',
  archived: 'Archived',
}
const submissionTypes: Record<string, string> = {
  contact: 'Contact',
  'project-inquiries': 'Project inquiry',
  'job-applications': 'Job application',
  'talent-network': 'Talent network',
  newsletter: 'Newsletter',
}
const payloadLabels: Record<string, string> = { linkedin: 'LinkedIn', jobSlug: 'Job slug' }
const blankDraft = (type: ContentType): ContentInput => ({
  type,
  title: '',
  slug: '',
  summary: '',
  body: '',
  category: '',
  kind: type === 'projects' ? 'concept' : '',
  division: '',
  status: 'draft',
  demo: false,
})
const loadState = (): LoadState => ({ loading: false, loaded: false, error: '' })
const pageSize = 50
const firstPage = () => ({ index: 0, more: false })
const loadStates = reactive<Record<Section, LoadState>>({
  dashboard: loadState(),
  content: loadState(),
  submissions: loadState(),
})
const pages = reactive({ content: firstPage(), submissions: firstPage() })

const identity = ref<Identity | null>(null)
const checking = ref(true)
const signingIn = ref(false)
const signingOut = ref(false)
const email = ref('')
const password = ref('')
const authError = ref('')
const notice = ref('')
const signInHeading = ref<HTMLElement | null>(null)
const panelHeading = ref<HTMLElement | null>(null)
const editorHeading = ref<HTMLElement | null>(null)
const previewHeading = ref<HTMLElement | null>(null)
const newContentButton = ref<HTMLButtonElement | null>(null)
let sessionVersion = 0

const section = ref<Section>('dashboard')
const activeLoad = computed(() => loadStates[section.value])
const allowedTypes = computed(() => contentAccess[identity.value?.role ?? ''] ?? [])
const sections = computed(() =>
  allSections.filter(
    (target) =>
      target === 'dashboard' ||
      (target === 'content' && allowedTypes.value.length > 0) ||
      (target === 'submissions' && submissionRoles.has(identity.value?.role ?? '')),
  ),
)
const metrics = ref<Record<string, unknown>>({})
const content = ref<ContentItem[]>([])
const submissions = ref<Submission[]>([])
const contentFilter = ref<ContentType | ''>('')
const draft = ref<ContentInput | null>(null)
const editing = ref<RecordId | null>(null)
const originalStatus = ref<ContentStatus>('draft')
const editorError = ref('')
const previewing = ref(false)
const savingContent = ref(false)
const statusChoices = reactive<Record<string, SubmissionStatus>>({})
const submissionErrors = reactive<Record<string, string>>({})
const updatingSubmissions = reactive(new Set<RecordId>())
const mutationPending = computed(() => savingContent.value || updatingSubmissions.size > 0)
const saveLabel = computed(() => {
  if (savingContent.value) return 'Saving…'
  if (draft.value?.status === 'published')
    return originalStatus.value === 'published' ? 'Save published changes' : 'Publish content'
  if (draft.value?.status === 'archived')
    return originalStatus.value === 'archived' ? 'Save archived changes' : 'Archive content'
  return 'Save draft'
})

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Please try again.'
}

function hasStatus(error: unknown, status: number) {
  return error instanceof Error && 'status' in error && error.status === status
}

function mutation(method: string, token: string, data?: unknown): RequestInit {
  return {
    method,
    headers:
      data === undefined
        ? { 'X-CSRF-Token': token }
        : { 'X-CSRF-Token': token, 'Content-Type': 'application/json' },
    body: data === undefined ? undefined : JSON.stringify(data),
  }
}

function label(value: string) {
  const text = value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]+/g, ' ')
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function display(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)
}

function displayDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

function resetWorkspace() {
  sessionVersion++
  section.value = 'dashboard'
  metrics.value = {}
  content.value = []
  submissions.value = []
  contentFilter.value = ''
  Object.assign(pages.content, firstPage())
  Object.assign(pages.submissions, firstPage())
  for (const key of allSections) Object.assign(loadStates[key], loadState())
  for (const key of Object.keys(statusChoices)) delete statusChoices[key]
  for (const key of Object.keys(submissionErrors)) delete submissionErrors[key]
  updatingSubmissions.clear()
  draft.value = null
  editing.value = null
  editorError.value = ''
  previewing.value = false
  savingContent.value = false
  notice.value = ''
}

async function clearSession(reason = '') {
  identity.value = null
  resetWorkspace()
  password.value = ''
  authError.value = reason
  await nextTick()
  signInHeading.value?.focus()
}

async function startSession(user: Identity) {
  resetWorkspace()
  identity.value = user
  email.value = ''
  password.value = ''
  authError.value = ''
  const loading = load('dashboard')
  await nextTick()
  panelHeading.value?.focus()
  await loading
}

async function checkSession() {
  checking.value = true
  authError.value = ''
  try {
    await startSession(await api<Identity>('/auth/me'))
  } catch (error) {
    if (!hasStatus(error, 401)) authError.value = `Unable to check your session. ${message(error)}`
  } finally {
    checking.value = false
  }
}

async function login() {
  if (signingIn.value) return
  authError.value = ''
  signingIn.value = true
  try {
    await startSession(
      await api<Identity>('/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.value.trim(), password: password.value }),
      }),
    )
  } catch (error) {
    password.value = ''
    authError.value = `Sign-in failed. ${message(error)}`
  } finally {
    signingIn.value = false
  }
}

async function logout() {
  if (!identity.value || signingOut.value || mutationPending.value) return
  signingOut.value = true
  authError.value = ''
  try {
    await api<unknown>('/auth/logout', mutation('POST', identity.value.csrf))
    await clearSession()
    notice.value = 'Signed out.'
  } catch (error) {
    if (hasStatus(error, 401)) {
      await clearSession()
      notice.value = 'Signed out.'
    } else {
      authError.value = `Sign-out failed. ${message(error)}`
    }
  } finally {
    signingOut.value = false
  }
}

async function load(target: Section, requestedPage?: number) {
  const state = loadStates[target]
  if (!identity.value || state.loading) return
  const version = sessionVersion
  state.loading = true
  state.error = ''
  try {
    if (target === 'dashboard') {
      const data = await api<Record<string, unknown>>('/admin/dashboard')
      if (version !== sessionVersion) return
      const nested = data.metrics
      metrics.value =
        nested && typeof nested === 'object' && !Array.isArray(nested)
          ? (nested as Record<string, unknown>)
          : data
    } else {
      const page = pages[target]
      const index = requestedPage ?? page.index
      const query = new URLSearchParams({
        limit: String(pageSize + 1),
        offset: String(index * pageSize),
      })
      if (target === 'content' && contentFilter.value) query.set('type', contentFilter.value)
      const path = `/admin/${target}?${query}`
      if (target === 'content') {
        const data = await api<{ items: ContentItem[] }>(path)
        if (version !== sessionVersion) return
        content.value = data.items.slice(0, pageSize)
        page.more = data.items.length > pageSize
      } else {
        const data = await api<{ items: Submission[] }>(path)
        if (version !== sessionVersion) return
        submissions.value = data.items.slice(0, pageSize)
        page.more = data.items.length > pageSize
        for (const key of Object.keys(statusChoices)) delete statusChoices[key]
        for (const key of Object.keys(submissionErrors)) delete submissionErrors[key]
        for (const item of submissions.value) statusChoices[item.id] = item.status
      }
      page.index = index
    }
    state.loaded = true
  } catch (error) {
    if (version !== sessionVersion) return
    if (hasStatus(error, 401)) {
      await clearSession('Your session expired. Sign in again to continue.')
    } else {
      if (hasStatus(error, 403)) {
        state.loaded = false
        if (target === 'dashboard') metrics.value = {}
        if (target === 'content') {
          content.value = []
          draft.value = null
        }
        if (target === 'submissions') submissions.value = []
      }
      state.error = `Unable to load ${sectionLabels[target].toLowerCase()}. ${message(error)}`
    }
  } finally {
    if (version === sessionVersion) state.loading = false
  }
}

function changeFilter() {
  // Avoid leaving results from the previous filter visible if this load fails.
  content.value = []
  Object.assign(pages.content, firstPage())
  void load('content', 0)
}

async function openSection(target: Section) {
  if (target === section.value) return
  section.value = target
  notice.value = ''
  const loading = load(target)
  await nextTick()
  panelHeading.value?.focus()
  await loading
}

async function openEditor(item?: ContentItem) {
  if (savingContent.value) return
  draft.value = item
    ? {
        type: item.type,
        title: item.title,
        slug: item.slug,
        summary: item.summary,
        body: item.body,
        category: item.category ?? '',
        kind: item.kind ?? '',
        division: item.division ?? '',
        status: item.status,
        demo: item.demo,
      }
    : blankDraft(contentFilter.value || allowedTypes.value[0] || 'projects')
  editing.value = item?.id ?? null
  originalStatus.value = item?.status ?? 'draft'
  editorError.value = ''
  previewing.value = false
  notice.value = ''
  await nextTick()
  editorHeading.value?.focus()
}

async function closeEditor() {
  draft.value = null
  editing.value = null
  editorError.value = ''
  previewing.value = false
  await nextTick()
  newContentButton.value?.focus()
}

async function togglePreview() {
  previewing.value = !previewing.value
  await nextTick()
  if (previewing.value) previewHeading.value?.focus()
}

async function saveContent() {
  if (!identity.value || !draft.value || savingContent.value) return
  editorError.value = ''
  notice.value = ''
  const data = { ...draft.value }
  for (const key of ['title', 'slug', 'summary', 'body', 'category', 'kind', 'division'] as const)
    data[key] = data[key].trim()
  if (!data.title || !data.summary || !data.body || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(data.slug)) {
    editorError.value = 'Enter a title, valid slug, summary and body before saving.'
    return
  }
  const id = editing.value
  const version = sessionVersion
  savingContent.value = true
  try {
    await api<unknown>(
      id === null ? '/admin/content' : `/admin/content/${encodeURIComponent(id)}`,
      mutation(id === null ? 'POST' : 'PUT', identity.value.csrf, data),
    )
    if (version !== sessionVersion) return
    notice.value = `Content saved as ${contentStatuses[data.status].toLowerCase()}.`
    await closeEditor()
    await load('content', 0)
  } catch (error) {
    if (version !== sessionVersion) return
    if (hasStatus(error, 401))
      await clearSession('Your session expired. Sign in again to continue.')
    else editorError.value = `Content was not saved. ${message(error)}`
  } finally {
    if (version === sessionVersion) savingContent.value = false
  }
}

async function saveSubmission(item: Submission) {
  const status = statusChoices[item.id]
  if (!identity.value || !status || status === item.status || updatingSubmissions.has(item.id))
    return
  const version = sessionVersion
  updatingSubmissions.add(item.id)
  delete submissionErrors[item.id]
  notice.value = ''
  try {
    await api<unknown>(
      `/admin/submissions/${encodeURIComponent(item.id)}`,
      mutation('PATCH', identity.value.csrf, { status }),
    )
    if (version !== sessionVersion) return
    item.status = status
    notice.value = `Submission ${item.reference} updated to ${submissionStatuses[status].toLowerCase()}.`
  } catch (error) {
    if (version !== sessionVersion) return
    if (hasStatus(error, 401))
      await clearSession('Your session expired. Sign in again to continue.')
    else submissionErrors[item.id] = `Status was not saved. ${message(error)}`
  } finally {
    if (version === sessionVersion) updatingSubmissions.delete(item.id)
  }
}

onMounted(checkSession)
</script>

<template>
  <section class="interior interior-section admin">
    <div class="shell">
      <header class="admin-heading content-panel">
        <div>
          <p class="eyebrow">CIVYAN operations</p>
          <h1>Administration</h1>
          <p v-if="identity" class="muted">
            Signed in as {{ identity.email }} · {{ label(identity.role) }}
          </p>
          <p v-else class="muted">Staff workspace</p>
        </div>
        <div class="actions">
          <RouterLink class="button button-outline" to="/">Public site</RouterLink>
          <button
            v-if="identity"
            type="button"
            class="button button-outline"
            :disabled="signingOut || mutationPending"
            @click="logout"
          >
            {{ signingOut ? 'Signing out…' : 'Sign out' }}
          </button>
        </div>
      </header>

      <p v-if="authError" class="feedback" role="alert">{{ authError }}</p>
      <div class="notice" role="status" aria-atomic="true">{{ notice }}</div>
      <p v-if="checking && !identity" role="status">Checking your session…</p>
      <form v-else-if="!identity" class="admin-panel content-panel sign-in" @submit.prevent="login">
        <h2 ref="signInHeading" tabindex="-1">Staff sign-in</h2>
        <fieldset class="field-stack" :disabled="signingIn">
          <div class="field">
            <label for="admin-email">Email address</label>
            <input
              id="admin-email"
              v-model="email"
              type="email"
              autocomplete="username"
              maxlength="254"
              required
            />
          </div>
          <div class="field">
            <label for="admin-password">Password</label>
            <input
              id="admin-password"
              v-model="password"
              type="password"
              autocomplete="current-password"
              maxlength="128"
              required
            />
          </div>
          <div>
            <button class="button" type="submit">
              {{ signingIn ? 'Signing in…' : 'Sign in' }}
            </button>
          </div>
        </fieldset>
      </form>

      <template v-else>
        <nav class="workspace-nav actions" aria-label="Administration workspace">
          <button
            v-for="target in sections"
            :key="target"
            class="button button-outline"
            type="button"
            :aria-current="target === section ? 'page' : undefined"
            :disabled="signingOut || mutationPending"
            @click="openSection(target)"
          >
            {{ sectionLabels[target] }}
          </button>
        </nav>
        <section class="admin-panel content-panel" aria-labelledby="admin-panel-heading">
          <div class="panel-heading">
            <h2 id="admin-panel-heading" ref="panelHeading" tabindex="-1">
              {{ sectionLabels[section] }}
            </h2>
            <button
              type="button"
              class="button button-outline"
              :disabled="activeLoad.loading || mutationPending || signingOut"
              @click="load(section, activeLoad.loaded ? undefined : 0)"
            >
              {{ activeLoad.error ? 'Retry' : 'Refresh' }}
            </button>
          </div>
          <p v-if="activeLoad.loading" role="status">
            Loading {{ sectionLabels[section].toLowerCase() }}…
          </p>
          <p v-if="activeLoad.error" class="feedback" role="alert">{{ activeLoad.error }}</p>

          <template v-if="activeLoad.loaded">
            <template v-if="section === 'dashboard'">
              <p v-if="!Object.keys(metrics).length" class="muted">No metrics are available.</p>
              <dl v-else class="metrics">
                <div v-for="(value, key) in metrics" :key="key">
                  <dt>{{ label(key) }}</dt>
                  <dd>{{ display(value) }}</dd>
                </div>
              </dl>
            </template>

            <template v-else-if="section === 'content'">
              <div class="content-tools">
                <div class="field">
                  <label for="admin-content-filter">Filter by content type</label>
                  <select
                    id="admin-content-filter"
                    v-model="contentFilter"
                    :disabled="activeLoad.loading || Boolean(draft) || savingContent"
                    @change="changeFilter"
                  >
                    <option value="">All types</option>
                    <option v-for="type in allowedTypes" :key="type" :value="type">
                      {{ contentTypes[type] }}
                    </option>
                  </select>
                </div>
                <button
                  ref="newContentButton"
                  type="button"
                  class="button"
                  :disabled="signingOut || activeLoad.loading || savingContent || Boolean(draft)"
                  @click="openEditor()"
                >
                  New content
                </button>
              </div>

              <form
                v-if="draft"
                class="editor"
                aria-labelledby="admin-editor-heading"
                @submit.prevent="saveContent"
              >
                <h3 id="admin-editor-heading" ref="editorHeading" tabindex="-1">
                  {{ editing === null ? 'New content' : 'Edit content' }}
                </h3>
                <p v-if="editorError" class="feedback" role="alert">{{ editorError }}</p>
                <fieldset
                  class="field-grid"
                  :disabled="savingContent || signingOut || activeLoad.loading"
                >
                  <div class="field">
                    <label for="admin-content-type">Type</label>
                    <select
                      id="admin-content-type"
                      v-model="draft.type"
                      :disabled="editing !== null"
                      @change="draft.kind = draft.type === 'projects' ? 'concept' : ''"
                    >
                      <option v-for="type in allowedTypes" :key="type" :value="type">
                        {{ contentTypes[type] }}
                      </option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="admin-content-status">Publication status</label>
                    <select id="admin-content-status" v-model="draft.status">
                      <option v-for="(name, key) in contentStatuses" :key="key" :value="key">
                        {{ name }}
                      </option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="admin-content-title">Title (required)</label>
                    <input
                      id="admin-content-title"
                      v-model="draft.title"
                      maxlength="160"
                      required
                    />
                  </div>
                  <div class="field">
                    <label for="admin-content-slug">Slug (required)</label>
                    <input
                      id="admin-content-slug"
                      v-model.trim="draft.slug"
                      maxlength="100"
                      required
                      pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                      aria-describedby="admin-slug-hint"
                    />
                    <small id="admin-slug-hint" class="muted"
                      >Use lowercase letters, numbers and single hyphens.</small
                    >
                  </div>
                  <div class="field wide">
                    <label for="admin-content-summary">Summary (required)</label>
                    <textarea
                      id="admin-content-summary"
                      v-model="draft.summary"
                      rows="3"
                      maxlength="400"
                      required
                    />
                  </div>
                  <div class="field wide">
                    <label for="admin-content-body">Body (required)</label>
                    <textarea
                      id="admin-content-body"
                      v-model="draft.body"
                      rows="8"
                      maxlength="20000"
                      required
                    />
                  </div>
                  <div class="field">
                    <label for="admin-content-category">Category</label>
                    <input id="admin-content-category" v-model="draft.category" maxlength="80" />
                  </div>
                  <div class="field">
                    <label for="admin-content-kind">Kind</label>
                    <select
                      v-if="draft.type === 'projects'"
                      id="admin-content-kind"
                      v-model="draft.kind"
                    >
                      <option
                        v-if="draft.kind && !['concept', 'research', 'client'].includes(draft.kind)"
                        :value="draft.kind"
                      >
                        {{ draft.kind }}
                      </option>
                      <option value="">Not specified</option>
                      <option value="concept">Concept</option>
                      <option value="research">Research</option>
                      <option value="client">Client</option>
                    </select>
                    <input v-else id="admin-content-kind" v-model="draft.kind" maxlength="40" />
                  </div>
                  <div class="field">
                    <label for="admin-content-division">Division</label>
                    <input id="admin-content-division" v-model="draft.division" maxlength="80" />
                  </div>
                  <label class="checkbox"
                    ><input v-model="draft.demo" type="checkbox" /> Mark as demo content</label
                  >
                  <div class="actions wide">
                    <button class="button" type="submit">{{ saveLabel }}</button>
                    <button
                      class="button button-outline"
                      type="button"
                      :aria-expanded="previewing"
                      aria-controls="admin-content-preview"
                      @click="togglePreview"
                    >
                      {{ previewing ? 'Hide preview' : 'Preview' }}
                    </button>
                    <button class="button button-outline" type="button" @click="closeEditor">
                      Cancel
                    </button>
                  </div>
                </fieldset>
                <article v-show="previewing" id="admin-content-preview" class="draft-preview">
                  <h4 ref="previewHeading" tabindex="-1">
                    Preview · {{ contentStatuses[draft.status] }}
                  </h4>
                  <p v-if="draft.demo" class="eyebrow">Demo content</p>
                  <h5>{{ draft.title || 'Untitled' }}</h5>
                  <p class="pre-wrap">{{ draft.summary }}</p>
                  <p class="pre-wrap">{{ draft.body }}</p>
                </article>
              </form>

              <p v-if="!content.length && !activeLoad.loading && !activeLoad.error" class="muted">
                {{
                  contentFilter
                    ? 'No entries match this content type.'
                    : 'No content to display on this page.'
                }}
              </p>
              <ul v-else-if="content.length" class="record-list">
                <li v-for="item in content" :key="item.id" class="editorial-row">
                  <div>
                    <h3>{{ item.title }}</h3>
                    <p class="muted">
                      {{ contentTypes[item.type] }} · {{ contentStatuses[item.status]
                      }}<template v-if="item.demo"> · Demo</template>
                    </p>
                    <p>{{ item.summary }}</p>
                  </div>
                  <button
                    class="button button-outline"
                    type="button"
                    :aria-label="`Edit ${item.title}`"
                    :disabled="signingOut || activeLoad.loading || savingContent || Boolean(draft)"
                    @click="openEditor(item)"
                  >
                    Edit
                  </button>
                </li>
              </ul>
            </template>

            <template v-else>
              <p v-if="!submissions.length" class="muted">No submissions to review on this page.</p>
              <ul v-else class="record-list">
                <li v-for="item in submissions" :key="item.id">
                  <details>
                    <summary>
                      <strong>{{ item.reference }}</strong> ·
                      {{ submissionTypes[item.type] ?? label(item.type) }} ·
                      {{ submissionStatuses[item.status] }}
                    </summary>
                    <p class="muted">
                      Received
                      <time :datetime="item.created_at">{{ displayDate(item.created_at) }}</time>
                    </p>
                    <dl v-if="Object.keys(item.payload).length" class="payload">
                      <div v-for="(value, key) in item.payload" :key="key">
                        <dt>{{ payloadLabels[key] ?? label(key) }}</dt>
                        <dd>{{ display(value) }}</dd>
                      </div>
                    </dl>
                    <p v-else class="muted">No submission details are available.</p>
                    <a
                      v-if="item.attachment_id"
                      class="text-link"
                      :href="`/api/v1/admin/attachments/${encodeURIComponent(item.attachment_id)}`"
                      download="resume.pdf"
                      >Download private resume (PDF) ↓</a
                    >
                    <form class="status-form" @submit.prevent="saveSubmission(item)">
                      <div class="field">
                        <label :for="`admin-status-${item.id}`"
                          >Status for {{ item.reference }}</label
                        >
                        <select
                          :id="`admin-status-${item.id}`"
                          v-model="statusChoices[item.id]"
                          :disabled="
                            signingOut || activeLoad.loading || updatingSubmissions.has(item.id)
                          "
                        >
                          <option v-for="(name, key) in submissionStatuses" :key="key" :value="key">
                            {{ name }}
                          </option>
                        </select>
                      </div>
                      <button
                        type="submit"
                        class="button"
                        :disabled="
                          signingOut ||
                          activeLoad.loading ||
                          updatingSubmissions.has(item.id) ||
                          statusChoices[item.id] === item.status
                        "
                      >
                        {{ updatingSubmissions.has(item.id) ? 'Saving…' : 'Save status' }}
                      </button>
                    </form>
                    <p v-if="submissionErrors[item.id]" class="feedback" role="alert">
                      {{ submissionErrors[item.id] }}
                    </p>
                  </details>
                </li>
              </ul>
            </template>
            <div
              v-if="section !== 'dashboard' && (pages[section].index > 0 || pages[section].more)"
              class="actions pager"
              role="group"
              :aria-label="`${sectionLabels[section]} pagination`"
            >
              <button
                type="button"
                class="button button-outline"
                :disabled="
                  !pages[section].index || activeLoad.loading || mutationPending || signingOut
                "
                @click="load(section, pages[section].index - 1)"
              >
                Previous
              </button>
              <span>Page {{ pages[section].index + 1 }}</span>
              <button
                type="button"
                class="button button-outline"
                :disabled="
                  !pages[section].more || activeLoad.loading || mutationPending || signingOut
                "
                @click="load(section, pages[section].index + 1)"
              >
                Next
              </button>
            </div>
          </template>
        </section>
      </template>
    </div>
  </section>
</template>

<style scoped>
.admin-heading,
.panel-heading,
.editorial-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.admin-heading > div:first-child {
  min-width: 0;
  overflow-wrap: anywhere;
}
.admin-heading {
  background:
    radial-gradient(
      ellipse at 86% 0%,
      color-mix(in srgb, var(--glow-violet) 45%, transparent),
      transparent 70%
    ),
    var(--panel);
}
.admin-heading h1 {
  font-size: clamp(2.2rem, 5vw, 4.5rem);
  margin-block: 0.4rem;
}
.actions,
.content-tools,
.status-form {
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.workspace-nav {
  margin-block: 1.25rem;
}
.workspace-nav [aria-current] {
  border-color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 0.25em;
}
.admin-panel {
  padding: clamp(1rem, 3vw, 2rem);
}
.admin-panel h2 {
  margin-top: 0;
  margin-bottom: 0.65rem;
}
.sign-in {
  max-width: 32rem;
  margin-top: 1.25rem;
}
fieldset {
  min-inline-size: 0;
  padding: 0;
  margin: 0;
  border: 0;
}
.field-stack,
.field-grid {
  display: grid;
  gap: 1rem;
}
.field-grid {
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
}
.wide {
  grid-column: 1 / -1;
}
.field {
  display: grid;
  min-width: 0;
  align-content: start;
  gap: 0.35rem;
}
.field label,
dt {
  font-weight: 650;
}
.field :is(input, select, textarea) {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0.55rem 0.65rem;
  border: 1px solid var(--line);
  border-radius: 8px;
  color: var(--ink);
  background: var(--bg);
  font: inherit;
}
textarea {
  resize: vertical;
}
.checkbox {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.checkbox input {
  min-width: 1.15rem;
  min-height: 1.15rem;
  accent-color: var(--accent);
}
:is(a, button, input, select, textarea, summary):focus-visible,
[tabindex='-1']:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
:is(a, button, input, select, textarea, summary, [tabindex='-1']) {
  scroll-margin-block: 6rem 1rem;
}
.panel-heading {
  margin-bottom: 0.75rem;
}
.pager {
  align-items: center;
  margin-top: 1rem;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
  gap: 0.75rem;
}
.metrics div,
.record-list li {
  border: 1px solid var(--line);
  padding: 0.9rem;
}
.metrics dd {
  margin: 0.25rem 0 0;
  font-size: 1.2rem;
}
.editor,
.draft-preview {
  border: 1px solid var(--line);
  padding: clamp(0.8rem, 2vw, 1.25rem);
  margin-block: 1.25rem;
}
.draft-preview,
.metrics div {
  background: var(--bg);
}
.record-list {
  list-style: none;
  display: grid;
  gap: 0.75rem;
  padding: 0;
  margin-block: 1rem 0;
}
.editorial-row > div {
  flex: 1 1 18rem;
  min-width: 0;
}
.editorial-row h3 {
  margin-top: 0;
}
.record-list summary {
  cursor: pointer;
  min-height: 2rem;
}
.payload {
  display: grid;
  gap: 0.55rem;
}
.payload div {
  border-bottom: 1px solid var(--line);
  padding-bottom: 0.5rem;
}
.payload dd {
  margin: 0.2rem 0 0;
}
.pre-wrap,
dd {
  white-space: pre-wrap;
}
.admin :is(p, dd, dt, h3, h5, summary, .notice) {
  overflow-wrap: anywhere;
}
.feedback,
.notice {
  font-weight: 650;
}
.notice:not(:empty) {
  margin-block: 0.75rem;
}
.button:disabled,
fieldset:disabled .button {
  opacity: 0.65;
  cursor: not-allowed;
}
@media (max-width: 36rem) {
  .workspace-nav {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 7.5rem), 1fr));
    align-items: stretch;
  }
  .content-tools .field {
    flex-basis: 100%;
  }
}
</style>
