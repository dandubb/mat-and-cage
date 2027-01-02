# Mat & Cage

A static news site plus a collector that reads MMA, jiu-jitsu, boxing, Muay Thai, wrestling, judo and taekwondo outlets' RSS feeds and adds new stories to a growing archive.

## Put it online

1. Create a GitHub repository and push this folder to its `main` branch.
2. In the repository: **Settings > Pages > Source: GitHub Actions**.
3. In **Actions**, run "Update news and publish" once. After that it runs hourly.
4. Register matandcage.com first, then add it under **Settings > Pages > Custom domain** and point your DNS at GitHub Pages.

Optional AI summaries: add a repository secret called `ANTHROPIC_API_KEY`. Without it, new stories show the headline only. Use of the API is billed to your account.

## Run it yourself

    npm install
    npm test
    npm run collect
    npm start

## What to edit

| File | What it controls |
| --- | --- |
| `collector/feeds.json` | Feeds, words that skip a story, words that hold it for review, sport and section keywords |
| `site/data/site.json` | Lead stories and top picks for Home and each sport, results, source names |
| `site/data/events.json` | The events calendar, one per line, in date order. `k`: `enter` or `watch`. `m`: 1 for major events shown on the front page |
| `site/data/athletes.json` | Athlete profiles, UFC champions (`ufc`) and title holders. `k` lists the lowercase names that link news stories to the profile. Update `checked` when you refresh records |
| `site/data/articles.json` | The story archive, one per line |
| `collector/held.json` | Stories naming crimes or allegations. Never published automatically. To run one, copy it into `articles.json` |

The lead and picks stop showing after their `until` dates; the newest stories then take their place. Events, results, athlete records and title holders are edited by hand; `npm test` checks the calendar and records for mistakes. Past events drop off by themselves. FloGrappling, IBJJF, FightBook, Grapplearts and Mat Talk Online stories in the starter archive have no feed in `feeds.json` (Grapplearts and Mat Talk Online block the collector), so new ones must be added by hand.

Feed options: `section` fixes the section, `mixed` sorts a promotion that runs several sports, `english` keeps only the English copy of stories posted in two languages.

## Weekly fight guide

`collector/guide.mjs` writes `site/guides/<Friday>.html` on every update, from the calendar, results and story archive. It uses no AI. A new edition opens each Friday (US Eastern) and covers ten days; older editions stay as they were. It is only as good as `events.json` and the `results` in `site.json`, so keep those current. Run it by hand with `npm run guide`.

## Features

Written features are published only after the owner approves the draft. This repository is public, so never commit an unapproved draft. Save the approved text as JSON outside the repository (format at the top of `collector/feature.mjs`), then run `npm run feature -- /path/to/feature.json`. It makes the page, the features list and the home page spot.

## Newsletter

Mat & Cage Weekly, a free email. The sign-up box stays hidden until `site.json` has a `newsletter` entry: `{ "embed": "https://…" }` for a form page supplied by the email service, or `{ "action": "https://…", "field": "email" }` for a plain form, or `{ "beehiiv": "form id" }` for a beehiiv form (in use since January 1, 2027). If the email service changes, update `site/privacy.html`.

Issues are written as JSON, kept outside this public repository until they are sent, then turned into an email with `node collector/newsletter.mjs issue.json out.html`. Add `--paste` for a plain copy to paste into the beehiiv editor. The email service adds the unsubscribe link and the postal address.

## Ground rules

Headlines link to the original story. The site does not copy article text or photos. Check each outlet's terms before launch and remove any outlet that asks.

## Logo

`brand/logo/` has the full logo, the round M&C mark used in the illustrations (`mat-and-cage-emblem`), icon, favicon, one-color black and white versions, and a link-preview banner, each as SVG and PNG. `brand/make_logo.py` redraws the SVGs.

Colors: mat yellow `#ffcf1a`, cage black `#111111`, belt red `#d3202b`, white. Lettering: Sofia Sans Extra Condensed Black (SIL Open Font License).
