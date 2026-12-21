<script setup lang="ts">
import { useId } from 'vue'

const id = useId()
const peak = (x: number, y: number, px: number, py: number, width: number, depth: number) =>
  Math.exp(-(((x - px) / width) ** 2 + ((y - py) / depth) ** 2))

const terrain = (x: number, y: number) => {
  const taper = Math.sin(Math.PI * x) * Math.sin(Math.PI * y)
  return (
    taper *
    (0.61 * peak(x, y, 0.26, 0.7, 0.2, 0.28) +
      0.39 * peak(x, y, 0.39, 0.23, 0.18, 0.19) +
      0.05 * Math.sin(x * 29 + y * 8) * Math.cos(y * 19)) *
    (1 - 0.62 * x)
  )
}
const project = (x: number, y: number, z = terrain(x, y)) =>
  [112 + 441 * x + 224 * y, 370 + 99 * x - 183 * y - 214 * z] as const
const pair = ([x, y]: readonly [number, number]) => `${x.toFixed(1)},${y.toFixed(1)}`
const line = (n: number, fn: (t: number) => readonly [number, number]) =>
  Array.from({ length: n + 1 }, (_, i) => pair(fn(i / n))).join(' ')
const cols = 30
const rows = 22
const tiles = Array.from({ length: cols * rows }, (_, i) => {
  const col = i % cols
  const row = rows - 1 - Math.floor(i / cols)
  const x = col / cols
  const y = row / rows
  const right = x + 1 / cols
  const far = y + 1 / rows
  const z = terrain(x, y)
  const slope = (terrain(right, far) - z) * 55
  const hue = 193 + x * 37 - z * 48
  return {
    points: [project(x, y), project(right, y), project(right, far), project(x, far)]
      .map(pair)
      .join(' '),
    dark: `hsl(${hue} 47% ${Math.max(11, 14 + z * 48 + slope)}%)`,
    light: `hsl(${hue} 50% ${Math.min(96, 93 - z * 35 + slope)}%)`,
  }
})
const crossSections = Array.from({ length: 14 }, (_, i) =>
  line(48, (x) => project(x, (i + 1) / 15)),
)
const route = (t: number, offset = 0) =>
  project(
    0.06 + t * 0.91,
    0.08 + 0.77 * t + 0.09 * Math.sin(t * 8.3 - 0.5) + offset,
    0.17 + 0.07 * t,
  )
const road = line(96, (t) => route(t))
const roadSides = [-0.022, 0.022].map((offset) => line(96, (t) => route(t, offset)))
const piers = [0.12, 0.25, 0.38, 0.51, 0.64, 0.77, 0.9].map((t) => {
  const x = 0.06 + t * 0.91
  const y = 0.08 + 0.77 * t + 0.09 * Math.sin(t * 8.3 - 0.5)
  return `M${pair(route(t))} L${pair(project(x, y))}`
})
const frontFace = [project(0, 0, 0), project(1, 0, 0), project(1, 0, -0.15), project(0, 0, -0.15)]
  .map(pair)
  .join(' ')
const rightFace = [project(1, 0, 0), project(1, 1, 0), project(1, 1, -0.15), project(1, 0, -0.15)]
  .map(pair)
  .join(' ')
const traces = [
  'M434 317l52-27 79 18 105-51 64 15 58-29h29',
  'M460 369l75-36 56 13 61-30 70 14 55-27h42',
  'M480 400l85-41 70 16 70-35 42 10 54-27h19',
  'M554 260l58-30v-56l33-16',
  'M616 281l42-19v-38l78-39v-28',
  'M659 363l36-18v-26l33-18',
] as const
const nodes = [
  [821, 243],
  [819, 303],
  [820, 323],
  [645, 158],
  [736, 157],
  [661, 262],
] as const
</script>

