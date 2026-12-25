# joinnewbie.com

The newbie\* website: a static site for GitHub Pages, built from the approved design (the app repo's
`design/mockups/website.html`, option "A + B": the navy layout on a light blue top).

| Page | What it is |
|---|---|
| `/` | Landing page: hero, how it works, the three sides, run a club, for businesses |
| `/business/` | Business inquiries. The form opens the visitor's email app with a message to partners@joinnewbie.com (no backend, no form service) |
| `/support/` | Help and contact (Apple's Support URL) |
| `/privacy/` | Privacy policy (Apple's Privacy Policy URL) |
| `/terms/` | Terms of use |
| `/community-rules/` | Community rules |

The four text pages went live without the "draft, pending legal review" label on 2026-12-07 (#5). A page can be marked as a draft again with `draft: true` in `scripts/build.mjs`.

## Rules

- **No tracking.** No analytics, ads, pixels, cookies or third-party scripts, fonts or images.
  Everything is served from this repo. `npm run check` fails the build if any appear.
- **Gender neutral.** Pink, blue and the non-binary side's lilac are never used alone. Coral and navy
  are the site's colors.
- Colors and type follow the app's `DESIGN.md`. Lowercase headings and buttons.

## Editing

The HTML files at the root and in each page folder are **built**; don't edit them by hand.

- Text pages: edit `content/<page>.md`.
- Landing and business pages: edit `src/pages/home.html.tmpl` and `src/pages/business.html.tmpl`.
- Header, footer, page titles, the App Store link and the draft flags: `scripts/build.mjs`.
- Styles: `assets/site.css`.

Then:

```sh
npm install
npm run build   # writes the HTML
npm run check   # no trackers, no broken links, drafts still marked
npm run serve   # http://127.0.0.1:4321
```

Commit the built files with the source. CI checks that the committed HTML matches the build.

### When the lawyer signs off

1. Replace `content/support.md`, `privacy.md`, `terms.md` and `community-rules.md` with the
   final text (no `[brackets]` left), and fill in the dates.
2. In `scripts/build.mjs`, set `draft: false` on those pages.
3. `npm run build && npm run check`, commit.

### When the app is on the App Store

Set `appStoreUrl` in `scripts/build.mjs` to the listing's URL. The badge becomes a link and
"coming soon" goes away.

### The waitlist (until launch)

The pre-launch waitlist lives in its own repo (newbie-waitlist: `web/` is the front end, `docs/PUBLISH.md`
the steps). Here it's off until `SITE.waitlistApi` in `scripts/build.mjs` is set to the waitlist
function's URL, `https://<REF>.supabase.co/functions/v1/waitlist`. While it's empty the build is
exactly the site without it. Set, `npm run build` adds:

- the waitlist form at the top of the home page (Lucy's design B), the popping invite tags under it,
  "save my seat" in place of the top bar's App Store badge, and "claim your club's spot" in the club box;
- `/confirm/`, `/spot/`, `/unsubscribe/` (the pages its emails link to: noindex, no referrer, not in the
  sitemap), `/crewneck-rules/`, and Lucy's `/waitlist-admin/` (noindex, not linked);
- a waitlist section in the privacy policy (`content/privacy-waitlist.md`);
- `connect-src <the function's origin>` in the CSP of the pages that load its scripts, and only those.
  `npm run check` fails if any other page can connect, or if the origin isn't https or is local.

Its scripts and admin page are copies of the waitlist repo's `web/` files in `assets/waitlist/`
(`waitlist.css` is the same stylesheet scoped to `.wl`, so it and `site.css` don't clash); its polaroids are
coral blocks with inline icons (no photos: Lucy, 2026-12-23). Don't copy `mock-api.js` (development only). To preview against a local
waitlist stack: `WAITLIST_API=http://127.0.0.1:<port>/functions/v1/waitlist npm run build`, then
`npm run build` again before committing.

## Fonts and images

- Headings use the system's SF Pro Rounded (`ui-rounded`) and fall back to Nunito, served from
  `assets/fonts/` (SIL Open Font License, `assets/fonts/OFL-Nunito.txt`).
- The logo images come from the app repo's `design/brand/`.
- `assets/img/email-logo.png` is the app's sign-in email logo (the app repo's
  `design/brand/email-logo.png`, made by `scripts/render-logo.py`): cream "Newbie" and the coral
  star on navy, 480 × 142, shown 160 wide. The app repo's `supabase/templates/sign-in-code.html`
  loads it from `https://joinnewbie.com/assets/img/email-logo.png`, so keep that path.
- The App Store badge is Apple's official artwork, unaltered, used under Apple's marketing
  guidelines.
