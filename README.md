# joinnewbie.com

The newbie\* website: a static site for GitHub Pages, built from the approved design (the app repo's
`design/mockups/website.html`, option "A + B": the navy layout on a light blue top).

| Page | What it is |
|---|---|
| `/` | Landing page: hero, how it works, the two sides, run a club, for businesses |
| `/business/` | Business inquiries. The form opens the visitor's email app with a message to partners@joinnewbie.com (no backend, no form service) |
| `/support/` | Help and contact (Apple's Support URL) |
| `/privacy/` | Privacy policy (Apple's Privacy Policy URL) |
| `/terms/` | Terms of use |
| `/community-rules/` | Community rules |

The four text pages went live without the "draft, pending legal review" label on 2026-12-07 (#5). A page can be marked as a draft again with `draft: true` in `scripts/build.mjs`.

## Rules

- **No tracking.** No analytics, ads, pixels, cookies or third-party scripts, fonts or images.
  Everything is served from this repo. `npm run check` fails the build if any appear.
- **Gender neutral.** Pink and blue only ever appear together, never one alone. Coral and navy
  are the site's colors.
- Colors and type follow the app's `DESIGN.md`. Lowercase headings and buttons.

## Editing

The HTML files at the root and in each page folder are **built**; don't edit them by hand.

- Text pages: edit `content/<page>.md`.
- Landing and business pages: edit `src/pages/home.html` and `src/pages/business.html`.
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
