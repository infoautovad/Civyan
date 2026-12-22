<script setup lang="ts">
import PageLead from '../components/PageLead.vue'

const portrait = `${import.meta.env.BASE_URL}agastya-reddy.jpg`
const linkedin = 'https://www.linkedin.com/in/agastya-reddy-630a0a238/'
const articles = [
  {
    title: 'How Amazon CloudFront Enhances Streaming Performance and Security',
    url: 'https://www.appsecengineer.com/blog/how-amazon-cloudfront-enhances-streaming-performance-and-security',
  },
  {
    title: 'Hands-On Defense Tactics for Generative AI in Business',
    url: 'https://www.appsecengineer.com/blog/hands-on-defense-tactics-for-generative-ai-in-business',
  },
]
</script>

<template>
  <div class="interior" data-tone="violet">
    <PageLead
      eyebrow="CIVYAN / LEADERSHIP"
      title="Leadership"
      summary="Meet Agastya Reddy and explore his background in cloud security and software."
      diagram="Cloud security"
      motif="layers"
    >
      <template #breadcrumb>
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <RouterLink to="/">Home</RouterLink><span aria-hidden="true">/</span
          ><span aria-current="page">Leadership</span>
        </nav>
      </template>
    </PageLead>

    <section class="interior-section shell leadership-grid" aria-label="Leadership profile">
      <article class="content-panel leadership-profile">
        <img
          class="profile-portrait"
          :src="portrait"
          alt="Agastya Reddy"
          width="480"
          height="600"
          loading="lazy"
          decoding="async"
        />
        <div>
          <h2>Agastya Reddy</h2>
          <p>
            Agastya has a background in cloud security, with experience securing AWS environments
            and managing identity and access. He graduated from Sree Venkateswara College of
            Engineering and writes about cloud infrastructure and security.
          </p>
          <div class="actions">
            <a class="button button-outline" :href="linkedin">
              View LinkedIn profile <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </article>

      <div class="content-grid leadership-details">
        <article class="content-panel">
          <h2>Previous experience</h2>
          <h3>Associate Cloud Security Engineer · we45</h3>
          <p>His role at we45 ended in <time datetime="2025">2025</time>.</p>
        </article>
        <article class="content-panel">
          <h2>Selected writing</h2>
          <ul class="leadership-articles">
            <li v-for="article in articles" :key="article.url">
              <a class="text-link" :href="article.url">{{ article.title }}</a>
            </li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.leadership-grid {
  display: grid;
  gap: clamp(14px, 2vw, 24px);
}
.leadership-profile {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: clamp(14px, 3vw, 32px);
}
.profile-portrait {
  display: block;
  width: clamp(8rem, 18vw, 12.5rem);
  height: auto;
  border: 1px solid var(--line);
  border-radius: 16px;
}
.leadership-profile h2 {
  font-size: clamp(1.5rem, 4vw, 2.5rem);
}
.leadership-profile p,
.leadership-details p {
  color: var(--muted);
}
.leadership-profile p {
  max-width: 62ch;
  margin-top: 8px;
}
.leadership-details h2 {
  font-size: clamp(1.2rem, 2vw, 1.55rem);
}
.leadership-articles {
  padding-inline-start: 1.2em;
  margin-top: 10px;
}
.leadership-articles li + li {
  margin-top: 8px;
}
@media (max-width: 480px) {
  .leadership-profile {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
