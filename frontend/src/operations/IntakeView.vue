<script setup lang="ts">
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { api } from '../api'
import { divisions, services } from '../catalog/data'
import PageLead from '../components/PageLead.vue'

type IntakeKind = 'contact' | 'project-inquiry' | 'job-application' | 'talent' | 'newsletter'
type Field = {
  label: string
  type?: 'email' | 'tel' | 'url' | 'textarea' | 'select'
  autocomplete?: string
  max: number
  required?: boolean
}

const fields = {
  name: { label: 'Full name', autocomplete: 'name', max: 120, required: true },
  email: { label: 'Email address', type: 'email', autocomplete: 'email', max: 254, required: true },
  phone: { label: 'Phone number', type: 'tel', autocomplete: 'tel', max: 40 },
  company: { label: 'Company or organization', autocomplete: 'organization', max: 160 },
  country: { label: 'Country', autocomplete: 'country-name', max: 80 },
  division: { label: 'Division', type: 'select', max: 80 },
  service: { label: 'Service', type: 'select', max: 120 },
  timeline: { label: 'Target timeline', max: 80 },
  budget: { label: 'Budget range (include currency)', max: 80 },
  subject: { label: 'Subject', max: 160 },
  message: { label: 'Message', type: 'textarea', max: 4000 },
  experience: { label: 'Relevant experience', type: 'textarea', max: 2000 },
  linkedin: { label: 'LinkedIn profile URL', type: 'url', max: 500 },
  portfolio: { label: 'Portfolio URL', type: 'url', max: 500 },
} satisfies Record<string, Field>

type FieldKey = keyof typeof fields
const contactFields: FieldKey[] = ['name', 'email', 'phone', 'company', 'country']
const projectFields: FieldKey[] = [
  'division',
  'service',
  'timeline',
  'budget',
  'subject',
  'message',
]
const profiles: Record<
  IntakeKind,
  {
    title: string
    intro: string
    endpoint: string
    submit: string
    purpose: string
    fields: FieldKey[]
  }
> = {
  contact: {
    title: 'Contact CIVYAN',
    intro: 'Send a general question or tell us how we can help.',
    endpoint: '/contact',
    submit: 'Send message',
    purpose: 'respond to my message',
    fields: [...contactFields, 'division', 'service', 'subject', 'message'],
  },
  'project-inquiry': {
    title: 'Start a project',
    intro: 'Share what you know so far. You can leave scope, budget and timing open.',
    endpoint: '/project-inquiries',
    submit: 'Send project inquiry',
    purpose: 'review and respond to my project inquiry',
    fields: [...contactFields, ...projectFields],
  },
  'job-application': {
    title: 'Apply for a role',
    intro: 'Tell us about your experience and optionally share links to your work.',
    endpoint: '/job-applications',
    submit: 'Submit application',
    purpose: 'review and respond to my job application',
    fields: ['name', 'email', 'phone', 'country', 'experience', 'linkedin', 'portfolio', 'message'],
  },
  talent: {
    title: 'Join the talent network',
    intro: 'Tell us about your interests and experience to be considered for future opportunities.',
    endpoint: '/talent-network',
    submit: 'Join talent network',
    purpose: 'consider me for future roles and contact me about opportunities',
    fields: [
      'name',
      'email',
      'country',
      'division',
      'experience',
      'linkedin',
      'portfolio',
      'message',
    ],
  },
  newsletter: {
    title: 'Join the newsletter',
    intro: 'Sign up to receive CIVYAN news and updates.',
    endpoint: '/newsletter',
    submit: 'Subscribe',
    purpose: 'send me CIVYAN news and updates',
    fields: ['name', 'email'],
  },
}

