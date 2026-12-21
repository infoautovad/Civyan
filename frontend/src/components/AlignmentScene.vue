<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ mode?: 'convergence' | 'terrain' | 'network' | 'alignment' }>()
const uid = useId()
const ridge = (x: number, y: number, a: number, b: number, sx: number, sy: number) =>
  Math.exp(-(((x - a) / sx) ** 2 + ((y - b) / sy) ** 2))
const height = (x: number, y: number) =>
  0.67 * ridge(x, y, 0.23, 0.55, 0.13, 0.32) +
  0.38 * ridge(x, y, 0.43, 0.89, 0.18, 0.15) +
  0.23 * ridge(x, y, 0.74, 0.53, 0.27, 0.25) +
  0.08 * Math.sin(x * 22 + y * 6) ** 2 * Math.sin(y * 12) ** 2
const p = (x: number, y: number, z = height(x, y)) =>
  [151 + x * 748 + y * 220, 454 + x * 95 - y * 402 - z * 252] as const
const xy = (point: readonly [number, number]) => point.map((n) => n.toFixed(1)).join(',')
const points = (count: number, fn: (t: number) => readonly [number, number]) =>
  Array.from({ length: count + 1 }, (_, i) => xy(fn(i / count))).join(' ')
const cols = 32,
  rows = 25
const mesh = Array.from({ length: cols * rows }, (_, i) => {
  const c = i % cols,
    r = rows - 1 - Math.floor(i / cols)
  const x = c / cols,
    y = r / rows,
    xx = (c + 1) / cols,
    yy = (r + 1) / rows
  const h = height(x, y),
    shade = (height(xx, yy) - h) * 32
  const hue = 203 - h * 22
  return {
    x,
    path: [p(x, y), p(xx, y), p(xx, yy), p(x, yy)].map(xy).join(' '),
    darkFill: `hsl(${hue} ${33 + h * 25}% ${Math.max(7, 10 + h * 20 + shade)}%)`,
    lightFill: `hsl(${hue} ${40 + h * 18}% ${Math.min(96, 91 - h * 24 + shade)}%)`,
  }
})
const crossSections = Array.from({ length: 22 }, (_, i) => points(70, (x) => p(x, (i + 1) / 23)))
const roadX = (t: number) => 0.45 + 0.23 * t + 0.082 * Math.sin(t * 7.7 - 1.15)
const roadZ = (t: number) => 0.225 + 0.125 * t + 0.028 * Math.sin(t * 8)
const road = (t: number, offset = 0) => p(roadX(t) + offset, t, roadZ(t))
const pillars = [0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92]
  .flatMap((t) =>
    [-0.013, 0.013].map((o) => ({ top: xy(road(t, o)), bottom: xy(p(roadX(t) + o, t)), t })),
  )
  .filter(({ t }) => roadZ(t) > height(roadX(t), t) + 0.024)
const routes = [
  'M652 294h99l35-39h106l39-49h171',
  'M708 335h112l49-57h90l32 32h111',
  'M751 383h112l37-41h87l42 48h97',
  'M785 421h119l38-43h54l42 50h60',
  'M832 460h139l31-31h116',
  'M746 253h54l48-55h103l41-45h106',
  'M810 232h78l34-36h51',
  'M922 342v-43l38-44v-49',
  'M921 460v-34l-24-25v-28',
]
const terminals = [
  [1102, 206],
  [1102, 310],
  [1126, 390],
  [1098, 428],
  [1118, 429],
  [1098, 153],
  [973, 196],
  [960, 206],
  [897, 373],
  [892, 255],
  [987, 342],
  [1029, 390],
]
</script>

