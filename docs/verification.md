# CIVYAN · Local verification and launch gaps

Scope: Windows local preview. The main instance uses loopback HTTP. Browser automation uses a separate build, backend and disposable migrated SQLite database with synthetic records. No cloud environment, DNS or external mail service is configured.

## What this preview includes

- **Planning and design:** [architecture and sitemap](architecture.md), [logical ERD and migration boundary](database.md), and a provisional brand system with dark and light palettes.
- **Public experience:** custom homepage, four divisions, 28 service briefs, 19 technology briefs, a conceptual layer explorer, about, search, project and insight collections, careers, legal drafts and error pages. Engineering and software have independent entry points.
- **Local operations:** migrated SQLite, explicit example seed, private resume intake and download, project/contact/talent/newsletter intake, scoped metrics, staff sign-in, project/article/job publication workflows and submission status management.

## Executed results

- **Pass — build and tooling:** `vue-tsc --noEmit`, the Vite build, ESLint, and Prettier's formatting check succeeded.
- **Pass — automation:** 6 Vitest tests passed, including Pinia theme persistence and operation without browser storage. The backend preview suite previously passed 10 pytest tests, including SQLite WAL backup recovery. Alembic reported no schema drift, and `pip check` reported no inconsistent dependencies.
- **Pass — browser scenarios:** all 48 checks passed in one run across Chromium, Firefox and WebKit. Theme switching updated Vuetify and persisted across reloads. The homepage had no horizontal overflow at 320, 375, 390, 768, 1024, 1440, 1920 and 2560 CSS pixels in all three engines.
- **Pass — dependency checks:** `npm audit` and `pip-audit` reported no known vulnerabilities in the scanned dependencies. The Python scan skipped the local CIVYAN application package because it is not published to PyPI; this finding does not cover unpublished code or deployment configuration.
- **Pass — live preview:** both the normal API and Vite proxy responded, with three clearly marked project examples and zero listed vacancies.

## Audit criteria

- **Data and migrations:** expect a clean migration, SQLite foreign keys and WAL, idempotent demo seed, and no demo vacancy by default. Run `python -m alembic check` and the backend suite. Verify an online snapshot includes committed WAL data, passes integrity checks and refuses to overwrite an existing backup.
- **Access control and integrity:** expect unreleased content and private resumes to be hidden from public requests; reject forbidden actions for other roles, expired sessions, missing CSRF tokens, invalid uploads, and malformed requests. Expect duplicate forms to return the same reference rather than duplicate data. The backend tests exercise these cases with synthetic input. This is not a public security assessment.
- **Browser and forms:** expect keyboard disclosure and Escape handling, theme persistence, no homepage horizontal overflow from 320 to 2560 CSS pixels, technology filtering, and a persisted response for successful submissions. Expect local draft publication and inquiry permissions to apply through the browser and API. Chromium, Firefox and WebKit automation are not a substitute for testing branded browsers and real mobile devices.
- **Legal and accuracy:** policy pages are review drafts. No public launch approval, verified office or social identity, or final logo has been supplied. Obtain approval for capability claims, engineering and security marketing language, media rights and the privacy policy before making the site public.
- **Accessibility:** keyboard paths, focus and control feedback are covered by representative browser tests. Full WCAG 2.2 AA conformance is **not tested**: run automated accessibility checks, a contrast audit, and manual keyboard and screen-reader testing across real devices.
- **Indexing and performance:** preview explicitly uses `noindex` and blocks crawling. Do not remove those safeguards without approved content and a public build that prerenders published pages, emits a canonical sitemap and metadata, and excludes private and draft routes. Representative field Core Web Vitals and Lighthouse targets are **not verified**.
- **Operational gaps:** local email delivery, comprehensive CMS/settings/media and user administration, project-document intake, automated retention, malware scanning, password reset/MFA, and production monitoring are **not implemented**. Use fictional data in the preview. Document and validate those controls before collecting real personal information.
- **Hosting:** billable resources, DNS/TLS, remote storage, deliverability, rollback and cloud monitoring are **out of scope** for this local phase. None was configured or tested.

**Launch decision:** local review only. The preview is usable for feedback and workflow checks; it is not approved for production launch.
