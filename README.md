# Lost & Found Matcher

A small web app for a university lost-and-found desk: students submit lost
or found item reports, and the app suggests which lost/found pairs might be
the same item.

Built with Next.js (App Router, JavaScript, Tailwind). No external database,
no external APIs — everything runs locally with `npm install && npm run dev`.

## Running it

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000). The app comes
pre-seeded with eight sample reports (see `data/reports.seed.json`) so the
Matches tab has something to show immediately — no manual data entry
required to see the algorithm working. Everything you submit through the UI
is persisted to `data/reports.json` (created on first run) and survives
server restarts.

To reset back to the original seed data, delete `data/reports.json`.

To run the algorithm's self-checks: `node scripts/matching.selftest.js`.

## Approach

The app has three tabs: **Submit report**, **Browse reports**, and
**Matches**. Reports are typed (`lost`/`found`) records with an item name,
category, color, free-text description, location, date, and optional
reporter contact info. The Matches tab compares every open lost report
against every open found report, scores each pair, and shows them ranked
highest-score-first, with a **Strong / Possible / Unlikely** tier and an
expandable "Why this score?" breakdown per pair.

I intentionally kept the data model and UI simple — one form, one list view,
one matches view — and put the real effort into the matching logic and into
being transparent about *why* two reports scored the way they did, since
that transparency is what would actually make a tool like this trustworthy
to a lost-and-found desk operator.

## How matching works

For every open lost/found pair, five signals are scored independently
(each normalized to 0–1) and combined into a weighted average:

| Signal | Weight | What it does |
|---|---|---|
| Item type | 0.30 | Scans the item name + description for ~18 hand-built keyword groups (backpack, wallet, earbuds, keys, water bottle, etc.). Full score if both reports mention the same type; **if both mention a type and the types are different (e.g. wallet vs. backpack), the final score is hard-capped at 25** regardless of everything else — a strong enough signal that no amount of color/location/time agreement should overcome it. |
| Description wording | 0.25 | Tokenizes both descriptions, strips a stopword list, and computes Jaccard similarity (shared words ÷ total distinct words) between what's left. |
| Color | 0.15 | Maps free-text colors to ~12 color "families" (e.g. black/charcoal/dark all count as one family) so wording differences don't break an obvious match. |
| Location | 0.20 | Compares against a small hand-curated list of campus location "neighborhoods" (e.g. cafeteria + coffee shop + student center count as one area). Exact/substring match scores highest, same neighborhood scores partial credit, different neighborhoods score zero. |
| Timing | 0.10 | Exponential decay based on days between the lost date and found date — same day scores ~1.0, a week apart ~0.37, two weeks apart ~0.13. |

**Missing data is excluded, not penalized.** If a report has no color, no
date, or no recognizable item type, that signal is simply left out of the
weighted average (with the remaining weights renormalized) rather than
counted as a mismatch. An incomplete report shouldn't be punished twice —
once for being incomplete, and again by the matcher treating the gap as a
strike against it.

Final scores land in one of three tiers: **≥70 Strong**, **40–69 Possible**,
**<40 Unlikely** (hidden by default, toggle-able in the UI).

All of this is hand-written, dependency-free JavaScript in `lib/matching.js`
and `lib/lexicon.js` — no NLP library, no embeddings, no vector store. See
"Major technical decisions" below for why.

### Validated against the brief's own examples

`scripts/matching.selftest.js` asserts, among other things:
- The brief's "black backpack near the library" / "dark backpack near the
  library entrance" pair scores **Strong**.
- The brief's own "black backpack found at the football field two weeks
  later" variant scores **lower** than the same-day library match and is
  **not** Strong — the brief explicitly frames that example as ambiguous
  ("may or may not be a good match"), and it lands as a **Possible** match
  in practice, which I think is the right answer for a genuinely ambiguous
  case rather than forcing a confident yes/no.
- A wallet report and a backpack report with identical color/location/date
  still gets capped into the Unlikely tier, because they're different kinds
  of object.

## Assumptions

- **Dates are picked, not parsed from prose.** The brief's examples embed
  relative dates in the narrative ("yesterday", "Monday afternoon"). Rather
  than trying to extract dates from free text (unreliable and a rabbit hole
  for a few hours of work), the form has an explicit date picker, and the
  description field is free to contain that same narrative detail for
  color/flavor and for the text-similarity signal.
- **Category is user-selected, not inferred**, and only used for display —
  it doesn't feed into scoring. The item-type lexicon (derived from the
  name/description) is what actually detects "what kind of thing is this",
  since a fixed category dropdown would just push the same ambiguity onto
  the user (is an AirPods case "electronics" or "accessory"?).
- **Only `open` reports are matched against each other.** Marking a report
  "resolved" removes it from future match computations — once an item's
  been claimed, it shouldn't keep surfacing.
- **Contact info is unvalidated free text.** No email/phone format
  enforcement — it's optional, and validating it doesn't meaningfully change
  whether the app is useful.
