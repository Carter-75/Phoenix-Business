// Route and rewrite guard. Born in the first samwise gardening pass
// (Dec 22, 2026) after three separate fixes for the same problem: a page
// shipped without its vercel.json entry and 404ed live
// (/website-makeover alias, commit 821b631; /phoenix-fall routing,
// commit 796b307; SPA catch-all, commit d96934c).
//
// Checks, with no dependencies:
// 1. Every route in frontend/src/app/app.routes.ts is matched by at
//    least one rewrite source in vercel.json.
// 2. Every redirect destination in vercel.json that points at a local
//    path resolves to a real route.
// 3. No source file still links to a retired location. Added in the
//    January 2027 gardening pass: when the Website Checker moved onto
//    the main site (f0cce2d) its old subdomain stayed linked from four
//    places until a follow-up sweep (597a46d), and the portfolio repo
//    needed the same fix separately (58c9eaf there).
// Run with: node scripts/check-routes.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const routesSrc = readFileSync(join(root, 'frontend/src/app/app.routes.ts'), 'utf8');

const routes = [...routesSrc.matchAll(/path:\s*'([^']*)'/g)]
  .map((m) => m[1])
  .filter((p) => p !== '**');

function sourceToRegex(source) {
  const parts = source.split('/').filter((s) => s.length > 0);
  const pattern = parts.map((seg) => {
    if (seg.startsWith(':') && seg.endsWith('*')) return '.+';
    if (seg.startsWith(':')) return '[^/]+';
    return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  });
  return new RegExp('^/' + pattern.join('/') + '$');
}

const rewrites = (vercel.rewrites || []).map((r) => ({
  source: r.source,
  regex: sourceToRegex(r.source)
}));

let failures = 0;

for (const route of routes) {
  const sample = '/' + route.split('/').map((s) => (s.startsWith(':') ? 'x' : s)).join('/');
  const path = route === '' ? '/' : sample;
  if (!rewrites.some((r) => r.regex.test(path))) {
    console.log(`FAIL  route '${route}' (${path}) has no matching rewrite in vercel.json`);
    failures++;
  }
}

const routeSet = new Set(routes.map((r) => '/' + r));
for (const redirect of vercel.redirects || []) {
  const dest = (redirect.destination || '').split('?')[0];
  if (dest.startsWith('http')) continue;
  const sample = dest.split('/').map((s) => (s.startsWith(':') ? 'x' : s)).join('/');
  const known = routes.some((r) => {
    const rp = ('/' + r).split('/').map((s) => (s.startsWith(':') ? 'x' : s)).join('/');
    return rp === sample;
  });
  if (!known && !rewrites.some((r) => r.regex.test(sample))) {
    console.log(`FAIL  redirect '${redirect.source}' points at '${dest}', which is not a route`);
    failures++;
  }
}

const retiredLocations = ['audit.phoenixwebsites.ai'];
function scanDir(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      scanDir(full);
    } else if (/\.(ts|html|js|mjs|json|txt)$/.test(entry.name)) {
      const text = readFileSync(full, 'utf8');
      for (const retired of retiredLocations) {
        if (text.includes(retired)) {
          console.log(`FAIL  ${full.slice(root.length + 1)} still references retired location ${retired}`);
          failures++;
        }
      }
    }
  }
}
for (const dir of ['frontend/src', 'frontend/public', 'backend']) {
  scanDir(join(root, dir));
}

if (failures === 0) {
  console.log(`PASS  all ${routes.length} routes have a vercel.json rewrite, every local redirect destination resolves, and no source references a retired location`);
} else {
  console.log(`FAIL  ${failures} route problem(s) found`);
  process.exit(1);
}
