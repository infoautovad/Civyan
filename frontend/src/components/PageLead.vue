<script setup lang="ts">
import PageSignal from './PageSignal.vue'

defineProps<{
  title: string
  eyebrow: string
  summary?: string
  motif?: 'terrain' | 'signal' | 'layers'
  diagram: string
}>()
</script>

<template>
  <header class="page-lead">
    <div class="shell">
      <slot name="breadcrumb" />
      <div class="page-lead-grid">
        <div>
          <p class="eyebrow">{{ eyebrow }}</p>
          <h1>{{ title }}</h1>
          <p v-if="summary">{{ summary }}</p>
          <slot />
        </div>
        <PageSignal :motif="motif" :label="diagram" />
      </div>
    </div>
  </header>
</template>
