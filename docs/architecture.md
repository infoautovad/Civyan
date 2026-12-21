# CIVYAN · Phase 1 architecture

Designing the World. Coding the Future.

## Requirements and scope

CIVYAN presents Engineering and Software as equal commercial pillars. Geospatial connects field data to decisions; Labs describes research, not shipped products. The site has three primary jobs: help prospects find the right capability, accept project and recruiting inquiries, and let authorized staff maintain public content and handle private submissions.

The immediate deliverable is a Windows-friendly local preview. It has no cloud SDKs, hosted storage, GitHub configuration, Terraform, DNS changes, tracking, paid services or deployment dependencies. Distinguish company positioning from unverified capability, illustrative projects from client work, and research from production. Legal text is a visible review draft; contact and leadership details remain absent until confirmed. The identity mark is provisional.

## Information architecture

- `/`: cinematic introduction, convergence, four divisions, engineering and software explorations, technology, potential industries, process, concepts, Labs, insights, careers and next steps.
- `/about`: brand origin, mission, vision, values, conceptual evolution, leadership when approved.
- `/services`, `/divisions/:slug`, `/services/:slug`: browse independent divisions and individual engineering, geospatial and software scopes. Labs anchors the research route and does not imply commercial availability.
- `/technology`, `/technology/:slug`: filter the matrix by discipline; open technology briefs and illustrative workflows.
- `/projects`, `/projects/:slug`: filter published `concept`, `research` and verified `client` entries without mixing their labels.
- `/insights`, `/insights/:slug`: filter and search publication topics, then read the individual article.
- `/careers`, `/careers/:slug`: browse published jobs, apply to an open listing, or opt into the talent network when there are no confirmed vacancies.
- `/contact`, `/start-a-project`: short message or guided inquiry; record consent and return a receipt only after persistence.
- `/search`, `/legal/:slug`, `/sitemap`, `/maintenance`, `/error`, unmatched route: support and policy surfaces.
- `/admin`: separate workspace; direct visits and each protected API operation verify permissions server-side. Never link to draft or private data from public pages or sitemaps.

## User journeys

- Infrastructure prospect: Engineering → Transportation → design scope and prerequisites → project inquiry → saved reference.
- Technology prospect: Software → Backend/API or SAP → contract, migration or integration options → inquiry. No civil engagement required.
- Technical evaluator: Technology matrix → discipline → conceptual example → related service or insight.
- Applicant: Careers → confirmed vacancy or talent network → consent → private submission. A demo vacancy, if seeded, is clearly local-only.
- Editor: sign in → edit a draft → preview → explicitly publish or archive → published content becomes discoverable; internal notes never share the public projection.

## Frontend and visual direction

Vue 3, Vuetify 3, TypeScript, Vite, Vue Router and Pinia. Split routes by browsing, submissions and admin; keep layouts, cards, validation, status feedback and the API client reusable. Pinia manages the app-wide theme; persist only that preference on the client. Sessions live in HttpOnly cookies. Use custom Vuetify tokens instead of the default Material look. ESLint checks Vue and TypeScript for code issues; Prettier handles formatting.

The core visual is one infrastructure scene: a continuous road alignment traverses physical terrain and becomes a digital network. Headline and CTAs are independent of rendering. Use cool navy surfaces, near-white type, cyan for signal, teal for terrain and violet for experimental work; the light theme uses near-white drafting paper, navy type and deeper accents. Use locally available typography initially, with bold geometric headings and monospace annotations. Use rectangular technical panels, generous editorial whitespace, and different diagrams for each division. The mark should be replaceable from a single asset.

Desktop: sticky transparent-to-solid navigation, grouped service and technology disclosures, grid-aligned hero and editorial sections. Mobile: no hover dependency, compact stacked content, disclosure navigation, native form controls, and a static hero visual. Motion is decorative, pauseable where relevant, and suppressed by reduced-motion. Keep SVG as the baseline and defer optional WebGL until devices request it. Target WCAG 2.2 AA; verify keyboard paths, contrast, status announcements and 320 px layouts before making conformance claims.

## Backend and local runtime

FastAPI exposes `/api/v1` for published catalogs, filtering, search, form intake, auth and administration; `/health` confirms process health, `/ready` checks the database. Vite proxies local API calls to keep browser operations same-origin. Pydantic validates bounded inputs. Use SQLAlchemy 2.0 typed sessions; synchronous routes run in FastAPI's worker pool, never in the async event loop. Keep transactions per request and I/O outside long write transactions. Use Alembic, enforced foreign keys, WAL, busy timeout, status indexes and named unique constraints. Read lists have bounded result sizes. Use backend-specific SQL only for connection pragmas; verify schema, case-insensitive search, indexes, locking and concurrency before a PostgreSQL cutover.

