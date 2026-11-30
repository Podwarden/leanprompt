# The website

The leanprompt website (lmwarden.com/leanprompt/) is a static site built from this
repository: `npm run build:site` writes it to `site-dist/leanprompt/` (sources in `site/`,
the build in `site/src/build.ts`, its tests in `site/test/`).

lmwarden.com serves it from S3-compatible object storage, so a site update needs no LM Warden
release. LM Warden also bundles a copy of the site, which it serves whenever the published
copy is missing or fails verification.

## Audit diagrams

An audit's picture (audit page, audits index, home page) is a mechanism diagram drawn by the
build as inline SVG (`site/src/diagram.ts`) from the `diagram:` block of its `meta.yaml`: one
template per kind, the wrong step in the accent colour, colours from the site's theme tokens so it
follows the light and dark themes. Three layouts (a row, two columns, one column) are in the markup
and a container query shows the one that fits the figure's width. The old generated illustrations
are no longer required or shown; see `site/audits/README.md`.

## Share cards

Every audit page's Open Graph and Twitter image is `audits/<slug>/og.png`, a 1200x630 card the
build draws from the audit's `meta.yaml` and `findings.json` (`site/src/og.ts`): kind, headline,
repo, the page's big number, the status badge and the leanprompt mark, in the site's dark
palette. Text is measured with opentype.js and rasterised by @resvg/resvg-js from the OFL
fonts in `site/src/og-fonts/` (static TTFs: Mona Sans, JetBrains Mono), with no system fonts and
no browser, so the output is the same on macOS and Linux. Both libraries are devDependencies;
the site code is not in the npm package.

## Publishing

Push the change to the public repository's `main` first, then:

```sh
npm run publish:site -- --dry-run   # build and list what would be uploaded
npm run publish:site                # build public main's tip and publish it
```

`publish:site` fetches `main` from the public repository, builds that commit from a clean
`git archive` in a temporary directory, and uploads it:

| Key under `<bucket>/<prefix>/` | What | Cache-Control |
|---|---|---|
| `<commit>/<path>` | every file of the build, with its Content-Type | `public, max-age=31536000, immutable` |
| `manifests/<commit>.json` | that build's manifest, kept for rollbacks | `public, max-age=31536000, immutable` |
| `current.json` | the live manifest, uploaded last | `no-cache` |

The manifest is `{"commit", "version", "published", "files": {"<path>": "<sha256>"}}`. The
server reads `current.json` about once a minute, downloads the commit it names, checks every
file against its sha256, and switches only once the whole commit has loaded. It never serves
part of one build mixed with another. If the storage cannot be reached, or the manifest or a
file is wrong, it keeps serving the last commit that loaded whole, or its bundled copy.

Options:

- `--ref <commit>`: publish an older commit of public `main` instead of its tip.
- `--allow-unpublished`: build and publish this checkout's `HEAD` in place, even if it is
  not on public `main`. Use it only for a preview. The tree must be clean.
- `--rollback <commit>`: point `current.json` back at a commit published before. It first
  checks that all of that commit's files are still in storage. No other upload happens.
- `--dry-run`: works with the other options and changes nothing.

The script refuses to publish from a tree with uncommitted changes, or a commit that is
not on public `main`, unless `--allow-unpublished` is given.

### Settings

`npm run publish:site` loads `.env` from the repository root if it exists. That file is
git-ignored; never commit it.

| Variable | Meaning |
|---|---|
| `S3_ENDPOINT` | the S3 endpoint, path-style, for example `https://media.example.com` |
| `S3_BUCKET` | the bucket |
| `S3_PREFIX` | the key prefix (default `leanprompt-site`) |
| `S3_ACCESS_KEY`, `S3_SECRET_KEY` | a key allowed to read and write `<bucket>/<prefix>/*` only; the secret is never printed |
| `S3_REGION` | the signing region (default `us-east-1`) |
| `LEANPROMPT_PUBLIC_REPO` | the public repository (default `https://github.com/Podwarden/leanprompt.git`) |

The script needs Node 20.19+ and git, and has no npm dependencies. It signs requests with
AWS Signature Version 4 itself; its tests check the signer against AWS's published examples.

### The storage

The bucket allows anonymous reads of `<prefix>/*`, with no listing and no anonymous writes.
The publishing key can only put and get objects under `<prefix>/`. The LM Warden server is
configured with `VW_LEANPROMPT_SOURCE=https://<storage host>/<bucket>/<prefix>`. It fetches
the files server side and sets its own headers (CSP, caching, content type), so the bucket
needs no CORS rules.

### Checking what is live

- `https://<storage host>/<bucket>/<prefix>/current.json` names the published commit.
- A signed-in LM Warden operator can see which copy the server is serving, and which commit,
  at `GET /api/site/leanprompt/status`.

## Search and crawler files

The build also writes `robots.txt` (everything allowed, names the sitemap), `llms.txt` and `llms-full.txt`
(the docs, rules and every audit summary as plain text), a sitemap with `lastmod`, and JSON-LD: WebSite,
Organization and SoftwareApplication on Home, TechArticle (dates from `meta.yaml`) and BreadcrumbList on audit pages.
`robots.txt` here sits under `/leanprompt/`. Crawlers read it only at the site root, so lmwarden.com's own
`robots.txt` needs the line `Sitemap: https://lmwarden.com/leanprompt/sitemap.xml`.

## Audited projects strip

Home (top 12 by stars) and the audits index (all) list each public audited project with a logo. A logo is the
GitHub avatar of the repository owner, used only when the owner is an Organization; personal accounts get a
monogram tile. Private audits are not listed. `GITHUB_TOKEN=$(gh auth token) npm run audit-logos` refreshes
`site/assets/logos/` and `site/audits/logos.json`; run it after adding an audit.