const route = useRoute()
const kind = computed<IntakeKind>(() => {
  const name = route.name
  return typeof name === 'string' && Object.hasOwn(profiles, name)
    ? (name as IntakeKind)
    : 'contact'
})
const profile = computed(() => profiles[kind.value])
const jobSlug = computed(() => (typeof route.params.slug === 'string' ? route.params.slug : ''))
const project = computed(() => kind.value === 'project-inquiry')
const missingJob = computed(() => kind.value === 'job-application' && !jobSlug.value)
const steps = ['Your details', 'Project scope', 'Review and consent']
const step = ref(0)
const values = reactive<Record<FieldKey, string>>({
  name: '',
  email: '',
  phone: '',
  company: '',
  country: '',
  division: '',
  service: '',
  timeline: '',
  budget: '',
  subject: '',
  message: '',
  experience: '',
  linkedin: '',
  portfolio: '',
})
const consent = ref(false)
const resume = ref<File>()
const resumeError = ref('')
const resumeInput = ref<HTMLInputElement>()
const errors = reactive<Partial<Record<FieldKey | 'consent', string>>>({})
const failure = ref('')
const reference = ref('')
const sending = ref(false)
const form = ref<HTMLFormElement | null>(null)
const stepHeading = ref<HTMLElement | null>(null)
const receiptHeading = ref<HTMLElement | null>(null)
const formError = ref<HTMLElement | null>(null)
let requestVersion = 0

const visibleFields = computed(() => {
  if (!project.value) return profile.value.fields
  if (step.value === 0) return contactFields
  return step.value === 1 ? projectFields : []
})
const serviceGroups = computed(() =>
  divisions
    .filter((division) => !values.division || values.division === division.slug)
    .map((division) => ({
      ...division,
      services: services.filter((service) => service.division === division.slug),
    }))
    .filter((group) => group.services.length > 0),
)
const review = computed(() =>
  profile.value.fields.flatMap((key) => {
    const value = values[key].trim()
    if (!value) return []
    const options = key === 'division' ? divisions : key === 'service' ? services : []
    return [
      {
        key,
        label: fields[key].label,
        value: options.find((option) => option.slug === value)?.title ?? value,
      },
    ]
  }),
)

function field(key: FieldKey): Field {
  return fields[key]
}

function clearErrors() {
  for (const key of [...profile.value.fields, 'consent'] as const) delete errors[key]
}

watch(
  [
    kind,
    jobSlug,
    () => (project.value ? route.query.division : undefined),
    () => (project.value ? route.query.service : undefined),
  ],
  () => {
    requestVersion++
    for (const key of Object.keys(fields) as FieldKey[]) {
      values[key] = ''
      delete errors[key]
    }
    delete errors.consent
    consent.value = false
    resume.value = undefined
    resumeError.value = ''
    step.value = 0
    failure.value = ''
    reference.value = ''
    sending.value = false
    if (project.value) {
      const division = divisions.find((option) => option.slug === route.query.division)
      const service = services.find((option) => option.slug === route.query.service)
      values.division = division?.slug ?? service?.division ?? ''
      if (service?.division === values.division) values.service = service.slug
    }
  },
  { immediate: true, flush: 'sync' },
)

function onDivisionChange() {
  if (
    values.division &&
    !services.some(
      (service) => service.slug === values.service && service.division === values.division,
    )
  ) {
    values.service = ''
    delete errors.service
  }
}

