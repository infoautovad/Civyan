<script setup lang="ts">
import { ref } from 'vue'
import AlignmentScene from '../components/AlignmentScene.vue'
import ConvergenceScene from '../components/ConvergenceScene.vue'

const brandMark = `${import.meta.env.BASE_URL}civyan-mark.png`

const divisions = [
  {
    slug: 'engineering',
    code: '01',
    name: 'Engineering',
    color: 'blue',
    description: 'Civil design for roads, sites, water and the infrastructure that connects them.',
    motif:
      'M3 42 21 24h15L58 5M3 54 28 29h14L70 3M5 30 18 17h15L51 1M9 49l8 5m14-25 8 5m5-12 8 5m5-12 8 5',
  },
  {
    slug: 'geospatial',
    code: '02',
    name: 'Geospatial',
    color: 'green',
    description: 'Spatial data, remote sensing and mapping that reveal what changes across places.',
    motif: 'm5 21 31-16 31 16-31 16zM5 29l31 16 31-16M5 37l31 16 31-16M23 22l13-7 13 7-13 7z',
  },
  {
    slug: 'software',
    code: '03',
    name: 'Software',
    color: 'cyan',
    description:
      'Independent application, cloud, enterprise and data engineering across industries.',
    motif:
      'M7 10h22v18H7zm36 0h22v18H43zM23 38h26v14H23zM18 28v6h18v4m18-10v6H36M1 18h6m58 0h6M13 16h10m26 0h10m-29 28h12',
  },
  {
    slug: 'labs',
    code: '04',
    name: 'Labs',
    color: 'purple',
    description: 'Research concepts at the edge of computational design and intelligent systems.',
    motif: 'M36 3l28 15v20L36 54 8 38V18zm0 0v51M8 18l56 20m0-20L8 38m28-23 16 9v9l-16 9-16-9v-9z',
  },
] as const
const layers = [
  {
    label: 'Combined',
    value: 'convergence',
    description: 'The corridor connects a modeled site to a conceptual data network.',
  },
  {
    label: 'Terrain',
    value: 'terrain',
    description: 'A modeled surface and elevated roadway show grade relative to terrain.',
  },
  {
    label: 'Alignment',
    value: 'alignment',
    description:
      'The centerline and deck edges highlight the relationship between route geometry and supporting structures.',
  },
  {
    label: 'Digital',
    value: 'network',
    description:
      'Conceptual data pathways branch from the corridor into a connected digital system.',
  },
] as const
const layer = ref<(typeof layers)[number]>(layers[0])
const process = [
  ['Discover', 'Define the business or infrastructure problem with its owners.'],
  ['Analyze', 'Check baseline information, dependencies, risks and constraints.'],
  ['Design', 'Compare options against measurable acceptance criteria.'],
  ['Develop', 'Build the deliverables and document key assumptions.'],
  ['Validate', 'Review performance, usability and compliance with the agreed brief.'],
  ['Deliver', 'Hand over outputs, operating instructions and known limitations.'],
  ['Evolve', 'Use feedback and operational evidence to guide improvements.'],
] as const
const industries = [
  [
    '01',
    'Transportation & infrastructure',
    'Corridor planning, design documentation and asset data.',
  ],
  ['02', 'Water & environment', 'Drainage, terrain interpretation and watershed monitoring.'],
  [
    '03',
    'Government & utilities',
    'Geospatial inventories and modernization of service workflows.',
  ],
  ['04', 'Manufacturing & logistics', 'Enterprise integration, operational data and automation.'],
  [
    '05',
    'Retail & financial services',
    'Digital experiences, resilient integrations and data controls.',
  ],
  ['06', 'Technology & startups', 'Product engineering, platforms and scalable software.'],
] as const
const software = [
  ['Application Development', 'web-development'],
  ['Cloud and DevOps', 'devops'],
  ['Cybersecurity', 'cybersecurity'],
  ['SAP and Enterprise Solutions', 'sap-and-erp'],
  ['Data and Artificial Intelligence', 'applied-ai'],
  ['Digital Transformation', 'digital-transformation'],
] as const
</script>

