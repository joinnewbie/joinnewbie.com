// Builds joinnewbie.com: plain HTML files GitHub Pages serves as they are (no Jekyll, no Actions).
// `npm run build` writes index.html, business/, support/, privacy/, terms/, community-rules/,
// the share fallback pages e/ and c/, .well-known/apple-app-site-association, 404.html and
// sitemap.xml from src/pages/*.html and content/*.md. Commit the output.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Marked } from 'marked';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const SITE = {
  url: 'https://joinnewbie.com',
  // The App Store listing, once the app is live (https://apps.apple.com/us/app/...). Until then the
  // badge shows with "coming soon" and links nowhere.
  appStoreUrl: '',
  // The iOS app that joinnewbie.com links open (universal links): Apple team ID and bundle id.
  // The team is the one TestFlight builds are signed with (the app repo's eas.json, "testflight").
  // If the app moves to another Apple team, change it here, rebuild and deploy.
  appleAppId: '7HFKZB5R48.com.joinnewbie.app',
};

// What a texted https://joinnewbie.com shows (the app's "invite a friend"): Lucy's navy envelope
// (the app repo's design/mockups/envelope.html, "B, classier, no words"). Home page only: event
// and club links keep their own preview, and so does every other page. Messages and WhatsApp keep
// a picture by its address, so a new one needs a new file name (og-invite-v2.png).
const INVITE_PREVIEW = {
  title: "you're invited to newbie*",
  image: `${SITE.url}/assets/img/og-invite-v1.png`,
  width: 1200,
  height: 630,
  alt: 'a navy envelope with the newbie* logo and a coral seal',
};

// Links shared from the app (app repo, src/lib/shareLinks.ts): /e/?id=<event> and /c/?id=<club>.
// With the app, iPhone opens them in newbie* (the apple-app-site-association file below); without
// it, the fallback page here. The pages show no event or club data: one static page per kind,
// the same for every id, and its script only reads the id from the address to build the
// "open in newbie*" link (connect-src 'none': it can't fetch anything). Showing the event's name
// or day would need a public read of events, and side-only events must not leak.
const SHARE_PAGES = [
  {
    slug: 'e',
    app: 'events',
    title: "you're invited · newbie*",
    description: "Someone sent you a plan on newbie*. Open it in the app to see what it is and say you're going.",
    h1: 'a friend sent you a plan',
    intro: "newbie* is for meeting people when you're new in town.",
    store: 'get newbie*',
    fine: 'see the plan in the app',
  },
  {
    slug: 'c',
    app: 'clubs',
    title: 'a club on newbie*',
    description: 'Someone sent you a club on newbie*. Open it in the app to see it and join.',
    h1: 'a friend sent you a club',
    intro: "newbie* is for meeting people when you're new in town.",
    store: 'get newbie*',
    fine: 'see the club in the app',
  },
];

// Text pages stay marked as drafts until the lawyer signs off. Set `draft: false` per page then.
const TEXT_PAGES = [
  {
    slug: 'support',
    title: 'support',
    h1: "need a hand?<br>we're here.",
    intro: "Questions, problems, or something that doesn't feel right: tell us. A real person reads every email.",
    description: 'Help with newbie*: answers to common questions, and how to reach a real person.',
    sos: true,
    draft: false,
  },
  {
    slug: 'privacy',
    title: 'privacy policy',
    h1: 'privacy',
    intro: 'What we collect, why, and what we never do. The short version first.',
    description: 'The newbie* privacy policy: what we collect, why, and what we never do.',
    draft: false,
  },
  {
    slug: 'terms',
    title: 'terms of use',
    h1: 'terms of use',
    intro: 'The agreement between you and newbie* when you use the app.',
    description: 'The newbie* terms of use.',
    draft: false,
  },
  {
    slug: 'community-rules',
    title: 'community rules',
    h1: 'community rules',
    intro: "How we look out for each other. Everyone agrees to these when they join newbie*.",
    description: 'The newbie* community rules: be kind, meet in public, speak up.',
    draft: false,
  },
];

// Placeholders that are part of the wording ("hi [first name]"), not blanks for the lawyer.
const PLACEHOLDERS = new Set(['city', 'first name', 'club', 'event', 'month', 'your club', 'name', 'your city', 'your name']);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const write = (p, s) => {
  mkdirSync(dirname(join(ROOT, p)), { recursive: true });
  writeFileSync(join(ROOT, p), s);
};

const CSP = [
  "default-src 'self'",
  "img-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "script-src 'self'",
  "connect-src 'none'",
  "form-action mailto:",
  "base-uri 'none'",
  "object-src 'none'",
].join('; ');

