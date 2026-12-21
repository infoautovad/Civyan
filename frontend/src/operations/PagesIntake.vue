<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PageLead from '../components/PageLead.vue'

const route = useRoute()
const recruitment = computed(() => route.name === 'job-application' || route.name === 'talent')
</script>

<template>
  <div class="interior" :data-tone="recruitment ? 'violet' : 'teal'">
    <PageLead
      :eyebrow="recruitment ? 'CIVYAN / CAREERS' : 'CIVYAN / GET IN TOUCH'"
      :title="String(route.meta.title)"
      diagram="CIVYAN contact"
    />
    <section class="shell interior-section">
      <div class="content-panel reading-panel">
        <h2>Online submissions are unavailable</h2>
        <p>This site does not accept messages, registrations, applications, or uploads.</p>
        <div class="actions">
          <RouterLink v-if="recruitment" class="button" to="/careers">Browse Careers</RouterLink>
          <RouterLink v-else class="button" to="/services">Browse Services</RouterLink>
        </div>
      </div>
    </section>
  </div>
</template>
