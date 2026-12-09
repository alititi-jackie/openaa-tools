#!/usr/bin/env node
/**
 * Generate src/data/guide-dates.json: publishedAt per guide path.
 *
 * publishedAt = the first git commit date on which the guide's slug appears
 * in its source data file (per Feng's 2026-12-09 ruling for the Tools
 * upgrade: published date from git history, updated date = the guide's
 * existing `reviewed` field). Fallbacks: the source file's first commit
 * date, then the guide's reviewed date. Re-run after adding guides:
 *   node scripts/gen-guide-dates.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

function firstSeen(file, slug) {
  const bySlug = git(['log', '--reverse', '--format=%cs', '-S', `"slug": "${slug}"`, '--', file]);
  if (bySlug) return bySlug.split('\n')[0];
  const byFile = git(['log', '--reverse', '--format=%cs', '--', file]);
  return byFile ? byFile.split('\n')[0] : null;
}

const dates = {};
const seo = JSON.parse(fs.readFileSync(path.join(root, 'src/data/seo-guides.json'), 'utf8'));
for (const g of seo) {
  dates[`/usa/dmv/${g.slug}/`] = firstSeen('src/data/seo-guides.json', g.slug) || g.reviewed;
}
const tgDir = path.join(root, 'src/data/tool-guides');
for (const file of fs.readdirSync(tgDir).filter((f) => f.endsWith('.json'))) {
  const list = JSON.parse(fs.readFileSync(path.join(tgDir, file), 'utf8'));
  for (const g of list) {
    dates[`/tools/${g.toolIds[0]}/${g.slug}/`] = firstSeen(`src/data/tool-guides/${file}`, g.slug) || g.reviewed;
  }
}
const out = path.join(root, 'src/data/guide-dates.json');
fs.writeFileSync(out, JSON.stringify(dates, null, 2) + '\n');
console.log('guide-dates.json:', Object.keys(dates).length, 'entries');