function store(base) {
  const img = `<img src="${base}assets/img/app-store-badge.svg" alt="Download on the App Store" width="120" height="40">`;
  return SITE.appStoreUrl
    ? `<a class="store" href="${esc(SITE.appStoreUrl)}">${img}</a>`
    : `<span class="store">${img}<span class="soon">coming soon to the App Store</span></span>`;
}

function nav(base) {
  return `<header class="wrap nav">
    <a class="logo" href="${base || './'}"><img src="${base}assets/img/logo-navy.png" alt="newbie* home" width="640" height="219"></a>
    <nav class="navlinks" aria-label="main">
      <a class="nl" href="${base}#how-it-works">how it works</a>
      <a class="nl" href="${base}#clubs">for clubs</a>
      <a class="nl" href="${base}support/">support</a>
      ${store(base)}
    </nav>
  </header>`;
}

function footer(base) {
  return `<footer class="wrap foot">
  <div>
    <a class="logo" href="${base || './'}"><img src="${base}assets/img/logo-navy.png" alt="newbie* home" width="640" height="219"></a>
    <small>© 2026 newbie LLC</small>
  </div>
  <ul>
    <li><a href="${base}support/">support</a></li>
    <li><a href="${base}privacy/">privacy</a></li>
    <li><a href="${base}terms/">terms</a></li>
    <li><a href="${base}community-rules/">community rules</a></li>
    <li><a href="${base}business/">for businesses</a></li>
    <li><a href="mailto:hello@joinnewbie.com">hello@joinnewbie.com</a></li>
  </ul>
</footer>`;
}

function layout({ base, path, title, description, body, scripts = [], noindex = false, preview = null }) {
  const url = `${SITE.url}/${path}`;
  const previewTags = preview
    ? `
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="${preview.width}">
<meta property="og:image:height" content="${preview.height}">
<meta property="og:image:alt" content="${esc(preview.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(preview.title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${preview.image}">
<meta name="twitter:image:alt" content="${esc(preview.alt)}">`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="newbie*">
<meta property="og:title" content="${esc(preview?.title ?? title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${preview?.image ?? `${SITE.url}/assets/img/og.png`}">${previewTags}
<meta name="theme-color" content="#E2F1FF">
<link rel="icon" type="image/png" href="${base}assets/img/favicon.png">
<link rel="apple-touch-icon" href="${base}assets/img/apple-touch-icon.png">
<link rel="stylesheet" href="${base}assets/site.css">
</head>
<body>
<a class="skip" href="#main">skip to content</a>
${body}
${footer(base)}
${scripts.map((s) => `<script src="${base}${s}"></script>`).join('\n')}
</body>
</html>
`;
}

const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '');

function slugify(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, '')
    .toLowerCase()
    .replace(/^\d+\.\s*/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function renderMarkdown(md) {
  const toc = [];
  const used = new Set();
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        let html = this.parser.parseInline(tokens);
        let id;
        const custom = html.match(/\s*\{#([\w-]+)\}\s*$/);
        if (custom) {
          id = custom[1];
          html = html.slice(0, custom.index);
        } else {
          id = slugify(html);
          let n = 2;
          while (used.has(id)) id = `${slugify(html)}-${n++}`;
        }
        used.add(id);
        if (depth === 2) toc.push({ id, html });
        return `<h${depth} id="${id}">${html}</h${depth}>\n`;
      },
      table(token) {
        const labels = token.header.map((c) => this.parser.parseInline(c.tokens).replace(/<[^>]+>/g, ''));
        const head = token.header.map((c) => `<th scope="col">${this.parser.parseInline(c.tokens)}</th>`).join('');
        const rows = token.rows
          .map((r) => `<tr>${r.map((c, i) => `<td data-label="${esc(labels[i])}">${this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`)
          .join('\n');
        return `<table>\n<thead><tr>${head}</tr></thead>\n<tbody>\n${rows}\n</tbody>\n</table>\n`;
      },
    },
  });
  return { html: marked.parse(md), toc };
}

// "[postal address]" and other blanks still to fill: highlighted, in text only (never inside tags).
function markBlanks(html) {
  return html.replace(/(^|>)([^<]+)/g, (_, gt, text) =>
    gt + text.replace(/\[([^\[\]]{1,200})\]/g, (m, inner) =>
      PLACEHOLDERS.has(inner.toLowerCase()) ? m : `<mark class="blank">${m}</mark>`));
}

