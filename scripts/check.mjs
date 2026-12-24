// Checks the built site: no third-party scripts, fonts or trackers; every local link and image
// resolves; the legal pages carry the draft note until the lawyer signs off; Apple's required
// pages exist; the share pages and the apple-app-site-association file are right (round T3); the
// CSP lets only the waitlist's pages connect, to one https origin. Run after `npm run build`.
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

// GitHub Pages serves the whole repo, source included, so a template saved as .html is a live page
// (an unstyled waitlist form, or the admin page with {{csp}} unfilled). Templates end in
// .html.tmpl; any .html under src/ fails (src/pages/waitlist/ included).
function templateHtml(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return templateHtml(p);
    return name.toLowerCase().endsWith('.html') ? [p] : [];
  });
}
for (const p of templateHtml(join(ROOT, 'src'))) {
  errors.push(`${relative(ROOT, p)}: GitHub Pages would serve this template as a page; name it .html.tmpl`);
}

// connect-src: 'none' on every page, except pages that load the waitlist's scripts
// (assets/waitlist/), which get exactly one origin: the waitlist function's, https, never a local
// address. So a local preview build (WAITLIST_API=http://127.0.0.1:...) can't pass by mistake.
const LOCAL_HOST = /^(localhost|.*\.localhost|127(\.\d+){3}|0\.0\.0\.0|\[::1?\]|10(\.\d+){3}|192\.168(\.\d+){2}|172\.(1[6-9]|2\d|3[01])(\.\d+){2})$/i;
function checkConnect(rel, html) {
  const cspTag = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
  if (!cspTag) { errors.push(`${rel}: no Content-Security-Policy`); return; }
  const connect = cspTag[1].split(';').map((d) => d.trim().split(/\s+/)).find((d) => d[0] === 'connect-src');
  const sources = connect ? connect.slice(1) : [];
  const waitlist = /<script\b[^>]*\bsrc="[^"]*assets\/waitlist\//.test(html);
  if (!waitlist) {
    if (sources.join(' ') !== "'none'") errors.push(`${rel}: connect-src must be 'none' (only the waitlist's pages may connect)`);
    return;
  }
  if (sources.length !== 1) { errors.push(`${rel}: a waitlist page needs exactly one connect-src origin, has ${sources.join(' ') || 'none'}`); return; }
  let url;
  try { url = new URL(sources[0]); } catch { errors.push(`${rel}: connect-src ${sources[0]} isn't an origin`); return; }
  if (url.protocol !== 'https:') errors.push(`${rel}: connect-src ${sources[0]} isn't https`);
  if (LOCAL_HOST.test(url.hostname)) errors.push(`${rel}: connect-src ${sources[0]} is a local address`);
  if (url.origin !== sources[0]) errors.push(`${rel}: connect-src ${sources[0]} must be the origin alone (${url.origin})`);
  const api = html.match(/<meta name="waitlist-api" content="([^"]*)">/);
  if (!api) errors.push(`${rel}: loads the waitlist without <meta name="waitlist-api">`);
  else if (!api[1].startsWith(`${url.origin}/`)) errors.push(`${rel}: waitlist-api ${api[1]} isn't on the connect-src origin`);
}

