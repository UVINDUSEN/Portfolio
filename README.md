# Uvindu Seneviratne · Portfolio

Personal site for Uvindu Seneviratne, Data Engineer in Colombo, Sri Lanka.
Live at <https://uvinduseneviratne.vercel.app>.

The whole page is designed as one **data pipeline run**. Each section is a task in the DAG
(`extract → transform → load → model → validate → enrich → serve`) and flips from
*queued* to *running* to *success* as you scroll. When you reach the end, the run log reads
"Pipeline complete · 7 of 7 tasks succeeded".

## What's in it

- **Hero data streams**: raw, noisy records flow in from the left, pass a transform gate and
  leave as clean, coloured lanes that feed the profile "record" card. Your cursor calms the noise.
- **Interactive SQL console**: visitors can query the portfolio itself
  (`SELECT client, project FROM projects WHERE stack LIKE '%Snowflake%';`). It supports
  `SELECT`, `WHERE`, `LIKE`/`ILIKE`, `IN`, `GROUP BY`, `COUNT(*)`, `ORDER BY`, `LIMIT`,
  plus `\dt`, `\d table` and `\?`.
- **Command menu**: press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> to jump to any section,
  copy the email address, download the CV or switch theme.
- **Certifications as a test suite** that "runs" when it scrolls into view.
- Light and dark themes, a mobile menu, a left-hand progress rail on wide screens, and a
  short intro that plays once per visit (click or press any key to skip).
- Respects *reduce motion*: no intro, no smooth scrolling, static visuals.
- Share preview image (`og.jpg`), favicons, web manifest, JSON-LD profile data, sitemap and
  a custom 404 page.

## Files

```
index.html               all page content
404.html                 "row not found" page
assets/css/main.css      design system and layout
assets/js/main.js        motion, hero canvas, SQL console, command menu
assets/vendor/lenis.min.js  smooth scrolling (MIT licence)
assets/img/              portrait, logos, icons, film grain
og.jpg                   1200×630 link preview image
favicon.svg / favicon.ico / apple-touch-icon.png / site.webmanifest
robots.txt, sitemap.xml, vercel.json
```

There is no build step. Vercel serves the files as they are.

## Editing content

- **Text, projects, certifications, volunteering**: edit `index.html`. Sections are marked with
  comments such as `<!-- ============ 03 WORK ============ -->`.
- **SQL console data**: skills, certifications and volunteering are read from the page
  automatically. The `me`, `projects` and `education` tables live in `buildDB()` in
  `assets/js/main.js`, so update them there when you add a project.
- **CV link**: search for `drive.google.com/uc?export=download` (it appears in a few places)
  and in `assets/js/main.js` (`CV`).
- **Portrait**: replace `assets/img/portrait.avif`, `.webp` and `.jpg` (720×900).
- **Custom domain**: if you move off `uvinduseneviratne.vercel.app`, update the canonical URL,
  the `og:` / `twitter:` URLs and the JSON-LD block in `index.html`, plus `robots.txt` and
  `sitemap.xml`.
- After changing `main.css` or `main.js`, bump the `?v=` number where `index.html` links to
  them so returning visitors get the new version.

## Run locally

Any static server works, for example:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.
