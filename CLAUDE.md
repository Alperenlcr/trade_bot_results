# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is

The marketing/performance website for the ExecutorBTC trend-following trading bot (https://executortrading.com), built with Astro + React island + Tailwind 4. Four languages: `/` (en, default), `/tr/`, `/ar/` (RTL), `/zh/`. Docs in the repo (README.md, BLOG.md, control.md) are written in Turkish. The site is not financial advice; keep disclaimers intact.

## Commands

```
npm install
npm run dev       # runs scripts/optimize-images.mjs, then astro dev (localhost:4321)
npm run check     # astro check (type check; also validates blog frontmatter)
npm run build     # optimize-images → astro build → scripts/copy-static.mjs
npm run preview   # serve dist/
```

Node 24.x required. There is no test suite or linter.

## Architecture

- `src/pages/[...path].astro` generates every language × page combination; slugs live in `src/i18n/utils.ts`. Site strings are in `src/i18n/{en,tr,ar,zh}.json`; dashboard strings are separate, in `data/ExecutorBTC/i18n.json`.
- `src/components/App.tsx` is the dashboard React island (charts, tables, FAQ, guide, referral form). `BotPage.astro` mounts it for both bots (`/btc/`, `/gold/`); per-bot differences are in `src/data/products.ts` › `bots` and `src/data/exchanges.ts`.
- `src/lib/loadSiteData.ts` reads data at **build time** and embeds the small items (`i18n.json`, `config.json`, `monthly.csv`, `yearly.csv`, `trades.csv`, default 1y series). Large CSVs (`performance.csv`, other range series, indices) are `fetch`ed in the browser at runtime, so updating them in `data/` takes effect without a rebuild. `scripts/copy-static.mjs` copies them (plus `assets/`, robots/sitemap/llms.txt) into `dist/`.
- Blog posts are `src/content/blog/{lang}/*.md`. Follow BLOG.md for frontmatter; `key` must be identical across translations and never changed after publishing. Bad frontmatter or an unknown language folder fails the build.

## Data and automation (important)

- `assets/` and `data/` sit at the repo root and must not be moved or renamed. Data is split per product: `data/ExecutorBTC/`, `data/ExecutorBIST/`, `data/ExecutorGOLD/` (same table layout as BTC; its `config.json` overrides the BTC one and `i18n.json` holds only the dashboard strings that differ from BTC, in all four languages). `data/ExecutorBIST/tables/monthly.csv` is maintained by hand and feeds `/bist/`, the home page card and the `executorbist` blog posts (`{{…}}` markers filled by `src/lib/bistPost.ts`; no numbers are typed into the posts). An external daily bot pushes updated `data/ExecutorBTC/tables/*.csv` (commits like "Update trade bot results: …") straight to `main`, so those files are expected to change outside of normal development. Don't hand-edit them.
- `.github/workflows/indices.yml` ("Update data") runs daily at 01:30 UTC: `scripts/fetch-indices.mjs` (S&P 500/Nasdaq-100 → `data/ExecutorBTC/indices/*.csv`), `fetch-binance-stats.mjs` and `fetch-bybit-stats.mjs` (AUM/follower counts → `data/<bot>/binance.json`, `data/<bot>/bybit.json`; Bybit uses headless Chrome), then commits.
- `.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main` and after the "Update data" workflow completes (needed because GITHUB_TOKEN commits don't trigger push events). `/en/` → `/` redirect is in `astro.config.mjs`.
- `google-apps-script.js` is not part of the site; it is the source of the separately deployed Google Apps Script backend for the referral/contact forms (endpoint in `data/ExecutorBTC/config.json` › `referral.formEndpoint`). Changes must be manually redeployed in Apps Script (see control.md).
- `control.md` is a pre/post-launch checklist of non-code tasks.

## Working conventions

- Commit messages: descriptive, conventional-style (e.g. `refactor(dashboard): split rolling-window panel`), not bare "refactor". No attribution/co-author lines.
- Stage specific files only (`git add <paths>`); never `git add -A` / `git add .` / `git add data/` — the working tree usually has bot-modified `data/ExecutorBTC/tables/*.csv`. Run `git pull --rebase` before starting work since the bots push to `main` daily.
- Translations: `tr` and `en` are the source of truth. When changing site or dashboard strings, update `ar` and `zh` too (in `src/i18n/*.json` and `data/ExecutorBTC/i18n.json`); Claude may write these translations. Keep `ar` RTL-safe.
- A hook in `.claude/settings.local.json` runs `npm run check` after edits under `src/`; fix any reported errors before finishing.