<template>
  <svg class="convergence-scene" viewBox="0 0 870 565" fill="none" aria-hidden="true">
    <defs>
      <radialGradient :id="`${id}-plume`">
        <stop stop-color="var(--scene-glow)" stop-opacity=".55" />
        <stop offset="1" stop-color="var(--scene-glow)" stop-opacity="0" />
      </radialGradient>
      <radialGradient :id="`${id}-chip-glow`">
        <stop stop-color="var(--scene-orchid)" stop-opacity=".35" />
        <stop offset="1" stop-color="var(--scene-orchid)" stop-opacity="0" />
      </radialGradient>
      <linearGradient :id="`${id}-strata`" x2="1" y2="1">
        <stop stop-color="var(--scene-edge)" />
        <stop offset="1" stop-color="var(--scene-plane)" />
      </linearGradient>
      <linearGradient
        :id="`${id}-signal`"
        x1="140"
        x2="790"
        y1="430"
        y2="165"
        gradientUnits="userSpaceOnUse"
      >
        <stop stop-color="var(--scene-teal)" />
        <stop offset=".54" stop-color="var(--scene-blue)" />
        <stop offset="1" stop-color="var(--scene-orchid)" />
      </linearGradient>
      <linearGradient :id="`${id}-glass`" x2="1" y2="1">
        <stop stop-color="var(--scene-plate)" stop-opacity=".96" />
        <stop offset="1" stop-color="var(--scene-glow)" stop-opacity=".5" />
      </linearGradient>
    </defs>

    <ellipse cx="432" cy="331" rx="411" ry="216" :fill="`url(#${id}-plume)`" />
    <ellipse cx="668" cy="181" rx="201" ry="163" :fill="`url(#${id}-chip-glow)`" />

    <g class="scene-orbits">
      <ellipse cx="454" cy="307" rx="354" ry="154" transform="rotate(-13 454 307)" />
      <ellipse
        cx="454"
        cy="307"
        rx="380"
        ry="176"
        transform="rotate(-13 454 307)"
        stroke-dasharray="3 8"
      />
      <ellipse cx="454" cy="307" rx="399" ry="197" transform="rotate(-13 454 307)" opacity=".42" />
      <path d="M56 344v-17m-8 9h16M784 108v-17m-8 9h16M756 433v-17m-8 9h16" />
    </g>
    <path d="M113 419 551 519 824 381 384 282Z" fill="var(--scene-plane)" opacity=".4" />
    <path
      d="M86 443 560 548 834 413M102 460l461 101 251-126M115 474l278 61M389 540v-18m-9 9h18"
      stroke="var(--scene-grid)"
      opacity=".52"
    />

    <g :fill="`url(#${id}-strata)`" stroke="var(--scene-grid)" stroke-width=".8">
      <polygon :points="frontFace" />
      <polygon :points="rightFace" />
    </g>
    <path
      d="M112 381l441 99 224-183M112 391l441 99 224-183M113 398l440 99 224-183"
      stroke="var(--scene-grid)"
      stroke-width=".75"
      opacity=".6"
    />
    <g>
      <polygon
        v-for="(tile, i) in tiles"
        :key="i"
        class="terrain-face"
        :points="tile.points"
        :fill="tile.dark"
        :style="{ '--scene-light-face': tile.light }"
        stroke="var(--scene-mesh)"
        stroke-width=".56"
        stroke-opacity=".37"
      />
      <polyline
        v-for="(section, i) in crossSections"
        :key="i"
        :points="section"
        stroke="var(--scene-teal)"
        stroke-width=".8"
        stroke-opacity=".38"
      />
      <path d="M112 370 553 469 777 286 336 187Z" stroke="var(--scene-teal)" opacity=".54" />
    </g>

    <g stroke-linecap="round">
      <path
        v-for="pier in piers"
        :key="pier"
        :d="pier"
        stroke="var(--scene-grid)"
        stroke-width="2.8"
      />
      <polyline :points="road" stroke="var(--scene-plane)" stroke-width="24" />
      <polyline :points="road" stroke="var(--scene-grid)" stroke-width="17" />
      <polyline :points="road" stroke="var(--scene-edge)" stroke-width="14" />
      <polyline
        v-for="edge in roadSides"
        :key="edge"
        :points="edge"
        :stroke="`url(#${id}-signal)`"
        stroke-width="1.5"
      />
      <polyline
        :points="road"
        :stroke="`url(#${id}-signal)`"
        stroke-width="1.65"
        stroke-dasharray="6 8"
      />
      <polyline
        class="road-signal"
        :points="road"
        stroke="var(--scene-beam)"
        stroke-width="3"
        pathLength="100"
      />
    </g>

    <g stroke-linejoin="round" :stroke="`url(#${id}-signal)`">
      <path v-for="trace in traces" :key="trace" :d="trace" stroke-width="1.55" opacity=".8" />
      <path
        class="data-signal"
        :d="traces[1]"
        stroke="var(--scene-beam)"
        stroke-width="2.2"
        pathLength="100"
      />
      <g v-for="[x, y] in nodes" :key="`${x},${y}`">
        <circle :cx="x" :cy="y" r="5.6" opacity=".55" />
        <circle :cx="x" :cy="y" r="2.2" fill="var(--scene-blue)" stroke="none" />
      </g>
    </g>

    <g transform="translate(524 214)">
      <path
        d="M0 0V-101M219-19V-120M112 34v-101"
        stroke="var(--scene-grid)"
        stroke-dasharray="3 5"
      />
      <g v-for="lift in [0, 25, 50, 75]" :key="lift" :transform="`translate(0 ${-lift})`">
        <path
          d="m0 0 112 34 107-53v11L112 45 0 11Z"
          fill="var(--scene-plane)"
          stroke="var(--scene-grid)"
        />
        <path
          d="m0 0 107-53 112 34-107 53Z"
          :fill="`url(#${id}-glass)`"
          :stroke="`url(#${id}-signal)`"
          stroke-width="1.3"
        />
        <path d="M17 7v4m9-1v4m9-1v4m9-1v4m112 6v5m8-9v5m8-9v5m8-9v5" stroke="var(--scene-blue)" />
      </g>
      <g transform="translate(0 -75)" stroke="var(--scene-orchid)">
        <path d="m40-4 70-34 71 21-70 35Z" stroke-opacity=".7" />
        <path d="m70-7 39-19 41 12-39 19Z" fill="var(--scene-orchid)" fill-opacity=".26" />
        <path d="m27-5 33-16m99-7 29 9m-85 46 40-20M106-38l1-15m74 36 15-7" />
      </g>
      <path d="M111-86v-55m-14 40 14-7 13 4-13 7Z" stroke="var(--scene-blue)" stroke-opacity=".7" />
      <circle cx="111" cy="-141" r="3" fill="var(--scene-blue)" />
    </g>

    <g class="scene-annotations">
      <path
        d="M115 201h80l52 32M717 64h58l36 20M699 415h74l35-17"
        fill="none"
        stroke="currentColor"
        stroke-width=".7"
      />
      <text x="115" y="188">01 / PHYSICAL TERRAIN</text>
      <text x="718" y="51">02 / COMPUTE</text>
      <text x="699" y="433">03 / DATA PATH</text>
      <text x="179" y="477" opacity=".7">Z / SECTION A—A</text>
    </g>
  </svg>
