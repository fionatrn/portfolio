# fiona-tran.com

Portfolio website of Fiona Tran – static pages served by nginx in a Docker image.

## Structure

```
site/                    the website (served as-is)
  index.html             Work – project wheel        → /
  about.html             About – file folder          → /about
  imprint.html           Imprint & privacy            → /imprint
  design-system.html     Design system (static, no runtime) → /design-system
  design-system.js       EN/DE toggle for the design system page
  cv.json                CV data: CV and Tech & tools tabs on /about, and the PDF
  cv.html, cv.js         print version of the CV (A4)      → /cv, printed to /cv.pdf and /cv-de.pdf
  support.js             small runtime for the pages (templates, state, DOM patching)
  projects/              images for the project detail views
  icons/, favicon.svg, apple-touch-icon.png, og-image.png
scripts/build-cv-pdf.mjs prints cv.html to site/cv.pdf and site/cv-de.pdf (Playwright)
scripts/serve-site.mjs   small web server on site/ for the PDF build and the tests
test/                    browser tests of the pages (Playwright)
nginx/                   nginx config (clean URLs, caching, security headers)
Dockerfile               nginx-unprivileged, port 8080, healthcheck at /healthz
.github/workflows/       build → push to ghcr.io → pin tag in deploy/
deploy/portainer-stack.yml   Compose file for Portainer
```

The pages keep the format of the design canvas (`{{holes}}`, `<sc-if>`, `<sc-for>`,
`class Component extends DCLogic`). To bring over a change from the canvas, copy the
template and the component script of `Main.dc.html` / `Ordner.dc.html` / `Imprint.dc.html`
into `index.html` / `about.html` / `imprint.html`. Links to `*.dc.html` are rewritten to
the clean URLs automatically.

Event handlers are written as `data-on-click="{{…}}"` instead of the canvas's
`onClick="{{…}}"`: the browser reports every `on…` attribute as a CSP violation
(`script-src-attr`), even inside `<template>`. `support.js` understands both, so pasted
canvas markup still works – rename the attributes to keep the console clean.

`support.js` is cached for 5 minutes, so the pages load it as `/support.js?v=N`. When
`support.js` changes in a way the pages depend on, bump `v` in all three pages.

## Edit the CV

The CV lives only in `site/cv.json`. The CV and Tech & tools tabs on `/about` and the
PDF read from it, so the website and the PDF always show the same entries. Each text is
either one string for both languages or `{ "en": …, "de": … }`. In the PDF, the section
`languages` goes into the left column, all others into the right one.

The PDF is the public version: no address, phone number, date of birth or signature.
The application CV with those stays a separate, private document.

`site/cv.pdf` (English) and `site/cv-de.pdf` (German) are not committed. The pipeline
builds them on every run; the download button on `/about` links to the one in the
visitor's language.

**Build the PDF locally** (needs Node 22 and Google Chrome; with Edge only, set
`$env:CV_BROWSER = 'msedge'` first):

```shell
npm ci; if ($?) { npm run cv:pdf }
```

To look at the layout in the browser, open http://localhost:8000/cv.html (or `?lang=de`)
with the quick preview below. Run the PDF build before `docker build` if the local
container should serve the PDFs too.

## Run locally

Run one of the two from the project root. Both commands work in Windows PowerShell 5.1
and PowerShell 7.

**The real container** (same as on the server) → http://localhost:8080, stop with `Ctrl+C`:

```shell
docker build -t fiona-portfolio .; if ($?) { docker run --rm -p 8080:8080 fiona-portfolio }
```

**Quick preview without Docker** → http://localhost:8000. Clean URLs such as `/about`
only work in the container, because nginx resolves them:

```shell
python -m http.server 8000 --directory site
```

## Tests

The tests open the site in the browser and check what visitors see. They need Node 22 and
Google Chrome (or `CV_BROWSER`, as for the PDF):

```shell
npm ci; if ($?) { npm test }
```

## Pipeline

On every push to `main`, GitHub Actions

1. runs the browser tests and prints the CV to `site/cv.pdf` and `site/cv-de.pdf` (Playwright with the runner's Chrome),
2. builds the image for `linux/amd64` and `linux/arm64`,
3. pushes it to `ghcr.io/<owner>/<repo>` with the tags `latest` and `sha-<commit>`,
4. starts the image once and checks `/`, `/about`, `/imprint`, `/cv` and that `/cv.pdf`
   is served as `application/pdf` (smoke test),
5. writes the new `sha-…` tag into `deploy/portainer-stack.yml` and commits it
   (`[skip ci]`, so it does not trigger another build),
6. optionally calls a Portainer webhook (secret `PORTAINER_WEBHOOK_URL`).

Pull requests are tested and built but not pushed.

## Deploy with Portainer

1. **Registry access** – the image on ghcr.io is private by default. Either make the
   package public (GitHub → Packages → the package → Package settings → Change visibility),
   or add `ghcr.io` in Portainer under *Registries* with a GitHub token that has
   `read:packages`.
2. **Stack** – Stacks → Add stack → *Repository*:
   - Repository URL: `https://github.com/<owner>/<repo>`
     (private repo: turn on *Authentication* and use a token with read access)
   - Repository reference: `refs/heads/main`
   - Compose path: `deploy/portainer-stack.yml`
   - *GitOps updates* on, mechanism **Polling**, e.g. every 5 minutes
   - optional environment variable `HOST_PORT` (default `8080`)
3. Point the reverse proxy / Cloudflare at `HOST_PORT`.

From then on: push to `main` → image is built → the pipeline commits the new tag →
Portainer picks up the commit within the polling interval and redeploys.
To roll back, revert the last `deploy: sha-…` commit.

If your Portainer offers a webhook for the stack (instead of polling), store its URL as
the repository secret `PORTAINER_WEBHOOK_URL`; the pipeline then triggers the redeploy
right after pushing.