// Content links are written root-relative (/privacy/); make them relative so the site also works
// from a GitHub Pages preview address.
const relativize = (html, base) => html.replace(/href="\/(?!\/)/g, `href="${base}`);

const pages = [];

// Landing page
pages.push({ path: '', file: 'index.html', base: '' });
write('index.html', layout({
  base: '',
  path: '',
  title: 'newbie* · you won\'t be "new" for long',
  description: 'Find your people, plans and places in a new city. Events, clubs and spots near you, picked from what you love.',
  body: fill(read('src/pages/home.html'), { nav: nav(''), store: store(''), base: '' }),
  preview: INVITE_PREVIEW,
}));

// Business inquiries
pages.push({ path: 'business/' });
write('business/index.html', layout({
  base: '../',
  path: 'business/',
  title: 'for businesses · newbie*',
  description: 'Reach people who just moved to your city and are looking for their new favorite spots.',
  body: fill(read('src/pages/business.html'), { nav: nav('../'), base: '../' }),
  scripts: ['assets/business.js'],
}));

// Text pages
for (const page of TEXT_PAGES) {
  const base = '../';
  const { html, toc } = renderMarkdown(read(`content/${page.slug}.md`));
  const article = relativize(markBlanks(html), base);
  const draftNote = page.draft
    ? `<p class="draftnote"><b>Draft, pending legal review.</b> This page isn't final until our lawyer signs off. Words in <mark class="blank">[brackets]</mark> are still being confirmed.</p>\n`
    : '';
  const body = `<div class="head">
  ${nav(base)}
  <div class="wrap">
    ${page.draft ? '<span class="draft">draft, pending legal review</span>' : ''}
    <h1>${page.h1}</h1>
    <p>${esc(page.intro)}</p>
  </div>
</div>
${page.sos ? `<div class="wrap"><p class="sos"><b>If someone is in danger, call 911.</b> Then report it to us in the app.</p></div>` : ''}
<main id="main" class="wrap cols">
  <nav class="toc" aria-labelledby="toc-h">
    <h2 id="toc-h">jump to</h2>
    <ul>
${toc.map((t) => `      <li><a href="#${t.id}">${t.html}</a></li>`).join('\n')}
    </ul>
  </nav>
  <article class="prose">
${draftNote}${article}  </article>
</main>`;
  pages.push({ path: `${page.slug}/` });
  write(`${page.slug}/index.html`, layout({
    base,
    path: `${page.slug}/`,
    title: `${page.title} · newbie*`,
    description: page.description,
    body,
  }));
}

// Share fallback pages (round T3): not in the sitemap, and not indexed.
for (const page of SHARE_PAGES) {
  const base = '../';
  write(`${page.slug}/index.html`, layout({
    base,
    path: `${page.slug}/`,
    title: page.title,
    description: page.description,
    noindex: true,
    scripts: ['assets/open-app.js'],
    body: `<div class="head">
  ${nav(base)}
  <div class="wrap">
    <h1>${esc(page.h1)}</h1>
    <p>${esc(page.intro)}</p>
  </div>
</div>
<main id="main" class="wrap shared">
  <p class="get">${esc(page.store)}</p>
  ${store(base)}
  <p class="fine">${esc(page.fine)}</p>
  <p class="fine"><a id="open-app" data-app-route="${page.app}" href="newbie://">open in newbie*</a></p>
</main>`,
  }));
}

// Universal links (round T3): which paths open the app. Only the share pages; the rest of the
// site stays in the browser. GitHub Pages serves dot folders because of .nojekyll.
write('.well-known/apple-app-site-association', `${JSON.stringify({
  applinks: {
    details: [
      {
        appIDs: [SITE.appleAppId],
        components: SHARE_PAGES.flatMap((p) => [
          { '/': `/${p.slug}/*`, comment: `a shared ${p.app === 'events' ? 'event' : 'club'}: /${p.slug}/?id=<id>` },
          { '/': `/${p.slug}`, comment: 'the same, without the trailing slash' },
        ]),
      },
    ],
  },
}, null, 2)}\n`);

// 404: GitHub Pages serves it at any depth, so it uses root paths (right on joinnewbie.com).
write('404.html', layout({
  base: '/',
  path: '404.html',
  title: 'page not found · newbie*',
  description: "This page doesn't exist.",
  body: `<div class="head">
  ${nav('/')}
  <div class="wrap"><h1>this page isn't here</h1><p>It may have moved. Try the <a href="/">home page</a> or <a href="/support/">support</a>.</p></div>
</div>
<main id="main"></main>`,
}));

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${SITE.url}/${p.path}</loc></url>`).join('\n')}
</urlset>
`);

console.log(`built ${pages.length} pages + ${SHARE_PAGES.length} share pages + apple-app-site-association + 404.html + sitemap.xml`);