Published content lives in separate public projections; do not serialize raw database records containing private fields. A curated versioned catalog can bootstrap the local preview. Project, article and job data are explicitly seeded via a development command, never injected automatically on startup. Public list endpoints only query published rows. Structured editorial models can evolve independently of the curated service catalog. Data-model status and draft visibility take precedence over browser routing.

Use local private storage outside any static route, with opaque IDs, content checks, type/size limits and authenticated downloads. Delivery adapters can be added later; local acceptance must never say an email was sent unless an actual sender succeeded. Store settings as allowlisted public keys and keep secrets in the process environment. Never expose resume paths, internal notes, password hashes, credentials or audit details in public contracts.

## Database design

See [the logical ERD and migration boundary](database.md). Use UTC timestamps; unique slugs within their owning catalog; unique email keys for users and subscribers; non-null foreign keys unless a historical owner can be removed. Index published collections by status and publication time and operational queues by state and creation time. Store attachments by opaque storage key; keep audit events separate from retention-managed records. A backup must capture the database consistently while writers are active and preserve attachment-to-record integrity.

## Security design

- Argon2id hashes, random expiring sessions stored as digests, constant-time CSRF checks, logout revocation and no browser-stored credentials. Add scoped password-reset and MFA flows before Internet exposure.
- Deny-by-default role permissions for every protected route. Content, recruiting and inquiry operations have separate boundaries; user administration is independent. Audit login and administrative mutations without private document content or secrets.
- Default to loopback, same-origin API calls, strict input schemas, bounded upload/request sizes, content checks, throttling and duplicate suppression for intake. Treat browser input, Markdown, filenames and links as untrusted; do not render raw HTML from editors or fetch arbitrary remote URLs.
- Limit uploaded material to necessary type and purpose. Never mount private uploads under a public route. For future launch: add malware scanning/quarantine for attachments, expiration/retention jobs, backup access control, HTTPS/HSTS, CSP tuned to the built assets, and operational alerts. Windows local development uses HTTP on loopback only.

## Future AWS boundary · conceptual only

When deployment is requested, evaluate a private S3 origin behind CloudFront OAC for static/prerendered output, with `/api/` forwarded separately to a restricted HTTPS backend. Use `www.civyan.com` as the planned canonical hostname and redirect the apex after ownership and DNS are verified. The initial app could run as one EC2 instance with encrypted persistent EBS for SQLite. Do not mount SQLite on S3 or share it among independently writing instances. When availability or concurrent writing exceeds SQLite's model, move data to PostgreSQL before increasing writer count.

Keep published assets, applicant data, project attachments and backups in separate access boundaries. A future adapter can use private S3 storage with short-lived authorized links, SES for email, scoped instance credentials, a secret store and CloudWatch alarms. Actual pricing, region, account, VPC, email sender identity, resource policies and release automation belong to a separate deployment task. This document contains no deployment configuration.

## Implementation roadmap and release gates

1. **Plan:** approve local architecture, information structure, brand direction and data inventory. Validate the installed runtimes and registry metadata before pinning dependencies.
2. **Design and foundation:** create the single aligned hero scene, dual theme, routing, navigation, common layouts and API client. Confirm responsive and keyboard behavior before expanding the catalog.
3. **Public preview:** land service briefs, technology filtering, conceptual demos, project/insight/job discovery, draft policies and accessible intake flows. Maintain equal prominence for civil engineering and independent software services.
4. **Local persistence and operations:** apply schema migrations, seed only by instruction, persist real submissions, enforce granular authorization, and verify authenticated data retrieval. Add editorial lifecycle, recruitment workflows, secure private storage and settings incrementally.
5. **Optimization and finish:** build prerendering and sitemap automation for published routes, confirm media rights, measure actual browser performance and accessibility, test restoration, and verify security before declaring readiness.
6. **Later, on request:** deployment code and workflows, hosted infrastructure, public email, DNS and production launch audit. Keep this phase out of the local preview.

Launch blockers include approval of all claims, legal review, a verified communication identity, and successful security, accessibility, browser and recovery audits. Neither a working local form nor passing automation alone establishes production readiness.
