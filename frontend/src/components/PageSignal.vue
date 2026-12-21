<script setup lang="ts">
withDefaults(defineProps<{ motif?: 'terrain' | 'signal' | 'layers'; label: string }>(), {
  motif: 'signal',
})
</script>

<template>
  <div class="page-signal" aria-hidden="true">
    <div class="signal-caption">
      <span>{{ label }}</span><span>CIVYAN / FIG.</span>
    </div>
    <svg viewBox="0 0 360 146" fill="none" focusable="false">
      <path
        class="reference-lines"
        d="M25 35h310M25 73h310M25 111h310M75 15v116m70-116v116m70-116v116m70-116v116M25 28v14m-7-7h14m296 76h14m-7-7v14"
      />
      <ellipse
        cx="180"
        cy="73"
        rx="132"
        ry="45"
        transform="rotate(-9 180 73)"
        class="reference-lines"
        stroke-dasharray="2 5"
      />
      <g v-if="motif === 'terrain'">
        <path
          class="echo"
          d="M30 101c53 17 75-66 132-60s87 72 168 5M30 113c53 17 82-58 132-52s87 65 168 3M30 125c53 17 89-50 132-44s87 58 168 1M30 88c53 17 68-76 132-70s87 81 168 10"
        />
        <path d="M44 111l68-42 61 10 69-33 68 3" />
        <circle cx="112" cy="69" r="3" />
        <circle cx="242" cy="46" r="3" />
      </g>
      <g v-else-if="motif === 'layers'">
        <path class="echo" d="m75 71 105-45 106 45-106 46Zm0 17 105 46 106-46M75 71v17m211-17v17" />
        <path d="m75 54 105-45 106 45-106 46Zm62 0 43-19 45 19-45 19ZM180 100v34" />
        <circle cx="75" cy="54" r="3" />
        <circle cx="286" cy="54" r="3" />
      </g>
      <g v-else>
        <path
          class="echo"
          d="M26 40h58l36 32h32m56 0h45l37-36h44M26 107h61l36-35m130 0 38 29h43M180 104v27m0-118v29"
        />
        <path d="M26 73h126m56 0h126m-182-31h56v62h-56zM168 73l11 11 15-23" />
        <circle cx="26" cy="73" r="3" />
        <circle cx="334" cy="73" r="3" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.page-signal {
  min-width: 0;
  color: var(--page-signal, var(--spectrum-blue));
  background:
    radial-gradient(
      ellipse at 60% 48%,
      color-mix(in srgb, var(--page-glow, var(--glow-blue)) 40%, transparent),
      transparent 76%
    ),
    color-mix(in srgb, var(--panel) 64%, transparent);
  border: 1px solid color-mix(in srgb, var(--page-signal, var(--spectrum-blue)) 35%, var(--line));
  border-radius: 17px;
  box-shadow: 0 18px 50px var(--glass-shadow);
}
.signal-caption {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 5px 12px;
  padding: 11px 15px;
  border-bottom: 1px solid var(--line);
  color: var(--muted);
  font: 0.65rem/1.5 var(--mono);
  letter-spacing: 0.11em;
  text-transform: uppercase;
}
.page-signal svg {
  display: block;
  width: 100%;
  padding: 8px;
  stroke: currentColor;
  stroke-width: 1.15;
}
.page-signal circle {
  fill: var(--panel);
}
.reference-lines {
  opacity: 0.28;
}
.echo {
  opacity: 0.58;
}
</style>
