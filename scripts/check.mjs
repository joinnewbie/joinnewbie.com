// Checks the built site: no third-party scripts, fonts or trackers; every local link and image
// resolves; the legal pages carry the draft note until the lawyer signs off; Apple's required
// pages exist. Run after `npm run build`.
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set(['node_modules', '.git', 'src', 'content', 'scripts', '.github']);
const errors = [];

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (SKIP.has(name)) return [];
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return name.endsWith('.html') ? [p] : [];
  });
}

const TRACKERS = /google-analytics|googletagmanager|gtag\(|plausible|posthog|sentry|segment\.(io|com)|hotjar|facebook\.net|fbq\(|clarity\.ms|mixpanel|amplitude|fonts\.googleapis|fonts\.gstatic/i;

for (const file of htmlFiles(ROOT)) {
  const rel = relative(ROOT, file);
  const html = readFileSync(file, 'utf8');
  if (TRACKERS.test(html)) errors.push(`${rel}: mentions a tracker or third-party font host`);
  for (const [, tag] of html.matchAll(/<script\b([^>]*)>/g)) {
    const src = tag.match(/src="([^"]+)"/);
    if (!src) errors.push(`${rel}: inline <script> (use a file in assets/)`);
    else if (/^(https?:)?\/\//.test(src[1])) errors.push(`${rel}: third-party script ${src[1]}`);
  }
  for (const [, attr, url] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|#)/.test(url)) {
      if (attr === 'src' && /^https?:/.test(url)) errors.push(`${rel}: remote ${attr} ${url}`);
      continue;
    }
    if (rel === '404.html') continue; // root paths, checked on the live domain
    const target = join(dirname(file), url.split('#')[0]);
    const ok = existsSync(target) && (statSync(target).isFile() || existsSync(join(target, 'index.html')));
    if (!ok) errors.push(`${rel}: broken ${attr} ${url}`);
  }
}

for (const page of ['support', 'privacy', 'terms', 'community-rules']) {
  const file = join(ROOT, page, 'index.html');
  if (!existsSync(file)) { errors.push(`${page}/index.html is missing`); continue; }
  if (!readFileSync(file, 'utf8').includes('draft, pending legal review')) {
    console.warn(`note: ${page} has no draft note (fine once the lawyer has signed off)`);
  }
}
for (const required of ['index.html', 'business/index.html', '404.html', 'robots.txt', 'sitemap.xml', '.nojekyll']) {
  if (!existsSync(join(ROOT, required))) errors.push(`${required} is missing`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('site check passed');
