# Publish CIVYAN on GitHub Pages

GitHub Pages hosts the public Vue frontend with no separate server or cloud account. It cannot run FastAPI or SQLite. This build keeps the public pages, the service and technology catalog, search, and the GIS Engineer listing. Online submissions, résumé uploads, and admin sign-in remain available only in the local backend setup. The Pages build does not use or upload a database, credentials, or personal data.

## 1. Create your repository and push

Create an **empty** GitHub repository (no generated README, `.gitignore` or license). GitHub Pages on GitHub Free is available for public repositories; check your GitHub plan if you need private source. A published Pages site is not private just because its source repository is private.

From the CIVYAN project root (the folder containing `frontend`, `backend`, and `.github`), use PowerShell:

```powershell
git init -b main
git add .
git diff --cached --name-only
```

`git init` is for the initial project setup. It makes CIVYAN its own repository if the project is inside a parent Git working tree. Before committing, confirm the staged list contains `.github/workflows/pages.yml` and does **not** contain database files, backups, `.env` files with real values, credentials, private PDFs or résumés. The publishing workflow uploads only `frontend/dist-pages`.

Once you've reviewed the staged files, commit and push:

```powershell
git commit -m "Initial CIVYAN site"
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
git push -u origin main
```

## 2. Enable Pages

1. In the GitHub repository, open **Settings → Pages** and choose **GitHub Actions** as the source.
2. Open **Actions → CIVYAN GitHub Pages → Run workflow** on `main` if the first push ran before Pages was enabled. Future pushes to `main` deploy automatically. Pull requests run checks without deploying.
3. Use the URL in the `deploy` job or **Settings → Pages**. For a project repository, the default is `https://YOUR-USERNAME.github.io/YOUR-REPO/`. The build automatically uses that base path, or `/` for a custom domain.

## 3. Connect your domain

1. Verify ownership in your GitHub account or organization **Settings → Pages**, using the TXT record GitHub gives you.
2. In your repository **Settings → Pages**, add your chosen **Custom domain** (for example `www.civyan.com`).
3. At your domain's DNS provider, point `www` to `YOUR-USERNAME.github.io` using a `CNAME` (no `https://` or repository path). If you also want the bare domain (`civyan.com`) to work, configure its apex records using the current values in [GitHub's custom-domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Configure both names if you want GitHub to redirect one to the other.
4. Once GitHub confirms the DNS check, enable **Enforce HTTPS** and rerun **CIVYAN GitHub Pages** on `main` so the asset paths use the new domain. With GitHub Actions, set the domain in Pages settings; do not commit a `CNAME` file.

Check the homepage, an inner page opened directly (such as `/careers/gis-engineer/`), and the logo after the domain is live.

## 4. Search indexing and public policies

When GitHub Pages reports `https://www.civyan.com` as the site URL, the workflow builds indexable public pages with canonical links and publishes [sitemap.xml](https://www.civyan.com/sitemap.xml) and [robots.txt](https://www.civyan.com/robots.txt). Private or draft content, empty collections, intake placeholders, search results and error pages are not listed. Local builds and the default GitHub Pages URL remain `noindex`.

After the deploy succeeds, open the live sitemap and submit `https://www.civyan.com/sitemap.xml` in your verified [Google Search Console](https://search.google.com/search-console/) property. Google decides when and whether to index individual pages.

The public Privacy Policy and Terms describe the static Pages site. If you add analytics, forms, accounts or another data collection feature, update those policies to match before publishing the feature.

## Content and local preview

Public collection entries are explicitly listed in `frontend/src/pages-content.ts`. Update the checked-in public job description at `backend/content/gis-engineer.json` and push to deploy changes. Local admin/database edits don't automatically appear on Pages. To pull a listing from Pages, remove its import and entry from the allowlist and redeploy. Only add content approved for public access; don't add local demo entries or copy a private database here.

To try the Pages build locally without FastAPI, use Node.js 24:

```powershell
cd frontend
npm.cmd ci
npm.cmd run build:pages
npm.cmd run preview:pages
```

Open [http://localhost:4173/](http://localhost:4173/). To run the static smoke tests after building, use `npx.cmd playwright install chromium` once and `npm.cmd run test:pages` (port 5175). The ordinary local commands in the [README](../README.md) still run the full site with forms and admin.

To check production indexing locally, set `$env:PAGES_SITE_URL = 'https://www.civyan.com'` and `$env:PAGES_BASE_PATH = '/'` before `npm.cmd run build:pages` and `npm.cmd run test:pages`.