<template>
  <section class="hero">
    <div class="shell hero-content">
      <div class="hero-copy">
        <p class="eyebrow">
          <span class="signal" aria-hidden="true"></span> ENGINEERING × TECHNOLOGY
        </p>
        <h1>Designing the World.<br /><span>Coding the Future.</span></h1>
        <p class="hero-description">
          CIVYAN brings together civil engineering, geospatial intelligence and advanced software
          development to create smarter infrastructure, powerful digital solutions and intelligent
          technologies for a rapidly evolving world.
        </p>
        <div class="actions">
          <v-btn class="hero-button" to="/services" color="primary" size="large"
            >Explore Our Solutions <span aria-hidden="true">↗</span></v-btn
          >
          <v-btn class="hero-button" to="/technology" variant="outlined" size="large"
            >Discover Our Technology <span aria-hidden="true">→</span></v-btn
          >
        </div>
      </div>
      <div class="hero-scene" aria-hidden="true">
        <div class="scene-frame">
          <div class="scene-bar">
            <span>FIG. 01 / CONVERGENCE MODEL</span><span>CONCEPT STUDY</span>
          </div>
          <ConvergenceScene />
          <div class="scene-key">
            <span><i></i> Terrain</span><span><i></i> Alignment</span><span><i></i> Compute</span>
          </div>
        </div>
      </div>
    </div>
    <div class="shell hero-rail">
      <a href="#convergence"><span aria-hidden="true">↓</span> SCROLL TO EXPLORE</a
      ><span>PHYSICAL <b>─────────</b> DIGITAL</span><span>CV / 001</span>
    </div>
  </section>

  <section id="convergence" class="section convergence shell">
    <div class="section-heading">
      <div>
        <p class="eyebrow">01 / THE CONVERGENCE</p>
        <h2>Where Engineering<br />Meets Intelligence.</h2>
      </div>
      <p class="muted">
        Good infrastructure starts with a clear understanding of the physical world. Good software
        makes that understanding useful, repeatable and available to the people who need it.
      </p>
    </div>
    <div class="convergence-grid">
      <div class="convergence-side">
        <svg viewBox="0 0 124 64" class="convergence-symbol" fill="none" aria-hidden="true">
          <path
            d="M1 43c28 2 28-29 54-29s37 23 68 23M1 51c29 2 31-23 56-23s37 19 66 19M1 60c27 2 35-20 58-20s32 18 64 18M1 32c25 3 28-31 50-31s40 26 72 26"
          />
          <path d="m9 52 24-19 20 1 32-19 30 1" stroke-dasharray="3 4" />
        </svg>
        <p class="eyebrow">CIV / PHYSICAL</p>
        <h3>The Physical World</h3>
        <p>Transportation, land development, water resources and geospatial environments.</p>
      </div>
      <div class="convergence-core" aria-hidden="true">
        <span></span>
        <div class="core-emblem"><img :src="brandMark" alt="" width="50" height="50" /></div>
        <span></span>
      </div>
      <div class="convergence-side">
        <svg viewBox="0 0 124 64" class="convergence-symbol" fill="none" aria-hidden="true">
          <path d="M3 32h32l19-20h41M35 32l19 20h41M43 32h51l14 10h13M68 32l13-10h27" />
          <path d="M63 14v8h14M63 50v-8h14" stroke-dasharray="3 4" />
          <circle cx="4" cy="32" r="3" />
          <circle cx="96" cy="12" r="3" />
          <circle cx="96" cy="52" r="3" />
          <circle cx="120" cy="42" r="3" />
        </svg>
        <p class="eyebrow">YAN / DIGITAL</p>
        <h3>The Digital World</h3>
        <p>
          Applications, cloud, enterprise systems, cybersecurity, data and artificial intelligence.
        </p>
      </div>
    </div>
  </section>

  <section class="section division-section">
    <div class="shell">
      <div class="section-heading">
        <div>
          <p class="eyebrow">02 / OUR DIVISIONS</p>
          <h2>Four disciplines.<br />One company.</h2>
        </div>
        <RouterLink class="text-link" to="/services"
          >View all services <span aria-hidden="true">↗</span></RouterLink
        >
      </div>
      <div class="division-grid">
        <RouterLink
          v-for="division in divisions"
          :key="division.slug"
          :to="`/divisions/${division.slug}`"
          class="division-tile"
          :class="division.color"
        >
          <span class="eyebrow tile-index">DIV / {{ division.code }}</span>
          <div class="tile-graphic" aria-hidden="true">
            <svg viewBox="0 0 122 90" width="190" height="140" fill="none">
              <ellipse
                cx="62"
                cy="46"
                rx="57"
                ry="25"
                transform="rotate(-24 62 46)"
                opacity=".42"
              />
              <ellipse
                cx="62"
                cy="46"
                rx="48"
                ry="19"
                transform="rotate(-24 62 46)"
                opacity=".32"
                stroke-dasharray="2 4"
              />
              <path d="M1 70h120M62 2v86M9 10v12m-6-6h12m94 57v12m-6-6h12" opacity=".27" />
              <g transform="translate(26 15)">
                <path
                  :d="division.motif"
                  class="graphic-echo"
                  transform="translate(0 6)"
                  opacity=".28"
                />
                <path :d="division.motif" stroke-width="1.4" />
              </g>
            </svg>
          </div>
          <div class="tile-copy">
            <h3>CIVYAN {{ division.name }}</h3>
            <p>{{ division.description }}</p>
          </div>
          <span class="tile-link"
            >Explore {{ division.name }} <span aria-hidden="true">↗</span></span
          >
        </RouterLink>
      </div>
    </div>
  </section>

  <section class="section shell feature-grid">
    <div>
      <p class="eyebrow">03 / INFRASTRUCTURE DESIGN</p>
      <h2>Engineering a Better Physical World.</h2>
      <p class="muted">
        Road alignments, grading, drainage and mapping are decisions with consequences beyond the
        drawing sheet. Explore how those layers relate in an illustrative corridor.
      </p>
      <RouterLink to="/divisions/engineering" class="text-link"
        >Explore Engineering <span aria-hidden="true">↗</span></RouterLink
      >
    </div>
    <figure class="technical-figure">
      <div class="figure-bar">
        <span>ALIGNMENT EXPLORER</span><span>ILLUSTRATIVE · NOT FOR DESIGN</span>
      </div>
      <AlignmentScene :mode="layer.value" />
      <figcaption>
        <div class="chip-group" aria-label="Illustration layer">
          <button
            v-for="item in layers"
            :key="item.value"
            type="button"
            class="chip"
            :aria-pressed="layer.value === item.value"
            @click="layer = item"
          >
            {{ item.label }}
          </button>
        </div>
        <p class="muted" aria-live="polite">{{ layer.description }}</p>
      </figcaption>
    </figure>
  </section>

  <section class="section software-section">
    <div class="shell feature-grid">
      <div>
        <p class="eyebrow">04 / SOFTWARE & ENTERPRISE</p>
        <h2>Building the Digital World of Tomorrow.</h2>
        <p class="muted">
          From web and mobile applications to cloud infrastructure, enterprise systems,
          cybersecurity and artificial intelligence, CIVYAN develops technology solutions designed
          to solve complex business challenges and support digital transformation.
        </p>
        <RouterLink to="/divisions/software" class="text-link"
          >Explore CIVYAN Software <span aria-hidden="true">↗</span></RouterLink
        >
      </div>
      <div class="service-trace" role="group" aria-label="Software capabilities">
        <div class="trace-header" aria-hidden="true">
          <span>SOFTWARE CAPABILITIES</span><span>06 AREAS</span>
        </div>
        <RouterLink v-for="([title, slug], i) in software" :key="slug" :to="`/services/${slug}`"
          ><span class="trace-id">S.0{{ i + 1 }}</span
          ><span>{{ title }}</span
          ><span aria-hidden="true">↗</span></RouterLink
        >
      </div>
    </div>
  </section>

  <section class="section shell tech-preview">
    <div>
      <p class="eyebrow">05 / TECHNOLOGY ECOSYSTEM</p>
      <h2>Powered by Technology.<br />Driven by Innovation.</h2>
      <p class="muted">
        Explore candidate tools by discipline and learn what they’re useful for, from engineering
        surfaces and GIS to application runtimes, data pipelines and ML evaluation.
      </p>
      <div class="actions">
        <RouterLink class="button" to="/technology">Explore Our Technologies ↗</RouterLink
        ><RouterLink class="button button-outline" to="/contact"
          >Discuss Your Requirements</RouterLink
        >
      </div>
    </div>
    <div class="technology-traces" aria-label="Example technology categories">
      <RouterLink to="/technology/engineering-cad"><span>01</span> Engineering & CAD</RouterLink
      ><RouterLink to="/technology/gis-geospatial"><span>02</span> GIS & spatial data</RouterLink
      ><RouterLink to="/technology/frontend"><span>03</span> Application interfaces</RouterLink
      ><RouterLink to="/technology/cloud"><span>04</span> Cloud platforms</RouterLink
      ><RouterLink to="/technology/data-engineering"><span>05</span> Data engineering</RouterLink>
    </div>
  </section>

  <section class="section industries-section">
    <div class="shell">
      <div class="section-heading">
        <div>
          <p class="eyebrow">06 / POTENTIAL INDUSTRIES</p>
          <h2>Across sectors.</h2>
        </div>
        <p class="muted">
          These are areas where CIVYAN’s proposed capabilities could apply. This is not a list of
          clients or completed engagements.
        </p>
      </div>
      <div class="industry-grid">
        <details v-for="[code, title, description] in industries" :key="code">
          <summary>
            <span class="eyebrow">{{ code }}</span> {{ title }}
          </summary>
          <p class="muted">{{ description }}</p>
        </details>
      </div>
    </div>
  </section>

  <section class="section shell">
    <div class="section-heading">
      <div>
        <p class="eyebrow">07 / PROJECT APPROACH</p>
        <h2>Good work has a process.</h2>
      </div>
      <p class="muted">
        One team can own a specialist scope. Where disciplines overlap, teams agree on the inputs,
        interface and acceptance criteria before work starts.
      </p>
    </div>
    <ol class="process-line">
      <li v-for="([title, text], i) in process" :key="title">
        <span class="eyebrow">0{{ i + 1 }}</span>
        <h3>{{ title }}</h3>
        <p class="muted">{{ text }}</p>
      </li>
    </ol>
  </section>

  <section class="section showcase-section">
    <div class="shell showcase-grid">
      <article>
        <p class="eyebrow">08 / ILLUSTRATIVE PROJECTS</p>
        <h2>Ideas in context.</h2>
        <p class="muted">
          See how a corridor, a spatial inventory or an application might take shape. Demonstrations
          are marked separately from any future client case studies.
        </p>
        <RouterLink class="text-link" to="/projects">Explore projects ↗</RouterLink>
      </article>
      <article>
        <p class="eyebrow">09 / RESEARCH</p>
        <h2>What could be next?</h2>
        <p class="muted">
          CIVYAN Labs explores digital twins, computational design and intelligent workflows.
          Research concepts are not commercial product announcements.
        </p>
        <RouterLink class="text-link" to="/divisions/labs">Visit CIVYAN Labs ↗</RouterLink>
      </article>
      <article>
        <p class="eyebrow">10 / INSIGHTS</p>
        <h2>Technical perspective.</h2>
        <p class="muted">
          Explore writing on engineering decisions, software architecture and the information that
          connects the two.
        </p>
        <RouterLink class="text-link" to="/insights">Read insights ↗</RouterLink>
      </article>
    </div>
  </section>

  <section class="section shell feature-grid career-preview">
    <div>
      <p class="eyebrow">11 / CAREERS</p>
      <h2>Build What Comes Next.</h2>
    </div>
    <div>
      <p class="muted">
        CIVYAN aims to bring together engineers, GIS professionals, software developers, security
        specialists, enterprise consultants and researchers.
      </p>
      <div class="actions">
        <RouterLink class="button" to="/careers">Explore Careers ↗</RouterLink
        ><RouterLink class="button button-outline" to="/talent-network"
          >Join Our Talent Network</RouterLink
        >
      </div>
    </div>
  </section>
  <section class="closing">
    <div class="shell">
      <p class="eyebrow">12 / START SOMETHING</p>
      <h2>Let's Engineer the Future Together.</h2>
      <p>
        Whether you are planning infrastructure, developing software, transforming enterprise
        systems or solving complex technological challenges, CIVYAN brings engineering and digital
        intelligence together.
      </p>
      <div class="actions">
        <RouterLink class="button" to="/start-a-project">Start a Project ↗</RouterLink
        ><RouterLink class="button button-outline" to="/contact">Contact Our Team</RouterLink>
      </div>
    </div>
  </section>
</template>