function validationMessage(key: FieldKey) {
  const value = values[key].trim()
  const definition = field(key)
  if (!value) return definition.required ? `Enter your ${definition.label.toLowerCase()}.` : ''
  if (value.length > definition.max) return `Use ${definition.max} characters or fewer.`
  if (key === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    return 'Enter a valid email address.'
  if (definition.type === 'url') {
    try {
      const url = new URL(value)
      if (/^https?:\/\//i.test(value) && !url.username && !url.password) return ''
    } catch {
      // Report malformed and unsupported URLs the same way.
    }
    return 'Enter a complete URL starting with https:// or http://, without sign-in credentials.'
  }
  return ''
}

async function validate(keys: FieldKey[], requireConsent = false) {
  clearErrors()
  for (const key of keys) {
    const message = validationMessage(key)
    if (message) errors[key] = message
  }
  if (requireConsent && !consent.value)
    errors.consent = 'Give your consent before sending this form.'
  const first = [...keys, 'consent' as const].find((key) => errors[key])
  if (!first) return true
  await nextTick()
  form.value?.querySelector<HTMLElement>(`#intake-${first}`)?.focus()
  return false
}

async function goToStep(index: number) {
  step.value = index
  failure.value = ''
  clearErrors()
  await nextTick()
  stepHeading.value?.focus()
}

function changeResume(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  resume.value = undefined
  resumeError.value = ''
  if (!file) return
  if (
    !file.name.toLowerCase().endsWith('.pdf') ||
    (file.type && file.type !== 'application/pdf') ||
    !file.size ||
    file.size > 2 * 1024 * 1024
  ) {
    resumeError.value = 'Choose a PDF no larger than 2 MiB.'
    input.value = ''
    return
  }
  resume.value = file
}

function clearResume() {
  resume.value = undefined
  resumeError.value = ''
  if (resumeInput.value) {
    resumeInput.value.value = ''
    resumeInput.value.focus()
  }
}

async function submit() {
  if (sending.value || reference.value || missingJob.value) return
  const currentVersion = requestVersion
  const currentStep = step.value
  failure.value = ''
  if (project.value && currentStep < steps.length - 1) {
    if (
      (await validate(visibleFields.value)) &&
      currentVersion === requestVersion &&
      currentStep === step.value
    ) {
      await goToStep(currentStep + 1)
    }
    return
  }
  if (
    !(await validate(project.value ? [] : profile.value.fields, true)) ||
    currentVersion !== requestVersion ||
    currentStep !== step.value ||
    sending.value
  )
    return
  if (kind.value === 'job-application' && resumeError.value) {
    resumeInput.value?.focus()
    return
  }

  const payload: Record<string, string | boolean> = { consent: consent.value }
  for (const key of profile.value.fields) {
    const value = values[key].trim()
    if (value) payload[key] = value
  }
  if (kind.value === 'job-application') payload.jobSlug = jobSlug.value
  let body: BodyInit = JSON.stringify(payload)
  if (kind.value === 'job-application' && resume.value) {
    const data = new FormData()
    for (const [key, value] of Object.entries(payload)) data.set(key, String(value))
    data.set('resume', new Blob([resume.value], { type: 'application/pdf' }), resume.value.name)
    body = data
  }

  const version = ++requestVersion
  sending.value = true
  try {
    const receipt = await api<{ reference: string }>(profile.value.endpoint, {
      method: 'POST',
      body,
    })
    if (version !== requestVersion) return
    reference.value = receipt.reference
    await nextTick()
    receiptHeading.value?.focus()
  } catch (error) {
    if (version !== requestVersion) return
    failure.value = error instanceof Error ? error.message : 'Please try again.'
    await nextTick()
    formError.value?.focus()
  } finally {
    if (version === requestVersion) sending.value = false
  }
}
</script>

<template>
  <section
    class="interior intake"
    :data-tone="kind === 'job-application' || kind === 'talent' ? 'violet' : 'teal'"
  >
    <PageLead
      :eyebrow="
        kind === 'job-application' || kind === 'talent'
          ? 'CIVYAN / CAREERS'
          : 'CIVYAN / GET IN TOUCH'
      "
      :title="profile.title"
      :summary="profile.intro"
      :diagram="kind === 'project-inquiry' ? 'Project inquiry' : 'CIVYAN contact'"
      :motif="kind === 'project-inquiry' ? 'layers' : 'signal'"
    >
      <p v-if="kind === 'job-application' && jobSlug">
        Position:
        <RouterLink :to="`/careers/${encodeURIComponent(jobSlug)}`">{{
          jobSlug.replace(/-/g, ' ')
        }}</RouterLink>
      </p>
    </PageLead>
    <div class="shell interior-section">
      <div v-if="missingJob" class="content-panel intake-panel">
        <p role="alert">
          No position was selected. Choose a listing from the careers page to apply.
        </p>
        <RouterLink class="button button-outline" to="/careers">View careers</RouterLink>
      </div>
      <div v-else-if="reference" class="content-panel intake-panel receipt">
        <h2 ref="receiptHeading" tabindex="-1">Submission received</h2>
        <p>Your submission was saved. Keep this reference for your records:</p>
        <p class="reference">
          <strong>{{ reference }}</strong>
        </p>
        <RouterLink class="button button-outline" to="/">Return home</RouterLink>
      </div>
      <form
        v-else
        ref="form"
        class="content-panel intake-panel"
        novalidate
        :aria-busy="sending"
        @submit.prevent="submit"
      >
        <ol v-if="project" class="steps" aria-label="Project inquiry progress">
          <li
            v-for="(label, index) in steps"
            :key="label"
            :aria-current="index === step ? 'step' : undefined"
          >
            {{ label }}
          </li>
        </ol>
        <h2 v-if="project" ref="stepHeading" tabindex="-1">{{ steps[step] }}</h2>
        <p v-if="project && step === 1" class="muted">All project scope fields are optional.</p>
        <p v-else-if="visibleFields.length" class="muted">
          Fields marked “required” must be completed.
        </p>

        <fieldset :disabled="sending">
          <div v-if="visibleFields.length" class="field-grid">
            <div
              v-for="key in visibleFields"
              :key="key"
              class="field"
              :class="{ wide: field(key).type === 'textarea' }"
            >
              <label :for="`intake-${key}`">
                {{ fields[key].label }}
                <span v-if="field(key).required" class="muted">(required)</span>
              </label>
              <textarea
                v-if="field(key).type === 'textarea'"
                :id="`intake-${key}`"
                v-model="values[key]"
                :name="key"
                :maxlength="field(key).max"
                :aria-invalid="errors[key] ? 'true' : undefined"
                :aria-describedby="errors[key] ? `intake-${key}-error` : undefined"
                rows="5"
                @input="delete errors[key]"
              />
              <select
                v-else-if="key === 'division'"
                id="intake-division"
                v-model="values.division"
                name="division"
                @change="onDivisionChange"
              >
                <option value="">Not specified</option>
                <option v-for="division in divisions" :key="division.slug" :value="division.slug">
                  {{ division.title }}
                </option>
              </select>
              <select
                v-else-if="key === 'service'"
                id="intake-service"
                v-model="values.service"
                name="service"
              >
                <option value="">
                  {{
                    serviceGroups.length ? 'Not specified' : 'No services listed for this division'
                  }}
                </option>
                <optgroup v-for="group in serviceGroups" :key="group.slug" :label="group.title">
                  <option
                    v-for="service in group.services"
                    :key="service.slug"
                    :value="service.slug"
                  >
                    {{ service.title }}
                  </option>
                </optgroup>
              </select>
              <input
                v-else
                :id="`intake-${key}`"
                v-model="values[key]"
                :name="key"
                :type="field(key).type ?? 'text'"
                :autocomplete="field(key).autocomplete"
                :required="field(key).required"
                :maxlength="field(key).max"
                :aria-invalid="errors[key] ? 'true' : undefined"
                :aria-describedby="errors[key] ? `intake-${key}-error` : undefined"
                @input="delete errors[key]"
              />
              <p v-if="errors[key]" :id="`intake-${key}-error`" class="field-error">
                {{ errors[key] }}
              </p>
            </div>
            <div v-if="kind === 'job-application'" class="field wide">
              <label for="intake-resume">Resume (optional)</label>
              <input
                id="intake-resume"
                ref="resumeInput"
                type="file"
                accept=".pdf,application/pdf"
                aria-describedby="resume-help"
                :aria-invalid="Boolean(resumeError)"
                @change="changeResume"
              />
              <p id="resume-help" class="muted">
                PDF, up to 2 MiB. For the demo role, attach a synthetic document only.
              </p>
              <p v-if="resumeError" role="alert" class="field-error">{{ resumeError }}</p>
              <button
                v-if="resume || resumeError"
                type="button"
                class="text-button"
                @click="clearResume"
              >
                Clear resume selection
              </button>
            </div>
          </div>

          <template v-if="!project || step === steps.length - 1">
            <template v-if="project">
              <p class="muted">Check your details before sending. Use Back to make changes.</p>
              <dl class="review">
                <div v-for="item in review" :key="item.key">
                  <dt>{{ item.label }}</dt>
                  <dd>{{ item.value }}</dd>
                </div>
              </dl>
            </template>
            <div class="consent">
              <label for="intake-consent">
                <input
                  id="intake-consent"
                  v-model="consent"
                  type="checkbox"
                  name="consent"
                  required
                  :aria-invalid="errors.consent ? 'true' : undefined"
                  :aria-describedby="errors.consent ? 'intake-consent-error' : undefined"
                  @change="delete errors.consent"
                />
                <span
                  >I consent to CIVYAN using the information I provide to {{ profile.purpose }}.
                  (required)</span
                >
              </label>
              <RouterLink to="/legal/privacy" target="_blank" rel="noopener"
                >Read the privacy notice (opens in a new tab)</RouterLink
              >
              <p v-if="errors.consent" id="intake-consent-error" class="field-error">
                {{ errors.consent }}
              </p>
            </div>
          </template>

          <div class="actions">
            <button
              v-if="project && step > 0"
              class="button button-outline"
              type="button"
              @click="goToStep(step - 1)"
            >
              Back
            </button>
            <button class="button" type="submit">
              {{
                sending
                  ? 'Sending…'
                  : project && step < steps.length - 1
                    ? 'Continue'
                    : profile.submit
              }}
            </button>
          </div>
        </fieldset>
        <p v-if="failure" ref="formError" class="field-error" role="alert" tabindex="-1">
          Submission could not be saved. {{ failure }}
        </p>
      </form>
      <p class="live" role="status" aria-atomic="true">
        {{
          sending
            ? 'Sending your submission.'
            : reference
              ? `Submission received. Reference ${reference}.`
              : ''
        }}
      </p>
    </div>
  </section>
</template>

<style scoped>
.intake-panel {
  max-width: 56rem;
  margin-inline: auto;
  overflow-wrap: anywhere;
}
.intake-panel .field-grid {
  margin-top: 1rem;
}
.receipt {
  border-inline-start: 3px solid var(--accent);
}
.receipt .reference {
  margin-block: 0.6rem 1.2rem;
  color: var(--accent);
  font-family: var(--mono);
}
fieldset {
  min-inline-size: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.field-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: 1rem;
}
.field {
  display: grid;
  align-content: start;
  gap: 0.35rem;
  min-width: 0;
}
.wide {
  grid-column: 1 / -1;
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
a {
  text-underline-offset: 0.15em;
}
:is(a, button, input, select, textarea):focus-visible,
[tabindex='-1']:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 3px;
}
:is(a, button, input, select, textarea, [tabindex='-1']) {
  scroll-margin-block: 6rem 1rem;
}
.field-error {
  margin: 0.25rem 0 0;
  font-weight: 650;
}
[aria-invalid='true'] {
  border-color: var(--accent);
}
.steps {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.75rem;
  margin: 0 0 1.25rem;
  padding-inline-start: 1.5rem;
  color: var(--muted);
}
.steps [aria-current] {
  color: var(--ink);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}
.review {
  display: grid;
  gap: 0.7rem;
}
.review > div {
  padding-bottom: 0.65rem;
  border-bottom: 1px solid var(--line);
}
.review dd {
  margin: 0.15rem 0 0;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.consent {
  display: grid;
  justify-items: start;
  gap: 0.5rem;
  margin-top: 1.35rem;
}
.consent label {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
}
.consent input {
  flex: 0 0 auto;
  width: 1.2rem;
  height: 1.2rem;
  margin: 0.15em 0;
  accent-color: var(--accent);
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem;
  margin-top: 1.25rem;
}
.reference {
  overflow-wrap: anywhere;
}
.live {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
@media (max-width: 32rem) {
  .intake-panel .actions > .button {
    flex: 1 1 100%;
  }
}
</style>