</template>

<style scoped>
.convergence-scene {
  --scene-glow: #24469a;
  --scene-orchid: #ae9bff;
  --scene-blue: #61bbff;
  --scene-teal: #6affdb;
  --scene-beam: #e0fffa;
  --scene-edge: #1b3555;
  --scene-plane: #050c1b;
  --scene-plate: #172f53;
  --scene-grid: #507da1;
  --scene-mesh: #568aac;
  --scene-label: #a1bdcf;

  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}
:root[data-theme='light'] .convergence-scene {
  --scene-glow: #9dbdf6;
  --scene-orchid: #6445aa;
  --scene-blue: #175f9f;
  --scene-teal: #047d71;
  --scene-beam: #fff;
  --scene-edge: #d3e2f5;
  --scene-plane: #90adcb;
  --scene-plate: #f0f8ff;
  --scene-grid: #5b7d9d;
  --scene-mesh: #38798a;
  --scene-label: #32506a;
}
:root[data-theme='light'] .convergence-scene .terrain-face {
  fill: var(--scene-light-face);
}
.scene-orbits {
  stroke: var(--scene-grid);
  stroke-width: 0.8;
  opacity: 0.52;
}
.scene-annotations {
  color: var(--scene-label);
  fill: currentColor;
  font: 10px var(--mono);
  letter-spacing: 1.5px;
}
.road-signal {
  stroke-dasharray: 6 94;
  animation: road-flow 8s linear infinite;
}
@keyframes road-flow {
  to {
    stroke-dashoffset: -100;
  }
}
@media (max-width: 720px), (prefers-reduced-motion: reduce) {
  .road-signal,
  .data-signal {
    animation: none;
  }
}
</style>
