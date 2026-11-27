# Keeping Up with the Constructors: F1 learning site

An Astro site. Every page is pre-rendered to static HTML. The only server code is the Pit Wall chat endpoint.

## Running it

```bash
npm install
npm run dev          # http://localhost:4321
npm run build        # production build for Netlify (pages in dist/, Pit Wall as a Netlify Function)
```

`npm run build:preview` makes a self-contained static copy in `dist-preview/client` (used for the shareable claude.ai preview; Pit Wall runs in offline mode there).

Pit Wall needs `ANTHROPIC_API_KEY` in the server's environment (see `.env.example`). Without a key it still works in **offline mode**, answering from the glossary.

## Putting it online (Netlify)

The site is set up for Netlify's free plan (`netlify.toml` holds the settings).

1. Sign up at https://app.netlify.com using **Sign up with GitHub**.
2. Click **Add new project → Import an existing project → GitHub**, and pick `keeping-up-with-the-constructors`.
3. Netlify reads the settings from `netlify.toml`; just click **Deploy**.
4. Your site appears at an address like `something.netlify.app` (rename it under **Site configuration → Change site name**, or add your own domain later).
5. Optional, for live Pit Wall answers: create an API key at https://console.anthropic.com, then in Netlify go to **Site configuration → Environment variables → Add a variable**, name it `ANTHROPIC_API_KEY`, paste the key, save, and choose **Deploys → Trigger deploy**. API usage is billed by Anthropic.

Every change pushed to GitHub redeploys the site automatically.

## Where things live

| You want to change… | Edit this file |
|---|---|
| Site name, nav | `src/data/site.json` |
| Homepage copy, topic cards | `src/data/home.json`, `src/data/topics.json` |
| Start Here guide (detail levels, sections) | `src/data/start-here.json` |
| Race-start demo captions | `src/data/race-start.json` |
| Glossary terms & "Things commentators say" | `src/data/glossary.json` |
| Race Weekend sessions & "Watching with friends?" | `src/data/race-weekend.json` |
| Strategy Lab tyres, cars, presets, pit-wall scenarios | `src/data/strategy-lab.json` |
| Circuits (outlines, points, research vs experience) | `src/data/circuits.json` (+ longer personal essays in `src/content/circuits/<slug>.md`) |
| Drivers & teams | `src/data/people.json` (photos go in `public/images/people/`, licensed only) |
| Race Notes articles | `src/content/notes/*.md` (series list: `src/data/series.json`) |
| The Paddock, Right Now (results, standings, news) | `src/data/now/weekend.json` |
| Points rules for calculators | `src/data/scoring.json` |
| Pit Wall settings & suggested prompts | `src/data/pitwall.json` |

Each JSON file starts with a `_readme` note explaining its fields.

### Writing tips for Sarah
- **Glossary popovers:** in any article or guide, link a word to `/glossary#slug` (e.g. `[undercut](/glossary#undercut)`). Readers get a small pop-up definition without leaving the page.
- **Opinion vs fact:** wrap opinions in `<aside class="my-take">…</aside>` in Markdown (leave blank lines inside, as in the sample notes). It renders as a labelled "My take" box.
- **Placeholder content** is marked with `[Placeholder…]` or `[Sarah…]` text. `PLACEHOLDERS.md` is a checklist of every one, grouped by page; run `npm run placeholders -- --md` to refresh it as you fill things in.
- **People** uses the real 2026 grid (11 teams, 22 drivers) with placeholders for Sarah's text. **The Paddock, Right Now** still shows a fictional sample weekend with its own fictional roster (`src/data/now/sample-roster.json`), so no made-up results are pinned on real drivers. Enter a verified weekend using real driver slugs from `people.json` and set `isSample` to `false`.
- **Updating a race weekend:** edit `src/data/now/weekend.json` after each session. Set `status` to `provisional`/`final`, update `updated`, and list `sources`. Times are ISO with a time zone; readers see their own local time.
- Preview the "This weekend" panel at any moment with `/now?now=2026-11-21T10:00:00Z`.

### Pit Wall rollout
`connectResults` in `src/data/pitwall.json` is **false**: Pit Wall currently explains things using the glossary and guides, and tells readers it isn't connected to results yet. Once the weekend briefing is reliably verified, set it to `true` and Pit Wall will answer from it, with "Based on…" links and updated times.

## Motion
All animation goes through `src/scripts/motion.ts`, which respects both the device's reduced-motion setting and the site toggle in the footer.