- **Single-instance, trusted-user assumptions.** No auth, no rate limiting,
  no concurrent-write protection — reasonable for a small internal tool
  demo, not for a public deployment.

## Major technical decisions

- **Next.js App Router**, per request, using its route handlers
  (`app/api/**/route.js`) as a lightweight backend rather than a separate
  server.
- **A JSON file instead of a database.** `lib/store.js` reads/writes
  `data/reports.json` directly. For a few dozen reports and a single dev
  instance, a database adds setup and deployment overhead without adding
  capability. It does mean there's no protection against concurrent writes
  clobbering each other — fine for a demo, not for production (see below).
- **Rule-based matching instead of embeddings or a vector store.** I
  considered this explicitly (see the "AI usage" section — this came up in
  conversation with Claude while planning). My reasoning: a vector store
  earns its keep by making approximate search fast over large collections;
  with a few dozen reports, brute-force comparing every lost report against
  every found report is already instant, so a vector store would be
  infrastructure solving a scale problem this app doesn't have. Embeddings
  without a store (plain cosine similarity in a loop) would give better
  semantic recall than keyword overlap, but require an API key and network
  calls, breaking the "clone and run, zero setup" experience, and would make
  "why did these match" harder to explain than a transparent, inspectable
  weighted rule set. For a tool whose main value is showing its own
  reasoning, transparent beat clever.
- **No test framework** — `scripts/matching.selftest.js` is plain
  `assert`-based checks against the pure scoring function. Adding Jest for a
  handful of assertions felt like more ceremony than the task warranted; if
  this grew into a real codebase, I'd introduce one.

## What I intentionally did not build

- **Geocoding / real distance calculation.** Location matching uses a small
  hand-curated list of campus "neighborhoods" instead of actual coordinates
  or a campus map. It only recognizes locations similar to what's in that
  list; a free-text location with no relation to any known group falls back
  to plain substring matching.
- **NLP date extraction from prose** ("lost it Monday afternoon" → a date).
  Explicit date picker instead (see Assumptions).
- **Semantic/embedding-based text similarity.** Jaccard word overlap instead
  (see Major technical decisions).
- **Accounts, auth, or notifications.** No login, no emailing a user when a
  match appears — reports are just submitted and browsed openly, as you'd
  expect from a small internal tool, not a multi-tenant product.
- **Image upload/comparison.** Everything is text-described; no photos.
- **Editing an existing report.** You can resolve or delete a report, but
  not edit its fields — for a report submitted by mistake, delete-and-resubmit
  was judged good enough for this scope.
- **Pagination / search over reports.** Fine at seed-data scale; would
  matter quickly at real scale.

## What I'd improve for a real product

- **Swap the text-similarity signal for embeddings** (and possibly the
  color/item-type detection too) once there's a large enough, messy enough
  corpus of real free-text reports that keyword lexicons start missing
  things a hand-written list can't anticipate. At that point I'd also
  reconsider a proper vector index — but only once collection size actually
  makes brute-force comparison slow, not before.
- **Real geocoding or an actual campus map graph** instead of hand-curated
  location "neighborhoods", so location scoring generalizes past the spots I
  thought to list.
- **A real database** (Postgres/SQLite) with proper concurrent-write
  handling, plus basic auth so reports are tied to a real student identity
  rather than free-text name/contact fields.
- **Notifications** — email/SMS a student automatically when a new report
  scores as a Strong match against their open report, instead of requiring
  someone to check the Matches tab.
- **A feedback loop**: let staff confirm or reject a suggested match, and
  use that signal to tune the weights (or eventually replace the hand-tuned
  weights with something learned) over time.
- **Photo upload** as a secondary signal alongside text.
- **Audit trail** on resolved matches (who confirmed it, when) for
  accountability at an actual lost-and-found desk.

## AI usage

I used Claude (this conversation) to plan and build the app end-to-end:
drafting the implementation plan (data model, matching algorithm design,
file layout) before writing code, generating the lexicons, the scoring
function, the API routes, and the UI components, then driving the running
app with a Playwright script to verify each tab and both the happy path and
a validation-error path actually work, and to generate the screenshots in
`screenshots/`.

Notably, I explicitly pushed back mid-planning on whether to use a vector
store for matching (a reasonable-sounding idea given the "matching" framing
of the task) and asked for a direct recommendation rather than a menu of
options. The reasoning that came out of that exchange — that a vector store
solves a scale problem this app doesn't have at seed-data size, and that a
transparent rule-based scorer is a better fit when "explain the match" is
itself a requirement — is reflected in the "Major technical decisions"
section above and shaped the whole rest of the design (particularly the
per-component score breakdown in the UI, which only makes sense once you've
decided the algorithm should be explainable rather than a black box).

I also had it fix a couple of its own early mistakes during the build: a
missing closing paren in the first draft of the lexicon file, and an
overly-aggressive React lint rule (`react-hooks/set-state-in-effect`) that
needed a targeted, justified disable comment rather than a workaround, since
the flagged pattern (fetch-on-mount) was actually correct.
