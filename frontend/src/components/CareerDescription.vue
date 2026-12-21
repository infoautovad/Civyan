<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ body: string }>()
type Block = { type: 'heading' | 'paragraph'; text: string } | { type: 'list'; items: string[] }

const blocks = computed(() => {
  const result: Block[] = []
  for (const paragraph of props.body.trim().split(/\r?\n[ \t]*\r?\n/)) {
    let active: Block | undefined
    for (const rawLine of paragraph.split(/\r?\n/)) {
      const line = rawLine.trim()
      if (!line) continue
      const heading = /^##\s+(.+)$/.exec(line)?.[1]
      const bullet = /^[•-]\s+(.+)$/.exec(line)?.[1]
      if (heading) {
        result.push({ type: 'heading', text: heading })
        active = undefined
        continue
      }
      if (bullet && active?.type === 'list') {
        active.items.push(bullet)
      } else if (!bullet && active?.type === 'paragraph') {
        active.text += `\n${line}`
      } else {
        active = bullet ? { type: 'list', items: [bullet] } : { type: 'paragraph', text: line }
        result.push(active)
      }
    }
  }
  return result
})
</script>

<template>
  <div class="career-description">
    <template v-for="(block, index) in blocks" :key="index">
      <h2 v-if="block.type === 'heading'">{{ block.text }}</h2>
      <ul v-else-if="block.type === 'list'">
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex">{{ item }}</li>
      </ul>
      <p v-else>{{ block.text }}</p>
    </template>
  </div>
</template>

<style scoped>
.career-description {
  overflow-wrap: anywhere;
}
.career-description h2 {
  font-size: clamp(1.25rem, 2.2vw, 1.65rem);
  margin-bottom: 0.65rem;
}
.career-description h2:not(:first-child) {
  border-top: 1px solid var(--line);
  margin-top: clamp(1.35rem, 3vw, 2.2rem);
  padding-top: clamp(1.2rem, 2.5vw, 1.8rem);
}
.career-description p {
  white-space: pre-line;
}
.career-description p + p {
  margin-top: 0.65rem;
}
.career-description ul {
  padding-inline-start: 1.25rem;
  line-height: 1.65;
}
.career-description li + li {
  margin-top: 0.42rem;
}
.career-description li::marker {
  color: var(--page-signal, var(--accent));
}
</style>
