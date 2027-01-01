# Redesign exploration

Design directions for the portfolio: **A (Stage)** and **C (Index)**. **Direction A is now integrated in `portfolio/`**, which is the production project; this
folder remains as the design reference, and C as an exploration.

## Run it
```bash
cd design-exploration
nvm use 24
npm install
npm run dev
```
Open http://127.0.0.1:5199. The first screen lists the two directions; the pill in the corner switches
between them on whatever page you are on.

In A, watch the project covers on the home page: each acts out what the project does, and can be paused.
They are drawings (`src/a/scenes.tsx`), not screenshots.

The photographs are yours, prepared from `images/` (your originals, kept out of Git) by `scripts/photos.py` (see
[Photographs and motion](docs/09-photographs-and-motion.md)). Try **A's home** (the figure changes with
the pillar), **A's About** (curtains, then the longer account), and **C's home and About**.

In each one, try: **Experience and Education**, **Research** and a research entry, adding a research entry in the
dashboard, **Side rail / Top bar** (watch things travel), the three theme buttons, the dashboard
at `#/a/admin` (or `c`) with `Ctrl K`, and a narrow window.

The dashboard's traffic figures are **demonstration data**: nothing is measured. See
[Dashboard analytics](docs/10-dashboard-analytics.md) (definitions and the backend contract, in French). The
**Situation** menu on the analytics screens shows each state: no data, no comparison, errors.

No server or database is involved. The dashboard works on a copy of your content held in the browser
tab, so a reload resets it.

## Look without running it
| Folder | What is there |
|---|---|
| `mockups/refinement/` | **A beside C**: Education and Experience, Research, a research entry, an affiliation; desktop, phone, light, dark, both navigation modes |
| `mockups/public/` | Every public page of A and C, plus dark and side-rail home |
| `mockups/dashboard/` | Overview, projects, editor, certifications, dark, phone |
| `mockups/responsive/` | Tablet and phone, in both navigation modes |
| `mockups/transitions/` | Animated `.webp` of the top bar turning into the side rail, with key frames |

## Read
1. [Reference library](docs/02-references.md)
2. [Libraries and design tools](docs/03-tools-and-libraries.md)
3. [Theme system and design tokens](docs/05-theme-and-tokens.md)
4. [Education, experience and research](docs/08-journey-and-research.md)
5. [Photographs and motion](docs/09-photographs-and-motion.md)
6. [Dashboard analytics: definitions and contract](docs/10-dashboard-analytics.md) (in French)

## What the prototypes are not
- **Not translated.** The FR button shows where the language switch lives.
- **The contact form sends nothing**, and says so.
- **Two entries are drafts** (FMSB and spoken digits): the application has them, the CV does not. They
  appear only in the dashboard.
- **Text in [square brackets] is missing content**, not a claim about you. Facts come from your CV
  (31 December 2026) and, where noted, from project files; headlines, pillar descriptions and the longer
  account on A's About page are copy written for the site, for you to rewrite.
- Not covered: sign-in, error page, custom block pages, single certification pages,
  publications, archive and "unpublished edits" states.

