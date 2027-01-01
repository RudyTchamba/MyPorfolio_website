# Education, experience and research

How A and C present the journey and the research. This document describes the prototypes; A has since been
integrated into the application, whose model is in `portfolio/docs/`.

## What goes where
| Item | Education | Experience | Research | Why |
|---|---|---|---|---|
| Master 2, Data Science, 2025–2026, **ongoing** | ✔ | | links to the thesis | CV |
| Bachelor's 2021–2024, GCE A-Level 2019–2020 | ✔ | | | CV |
| UMMISCO, July–October 2025 | | ✔ | ✔ *Laboratory work* | The CV describes reproducing published methods and documenting implementations for the laboratory |
| MIT-Service, IREX, TE-SEA | | ✔ | | CV; development and remote work, no research described |
| Thesis on cost-sensitive credit scoring | | | ✔ *Master's research*, ongoing | Your statement |
| MLNS² team, since 2024 | | | ✔ *Research team* | CV; your name is on the team page of [mlns2.org](https://mlns2.org) |
| I3AFD-LLM School | | | affiliation only, *not research* | A certificate and organising work |
| LithOS talk | | | an output, *presentation* | See below |
| IAoundé, IndabaX, conferences, seminars | | | | Community, on About |
| FMSB | | | | Not in your CV. Still a draft, not merged into MIT-Service |

No academic distinction is shown: the CV records *participation* in the Fomum excellence seminar, not an
award received.

**LithOS is not your research.** The paper is by researchers at Carnegie Mellon University and Meta
([arXiv 2504.15465](https://arxiv.org/abs/2504.15465), SOSP 2025). Your talk is listed as a
presentation and says so on screen.

**MLNS² is described, not credited.** Your CV names training sessions, seminars and talks. They appear as
participation. "My part" reads *to be written* until you say what you have worked on there.

## Education and experience

| | **A: two pages** | **C: one Journey page, two columns** |
|---|---|---|
| Experience | Ledger with large organisation names, a three-year strip showing overlaps, rows that open | Register against a month axis, rows that open |
| Education | A green page of its own: a descending staircase, newest first | A dark transcript panel beside the register |
| Navigation | "Experience" and "Education" both in the menu | "Journey" in the menu |
| Narrow screens | Same two pages; each internship gets its own small axis | Two tabs |
| Strength | Cannot be confused; each has its own mood; room to grow | Both visible at once; overlaps and dates readable in seconds |
| Weakness | Never side by side, except in brief on Home and About; one more menu item | Education is visibly the smaller column; on a phone one half is behind a tab; a third half-year of detail would crowd it |

## Research

| | **A: places** | **C: time board** |
|---|---|---|
| Landing | Environments named at the top, then one full-width composition per research entry, then affiliations and outputs | Entries on a 2024–2026 axis, one account open beside them, then an affiliations table and outputs |
| "Where, with whom, in what context, what I did" | A four-line block in each composition | The same four in the panel, plus the table of relationship against research |
| Detail | Coloured title band, fact rail, sections | Case file, the same shape as a project |
| Affiliation | Its own indigo page with partners | Fact column and research list |
| Narrow screens | Compositions stack | The board becomes a list, each entry with its own account |
| Strength | Each activity feels like a real undertaking; very distinct from the other sections | Periods, environments and overlaps comparable at a glance; stays short as entries are added |
| Weakness | Long already with three entries, very long with ten; the three drawings are specific to these entries, so new ones get text only | Cooler and more tabular; the drawing is small; long French titles dominate the panel |

A detail page lists only what exists. Below it, **[Still to be written: …]** names what is missing, so the
page never pads itself. Today that is a lot: no supervisor for the thesis, no own work under MLNS².

## The two navigation modes on these pages
- **A** rearranges. With the side rail, the fact rail of a research page moves to the right, the
  education staircase becomes stepped rows, and the experience dates move to the right of each entry.
- **C** follows the space left. The rail takes 340 px; when what remains is under 880 px the columns
  become tabs and the research board becomes a list. On a research entry and an affiliation the fact
  column moves to the right, as on project pages.
- Theme, mode, route, open row and scroll position survive the switch, as before.

## Decision
**Direction A was chosen** and is integrated in `portfolio/`. C was judged the quicker one to read for the
journey (periods on one scale, and for each environment whether research came of it); A was kept for its
identity and its sharper separation of education and experience. C remains an exploration.

## Dashboard
Research has its own editor in both directions (`#/a/admin/research`): title, kind of work, status
(planned, ongoing, completed), dates, environments (with a form to add a laboratory, team or programme),
people, context, objective, questions, contribution, participation, methods, tools, outputs, draft or
published. No field asks for a degree. A published entry appears on the public pages at once, with no
page to redesign. In the prototype it lasts until reload.
