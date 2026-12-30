// Runs after `astro build`. Copies the static assets/data that live at the
// repo root (untouched, so the daily automation that pushes updated
// data/ExecutorBTC/tables/*.csv keeps working exactly as before) into dist/, plus the
// large/lazy-fetched CSVs that are intentionally NOT embedded at build time.
// (assets/guide/*.webp is generated into the source folder beforehand by
// scripts/optimize-images.mjs, so the plain copy('assets') below carries it
// into dist/ along with everything else — no separate step needed here.)
import { cpSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DIST = path.join(ROOT, 'dist');

function copy(rel) {
  const src = path.join(ROOT, rel);
  const dest = path.join(DIST, rel);
  if (!existsSync(src)) { console.warn(`[copy-static] skip missing ${rel}`); return; }
  mkdirSync(path.dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
  console.log(`[copy-static] ${rel} -> dist/${rel}`);
}

copy('assets');
copy('robots.txt');
copy('llms.txt');
// sitemap.xml is generated at build time by src/pages/sitemap.xml.ts (its
// <lastmod> reflects the actual build date), not copied as a static file.

// Large / lazily-fetched tables that are NOT embedded at build time — kept
// as static files so the client fetches them at runtime exactly like today.
const LAZY_TABLES = ['3m.csv', '6m.csv', '1y.csv', '3y.csv', '5y.csv', 'all.csv', 'performance.csv', 'daily.csv'];
// Her bot sürümünün klasörü (data/<bot>/config.json › versions): güncel = tables, arşivler = tables_v6 …
for (const bot of ['ExecutorBTC', 'ExecutorGOLD']) {
  const cfg = JSON.parse(readFileSync(path.join(ROOT, 'data', bot, 'config.json'), 'utf-8'));
  const dirs = new Set([...(cfg.versions ?? []).map((v) => v.dir), 'tables']);
  for (const dir of dirs) for (const f of LAZY_TABLES) copy(path.join('data', bot, dir, f));
}
copy(path.join('data', 'ExecutorBTC', 'indices', 'daily.csv')); // chart index lines (older history)
copy(path.join('data', 'ExecutorBTC', 'indices', 'hourly.csv')); // chart index lines, last 2 years
