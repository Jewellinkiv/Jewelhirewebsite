# Journal publishing through chat and GitHub

Ask in chat for an article, correction, draft, or schedule change. The source of truth is `content/blog/*.json`; there is no browser CMS or database migration.

## Article fields

Use a unique lowercase hyphenated slug, title, description, category, concise answer, body, status (`draft`, `scheduled`, or `published`), and `publishAt` with an explicit time-zone offset. Body supports paragraphs, `##` headings, lists, and descriptive Markdown links. Use `updatedAt` only for an actual revision, at or after publication. Keep URLs stable after publishing.

Publication requires status scheduled or published AND a release time no later than the current server clock. Drafts and future articles return 404 and are absent from the index, homepage cards, RSS, sitemap, and machine-readable guide index. Query parameters cannot preview them. A new content commit requires a build/deploy; once deployed, scheduled releases require no cron or rebuild. Responses use no-store to prevent an earlier 404 or listing from hiding a release.

## Editorial approach

Write useful, distinct guides for this product's audience. State product roles accurately, distinguish suggestions from supported features, and use fictional examples. Never invent customer results, statistics, quotations, integration guarantees, or author credentials. Link to another brand when it helps the reader's task. Do not repeat the same article across domains or manufacture reciprocal keyword links.

Visible article text, summaries, headings, canonical URLs, dates, authorship, BlogPosting and Breadcrumb structured data, RSS, and the sitemap support discovery. `llms.txt` is an optional public navigation aid, not a ranking requirement. No file or schema guarantees search indexing or inclusion in an AI answer. Google describes the same SEO fundamentals for AI search: https://developers.google.com/search/docs/appearance/ai-features

## Build and verify

Run `npm run build:journal`, then `npm run test:journal`. Keep source JSON, docs, scripts, and the generated private `functions/_lib/journal-data.mjs` OUT of the public dist directory. Cloudflare Pages compiles the Functions separately; deploy dist from the repository root so existing API functions remain included. Never deploy the source root.

The release calendar is in `docs/journal-release-calendar.md`. To adjust a date, edit the corresponding JSON and calendar together, test, and deploy. To withdraw an article, set draft and redeploy; consider existing public links before changing a published slug.

After deployment check the homepage, journal, one published article, one future 404, RSS, sitemap, and responsive navigation. Preserve existing forms, application links, and legacy article URLs.

## Production destination

GitHub remains the source of truth. The existing Cloudflare Pages project is `jewelhire`. From the repository root, `npm run deploy:journal` builds, validates, and deploys the marketing site to its production branch. This command does not deploy the authenticated application.