<template>
  <svg
    class="alignment-art"
    viewBox="130 48 1010 525"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient
        :id="`${uid}-road`"
        x1="427"
        y1="490"
        x2="906"
        y2="135"
        gradientUnits="userSpaceOnUse"
      >
        <stop stop-color="var(--road-start)" />
        <stop offset=".48" stop-color="var(--road-middle)" />
        <stop offset="1" stop-color="var(--road-end)" />
      </linearGradient>
      <linearGradient :id="`${uid}-links`">
        <stop stop-color="var(--network-start)" stop-opacity=".3" />
        <stop offset=".7" stop-color="var(--network-middle)" />
        <stop offset="1" stop-color="var(--network-end)" stop-opacity=".65" />
      </linearGradient>
      <radialGradient :id="`${uid}-halo`">
        <stop stop-color="var(--scene-halo)" stop-opacity=".36" />
        <stop offset="1" stop-color="var(--scene-halo)" stop-opacity="0" />
      </radialGradient>
    </defs>
    <ellipse cx="695" cy="332" rx="475" ry="206" :fill="`url(#${uid}-halo)`" />
    <g stroke="var(--scene-grid)" stroke-width=".7" opacity=".23">
      <path v-for="i in 19" :key="`h-${i}`" :d="`M${-440 + i * 54} ${551 + i * 8} l750 -448`" />
      <path v-for="i in 17" :key="`v-${i}`" :d="`M${80 + i * 14} ${120 + i * 22} l980 124`" />
    </g>
    <g v-if="mode !== 'network'" :opacity="mode === 'alignment' ? '.39' : '1'">
      <polygon
        v-for="(face, i) in mesh"
        :key="i"
        class="terrain-face"
        :points="face.path"
        :fill="face.darkFill"
        :style="{ '--face-light': face.lightFill }"
        :stroke="face.x < 0.56 ? 'var(--terrain-edge)' : 'var(--network-edge)'"
        stroke-opacity=".33"
        stroke-width=".66"
      />
      <polyline
        v-for="(line, index) in crossSections"
        :key="index"
        :points="line"
        stroke="var(--terrain-contour)"
        stroke-width=".8"
        opacity=".35"
      />
    </g>
    <g
      v-if="mode !== 'terrain'"
      stroke-linejoin="round"
      :opacity="mode === 'alignment' ? '.27' : '.84'"
    >
      <path
        v-for="(line, i) in routes"
        :key="line"
        :d="line"
        :stroke="`url(#${uid}-links)`"
        :stroke-width="i % 3 === 0 ? 1.6 : 1"
      />
      <path
        class="data-signal"
        :d="routes[1]"
        stroke="var(--network-signal)"
        stroke-width="2.1"
        pathLength="100"
      />
      <g v-for="[x, y] in terminals" :key="`${x},${y}`">
        <circle :cx="x" :cy="y" r="5.6" stroke="var(--network-end)" stroke-opacity=".38" />
        <circle :cx="x" :cy="y" r="2.3" fill="var(--network-node)" />
      </g>
      <path
        d="M985 129h49v38h-49zM991 135h37v26h-37zM1000 130v-8m9 8v-8m9 8v-8m9 8v-8m-27 53v-8m9 8v-8m9 8v-8m9 8v-8"
        stroke="var(--network-end)"
        stroke-width=".9"
      />
    </g>
    <g v-if="mode !== 'network'">
      <path
        v-for="pillar in pillars"
        :key="pillar.top"
        :d="`M${pillar.top} L${pillar.bottom}`"
        stroke="var(--road-support)"
        stroke-width="2"
        opacity=".7"
      />
      <polyline
        :points="points(110, (t) => road(t))"
        stroke="var(--road-shadow)"
        stroke-width="26"
      />
      <polyline :points="points(110, (t) => road(t))" stroke="var(--road-edge)" stroke-width="20" />
      <polyline :points="points(110, (t) => road(t))" stroke="var(--road-deck)" stroke-width="16" />
      <polyline
        :points="points(110, (t) => road(t, -0.013))"
        :stroke="`url(#${uid}-road)`"
        stroke-width="1.5"
      />
      <polyline
        :points="points(110, (t) => road(t, 0.013))"
        :stroke="`url(#${uid}-road)`"
        stroke-width="1.5"
      />
      <polyline
        :points="points(110, (t) => road(t))"
        :stroke="`url(#${uid}-road)`"
        stroke-width="1.9"
        stroke-dasharray="8 8"
      />
    </g>
    <g
      fill="var(--scene-annotation)"
      font-family="Consolas, monospace"
      font-size="10"
      letter-spacing="2"
    >
      <path
        d="M442 188h59l16 16M1011 468h66v-20"
        fill="none"
        stroke="var(--scene-grid)"
        stroke-width=".65"
      />
      <text x="442" y="181">01 / TOPOGRAPHIC SURFACE</text>
      <text x="1011" y="485">02 / DATA PLANE</text>
      <text x="838" y="111" opacity=".62">CIV—YAN / SYSTEM STUDY</text>
      <text x="476" y="512" opacity=".6">0+000</text>
    </g>
  </svg>
</template>

<style scoped>
.alignment-art {
  --scene-halo: #2570a0;
  --scene-grid: #4689a2;
  --scene-annotation: #a3d8e6;
  --terrain-edge: #4ba1a0;
  --terrain-contour: #77c2c3;
  --road-support: #8bacb5;
  --road-shadow: #050d18;
  --road-edge: #455962;
  --road-deck: #11252e;
  --road-start: #f2f4d0;
  --road-middle: #7ae9e5;
  --road-end: #17b9ff;
  --network-start: #27bbbb;
  --network-middle: #24bbf4;
  --network-end: #67e9ed;
  --network-edge: #327eaa;
  --network-signal: #bafcff;
  --network-node: #9cf9ff;
}
:root[data-theme='light'] .alignment-art {
  --scene-halo: #82c5da;
  --scene-grid: #376881;
  --scene-annotation: #355b70;
  --terrain-edge: #237582;
  --terrain-contour: #438d9a;
  --road-support: #4c7486;
  --road-shadow: #96b2c4;
  --road-edge: #426576;
  --road-deck: #ecf6fb;
  --road-start: #006e84;
  --road-middle: #007784;
  --road-end: #087ab3;
  --network-start: #087986;
  --network-middle: #096f9c;
  --network-end: #167a98;
  --network-edge: #427aa1;
  --network-signal: #053d57;
  --network-node: #176f96;
}
:root[data-theme='light'] .terrain-face {
  fill: var(--face-light);
}
</style>