const TRACKERS = /google-analytics|googletagmanager|gtag\(|plausible|posthog|sentry|segment\.(io|com)|hotjar|facebook\.net|fbq\(|clarity\.ms|mixpanel|amplitude|fonts\.googleapis|fonts\.gstatic/i;

for (const file of htmlFiles(ROOT)) {
  const rel = relative(ROOT, file);
  const html = readFileSync(file, 'utf8');
  // Markup only (tags, <script> and <style>): the privacy page names Sentry and PostHog in its text.
  const markup = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<[^>]*>|[^<]+/g, (m) => (m.startsWith('<') ? m : ''));
  if (TRACKERS.test(markup)) errors.push(`${rel}: mentions a tracker or third-party font host`);
  checkConnect(rel, html);
  for (const [, tag] of html.matchAll(/<script\b([^>]*)>/g)) {
    const src = tag.match(/src="([^"]+)"/);
    if (!src) errors.push(`${rel}: inline <script> (use a file in assets/)`);
    else if (/^(https?:)?\/\//.test(src[1])) errors.push(`${rel}: third-party script ${src[1]}`);
  }
  for (const [, attr, url] of html.matchAll(/\b(href|src)="([^"]+)"/g)) {
    // newbie:// opens the app ("open in newbie*" on the share pages).
    if (/^(https?:|mailto:|#|newbie:\/\/)/.test(url)) {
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
  const html = readFileSync(file, 'utf8');
  if (!html.includes('draft, pending legal review')) {
    // A live page can't show an unfilled [blank] (Apple's reviewers read these pages).
    const blanks = html.match(/<mark class="blank">[^<]*<\/mark>/g) || [];
    if (blanks.length) errors.push(`${page}: no draft note, but unfilled blanks: ${blanks.join(', ')}`);
  }
}
for (const required of ['index.html', 'business/index.html', '404.html', 'robots.txt', 'sitemap.xml', '.nojekyll']) {
  if (!existsSync(join(ROOT, required))) errors.push(`${required} is missing`);
}

// Universal links (round T3): the file Apple reads, with the app and only the share paths.
const AASA = '.well-known/apple-app-site-association';
if (!existsSync(join(ROOT, AASA))) {
  errors.push(`${AASA} is missing`);
} else {
  try {
    const details = JSON.parse(readFileSync(join(ROOT, AASA), 'utf8')).applinks?.details ?? [];
    const ids = details.flatMap((d) => d.appIDs ?? []);
    const paths = details.flatMap((d) => (d.components ?? []).map((c) => c['/']));
    if (!ids.includes('7HFKZB5R48.com.joinnewbie.app')) errors.push(`${AASA}: no appID for com.joinnewbie.app`);
    for (const p of ['/e/*', '/c/*']) if (!paths.includes(p)) errors.push(`${AASA}: no ${p}`);
    for (const p of paths) if (!/^\/[ec](\/\*)?$/.test(p)) errors.push(`${AASA}: ${p} would open the app for more than a shared link`);
  } catch (error) {
    errors.push(`${AASA}: not valid JSON (${error.message})`);
  }
}

// The share pages: no event or club data (round T3), nothing fetched, kept out of search.
for (const page of ['e', 'c']) {
  const file = join(ROOT, page, 'index.html');
  if (!existsSync(file)) { errors.push(`${page}/index.html is missing`); continue; }
  const html = readFileSync(file, 'utf8');
  if (!html.includes('connect-src \'none\'')) errors.push(`${page}/index.html: may fetch data (connect-src)`);
  if (!html.includes('name="robots" content="noindex"')) errors.push(`${page}/index.html: not marked noindex`);
  if (!html.includes('id="open-app"')) errors.push(`${page}/index.html: no "open in newbie*" link`);
  if (readFileSync(join(ROOT, 'sitemap.xml'), 'utf8').includes(`/${page}/<`)) errors.push(`sitemap.xml lists /${page}/`);
}

// The waitlist (only built with SITE.waitlistApi): the email-link pages and Lucy's admin page stay
// out of search and the sitemap, and the development-only mock API is never shipped.
const sitemap = readFileSync(join(ROOT, 'sitemap.xml'), 'utf8');
for (const page of ['confirm', 'spot', 'unsubscribe', 'waitlist-admin']) {
  const file = join(ROOT, page, 'index.html');
  if (!existsSync(file)) continue;
  const html = readFileSync(file, 'utf8');
  if (!/<meta name="robots" content="noindex[",]/.test(html)) errors.push(`${page}/index.html: not marked noindex`);
  if (!html.includes('<meta name="referrer" content="no-referrer">')) errors.push(`${page}/index.html: may send its token as a referrer`);
  if (sitemap.includes(`/${page}/<`)) errors.push(`sitemap.xml lists /${page}/`);
}
if (existsSync(join(ROOT, 'assets', 'waitlist', 'mock-api.js'))) errors.push('assets/waitlist/mock-api.js is for development only: remove it');

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log('site check passed');
