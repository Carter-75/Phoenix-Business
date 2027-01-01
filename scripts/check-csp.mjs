// CSP script host guard. Born in the January 2027 samwise gardening pass
// after the same problem was fixed three times: a third-party loader
// shipped in frontend/src/index.html and the Content-Security-Policy in
// vercel.json did not list a host the loader actually loads from, so the
// browser blocked it (Google tag hosts, checker fixes round 2, commit
// 3ab2389; Clarity opened for www.clarity.ms in f0cce2d, then
// scripts.clarity.ms had to be added in c9b9fc9). The same pass found a
// fourth, still live instance: the Meta Pixel loader added in 8fd50cd
// loads https://connect.facebook.net/en_US/fbevents.js, which script-src
// did not list.
//
// Checks, with no dependencies:
// 1. Every external script origin loaded by frontend/src/index.html
//    (src="https://..." attributes and .src = 'https://...' assignments)
//    is listed in, or covered by a wildcard in, the CSP script-src
//    directive in vercel.json.
// Note: a loader can inject further hosts itself (Clarity's tag loads
// scripts.clarity.ms). Those hosts are not visible in index.html, so
// they stay a rule in AGENTS.md, not a check here.
// Run with: node scripts/check-csp.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vercel = JSON.parse(readFileSync(join(root, 'vercel.json'), 'utf8'));
const indexHtml = readFileSync(join(root, 'frontend/src/index.html'), 'utf8');

let csp = '';
for (const group of vercel.headers || []) {
  for (const header of group.headers || []) {
    if (header.key === 'Content-Security-Policy') csp = header.value;
  }
}
if (!csp) {
  console.log('FAIL  no Content-Security-Policy header found in vercel.json');
  process.exit(1);
}

const scriptSrc = (csp.split(';').map((d) => d.trim()).find((d) => d.startsWith('script-src')) || '')
  .split(/\s+/)
  .slice(1);

function covered(origin) {
  return scriptSrc.some((entry) => {
    if (entry === origin) return true;
    if (entry.includes('*')) {
      const suffix = entry.replace(/^https?:\/\//, '').replace(/^\*\./, '');
      return origin.replace(/^https?:\/\//, '').endsWith(suffix);
    }
    return false;
  });
}

const origins = new Set();
for (const match of indexHtml.matchAll(/<script[^>]*\ssrc\s*=\s*["'](https:\/\/[^"']+)["']/g)) {
  origins.add(new URL(match[1]).origin);
}
for (const match of indexHtml.matchAll(/\.src\s*=\s*["'](https:\/\/[^"']+)["']/g)) {
  origins.add(new URL(match[1]).origin);
}

let failures = 0;
for (const origin of origins) {
  if (!covered(origin)) {
    console.log(`FAIL  index.html loads a script from ${origin}, which is not in the CSP script-src in vercel.json`);
    failures++;
  }
}

if (failures === 0) {
  console.log(`PASS  all ${origins.size} external script origins in index.html are covered by the CSP script-src`);
} else {
  console.log(`FAIL  ${failures} CSP script host problem(s) found`);
  process.exit(1);
}
