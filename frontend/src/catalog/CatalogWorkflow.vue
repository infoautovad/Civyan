<script setup lang="ts">
import type { DivisionSlug, Workflow } from './data'

defineProps<{
  discipline: DivisionSlug | 'catalog'
  label: string
  steps: Workflow
}>()
</script>

<template>
  <figure class="trace">
    <figcaption class="trace-caption eyebrow">
      <span>{{ label }}</span><span class="trace-count" aria-hidden="true">01 — 03</span>
    </figcaption>
    <svg viewBox="0 0 480 156" fill="none" aria-hidden="true" focusable="false">
      <path
        class="trace-grid"
        d="M0 39h480M0 78h480M0 117h480M60 0v156M120 0v156M180 0v156M240 0v156M300 0v156M360 0v156M420 0v156"
      />
      <g v-if="discipline === 'engineering'">
        <path
          class="trace-secondary"
          d="M0 118c55 0 72-31 117-43s97 14 146 4S378 18 480 22M0 139c55 0 72-31 117-43s97 14 146 4 115-61 217-57M0 150c62 0 98-30 135-32s77 17 130 3 133-58 215-58"
        />
        <path class="trace-primary" d="M0 128c55 0 72-31 117-43s97 14 146 4S378 28 480 32" />
        <path class="trace-secondary" d="M90 73v44m150-48v38m150-87v43" />
        <circle class="trace-point" cx="90" cy="94" r="4" />
        <circle class="trace-point" cx="240" cy="92" r="4" />
        <circle class="trace-point" cx="390" cy="41" r="4" />
      </g>
      <g v-else-if="discipline === 'geospatial'">
        <path
          class="trace-secondary"
          d="m60 93 183-67 177 62-181 66L60 93Zm0-20 183-67 177 62-181 66L60 73Z"
        />
        <path class="trace-primary" d="m60 54 183-67 177 62-181 66L60 54Z" />
        <path
          class="trace-secondary"
          d="m122 76 181-66m-121 86L365 29M123 31l180 64m-120-87 181 65"
        />
        <circle class="trace-point" cx="181" cy="53" r="4" />
        <circle class="trace-point" cx="242" cy="75" r="4" />
        <circle class="trace-point" cx="303" cy="51" r="4" />
      </g>
      <g v-else-if="discipline === 'software'">
        <path
          class="trace-secondary"
          d="M0 37h98l42 41h58m84 0h62l38 38h98M0 119h98l42-41m204 0 38-42h98M240 0v42m0 72v42"
        />
        <path
          class="trace-primary"
          d="M0 78h198m84 0h198M198 50h84v56h-84zM218 74l-7 4 7 4m44-8 7 4-7 4m-18-14-8 20"
        />
        <circle class="trace-point" cx="98" cy="78" r="4" />
        <circle class="trace-point" cx="240" cy="50" r="4" />
        <circle class="trace-point" cx="382" cy="78" r="4" />
      </g>
      <g v-else-if="discipline === 'labs'">
        <ellipse
          class="trace-secondary"
          cx="240"
          cy="78"
          rx="150"
          ry="43"
          transform="rotate(-16 240 78)"
        />
        <ellipse
          class="trace-secondary"
          cx="240"
          cy="78"
          rx="150"
          ry="43"
          transform="rotate(16 240 78)"
        />
        <ellipse class="trace-primary" cx="240" cy="78" rx="84" ry="68" />
        <circle class="trace-point" cx="156" cy="78" r="4" />
        <circle class="trace-point" cx="240" cy="78" r="7" />
        <circle class="trace-point" cx="324" cy="78" r="4" />
      </g>
      <g v-else>
        <path
          class="trace-secondary"
          d="M0 38h101l92 84h165l51-47h71M0 120h101l93-82h152l63 37M0 98h65l91 46h122m-47-124h105l59 38h85"
        />
        <path class="trace-primary" d="M0 78h111l29-30h85l29 30h226" />
        <circle class="trace-point" cx="111" cy="78" r="4" />
        <circle class="trace-point" cx="225" cy="48" r="4" />
        <circle class="trace-point" cx="409" cy="78" r="4" />
      </g>
    </svg>
    <ol class="trace-steps" role="list">
      <li v-for="(step, index) in steps" :key="step">
        <span aria-hidden="true">0{{ index + 1 }}</span
        >{{ step }}
      </li>
    </ol>
  </figure>
</template>

<style scoped>
.trace {
  min-width: 0;
  margin: 0;
  border: 1px solid color-mix(in srgb, var(--page-signal, var(--spectrum-blue)) 34%, var(--line));
  border-radius: 17px;
  background: linear-gradient(145deg, var(--panel-2), var(--panel));
  box-shadow: 0 18px 50px var(--glass-shadow);
  overflow: clip;
  align-self: start;
}
.trace-caption {
  display: flex;
  justify-content: space-between;
  gap: 0.75rem;
  margin: 0;
  padding: 0.8rem 1rem;
  border-bottom: 1px solid var(--line);
}
.trace-count {
  color: var(--muted);
  white-space: nowrap;
}
.trace > svg {
  display: block;
  width: 100%;
  background: var(--bg);
  background: radial-gradient(
    ellipse at center,
    color-mix(in srgb, var(--page-glow, var(--glow-blue)) 44%, var(--bg)),
    var(--bg) 78%
  );
}
.trace-grid {
  stroke: var(--line);
  stroke-width: 1;
}
.trace-secondary {
  stroke: var(--page-signal, var(--spectrum-blue));
  stroke-width: 1.25;
  opacity: 0.46;
}
.trace-primary {
  stroke: var(--page-signal, var(--spectrum-blue));
  stroke-width: 2;
}
.trace-point {
  stroke: var(--page-signal, var(--spectrum-blue));
  stroke-width: 2;
  fill: var(--panel);
}
.trace-steps {
  margin: 0;
  padding: 0;
  list-style: none;
}
.trace-steps li {
  display: grid;
  grid-template-columns: 2.4em minmax(0, 1fr);
  gap: 0.5rem;
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--line);
  line-height: 1.4;
  font-size: 0.9rem;
}
.trace-steps span {
  color: var(--accent);
  font-family: ui-monospace, monospace;
}
</style>
