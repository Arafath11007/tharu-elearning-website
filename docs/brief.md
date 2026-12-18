# Build brief: EduFex

The owner's brief. The only change is the agent names in section 2, which the owner asked for later.

## 1. Product

EduFex is the website of Rajesh, an online trader in Indian (NSE, BSE) and US (NYSE, Nasdaq) stocks who teaches trading and stock market courses.

The site has two jobs, in this order:
1. Make a visitor trust Rajesh as a teacher (portfolio).
2. Help them choose a course and send an enquiry (course showcase).

Audience: beginners and early-stage traders in India, mostly on phones. Language: English. Currency: INR.

Out of scope for now: payments, student login, video hosting, admin panel. Design the code so they can be added later without a rewrite.

## 2. Skills and agents

Before writing any UI, load the `frontend-design` skill and follow its two-pass process (plan, critique against this brief, then build). Use any other installed skill that fits the step, such as testing or code review.

Subagents in `.claude/agents/`:

| Agent | Owns | Must not touch |
|---|---|---|
| `strategist` | `docs/design.md`, design tokens, wireframes, copy, visual review | application code |
| `frontend-developer` | `apps/web` | `apps/api` |
| `backend-developer` | `apps/api`, database, seed data | `apps/web` |
| `tester` | tests, accessibility, performance, security; reports findings, does not fix | feature code |

`strategist` and `frontend-developer` have the frontend-design skill. Run `frontend-developer` and `backend-developer` in parallel only after the API contract is written in `docs/api.md`.

## 3. Stack

- Monorepo: `apps/web`, `apps/api`, `docs`, `docker-compose.yml`
- Web: Next.js (App Router), TypeScript strict, Tailwind CSS, Motion for UI transitions, GSAP ScrollTrigger only if a scroll sequence needs it
- API: Python, FastAPI, Pydantic v2, SQLAlchemy 2 (async), Alembic, PostgreSQL, managed with `uv`
- Use current stable versions and check official docs instead of relying on memory

Architecture rules:
- All editable content (profile, courses, modules, lessons, FAQs, site settings) lives in the database and reaches the web app only through the API. No course text hard-coded in components.
- Layers: router, service, repository. Keep it plain; no abstractions without a second user.
- Content tables have `slug`, `status` (draft or published), `sort_order` and timestamps, so a CMS can be added later.
- Web pages are statically generated with revalidation. Generate TypeScript types from the OpenAPI schema.

API for this phase:
- `GET /api/v1/profile`
- `GET /api/v1/courses` (filters: market, level)
- `GET /api/v1/courses/{slug}`
- `GET /api/v1/faqs`
- `POST /api/v1/enquiries` with validation, rate limit and a honeypot field
- `GET /health`

## 4. Design direction

Idea: **a trader's annotated chart**. Rajesh's skill is reading a chart and explaining what he sees, so the site should feel like sitting beside him while he marks one up: graph paper, pencil notes, precise lines. Calm and exact, never a "get rich" trading floor.

Palette (light theme only for now):

| Token | Hex | Use |
|---|---|---|
| paper | `#F3F6F9` | page background, with a faint graph grid in the hero |
| ink | `#10263F` | text, dark sections |
| cobalt | `#2352D9` | links, buttons, chart annotations |
| marigold | `#F0A30A` | highlighter strokes and the one focal mark per screen |
| gain | `#0F8065` | chart data only |
| loss | `#C2413B` | chart data only |

Type: **Bricolage Grotesque** for headings, **Instrument Sans** for body and UI, with tabular figures for prices and durations. Self-host through `next/font`. Sentence case. Body line length under 75 characters.

Signature element (spend the boldness here): a **chart replay** in the hero.
- A custom SVG candlestick chart that draws in once on load.
- The visitor can scrub through it. Rajesh's notes appear at the entry, stop-loss and exit.
- A toggle switches between an India example and a US example. One of the two is a losing trade, with a note on what limited the loss.
- Use invented symbols and synthetic data, labelled "Illustrative example, not a recommendation".
- Works with touch and keyboard, and has a text equivalent.

Second moment, on the About page: **Rajesh's trading day**, a 24-hour timeline in IST showing the Indian and US sessions, preparation and class hours. Calculate US hours from the `America/New_York` time zone so daylight saving is correct. Mark it as regular session hours, excluding holidays.

Motion rules:
- Soft easing, 200 to 500 ms for UI, no bouncing.
- One orchestrated page-load sequence; after that, motion mostly answers the visitor (filtering, expanding the syllabus, form confirmation).
- Animate only transform and opacity, or SVG stroke.
- Respect `prefers-reduced-motion` with a complete static version.

This must not look like a generic AI-generated site. Do not use:
- purple or blue gradient washes, glassmorphism, glowing blobs
- black background with neon green
- a hero of big headline plus three stat counters
- rows of identical rounded cards with icon, title, sentence
- fade-up on every section
- tracked all-caps eyebrow labels, one coloured word in a headline, arrows on every button
- stock photos of bulls, bears or people pointing at screens, emoji as icons

Vary layout by content: courses read as a learning path, the story as an editorial page, the syllabus as an expandable outline. Use a clearly marked image placeholder for Rajesh's photo.

## 5. Pages

1. **Home**: chart replay hero, who Rajesh is, learning path of courses, how a class works, FAQ, enquiry call to action.
2. **About Rajesh**: story, trading approach, markets covered, trading day, vision, mission.
3. **Courses**: filter by market and level, compare duration, format, prerequisites and price.
4. **Course detail** (`/courses/[slug]`): who it is for, who it is not for, outcomes, weekly syllabus, format, price, FAQ, enquiry form with the course preselected.
5. **Contact**: enquiry form with consent checkbox.
6. **Disclaimer, Privacy, Terms, Refunds** (draft text marked "needs legal review").
7. Custom 404.

## 6. Demo content (all placeholder, editable later)

Rajesh: trades Indian and US equities; has traded for 12 years; teaches in small live batches; puts risk control before entries.

Vision: every new trader in India understands the risk before placing the order.

Mission: teach market reading and risk discipline through patient, practical lessons on historical charts, with no tips and no promises.

| Course | Level | Length | Price |
|---|---|---|---|
| Market foundations | Beginner | 4 weeks | ₹4,999 |
| Reading price action | Intermediate | 6 weeks | ₹9,999 |
| Risk and position sizing | All levels | 3 weeks | ₹5,999 |
| US stocks from India | Intermediate | 5 weeks | ₹11,999 |

For each, write a realistic syllabus with 3 to 6 lessons per week. For the US course, cover remittance rules, tax and currency risk at a high level and flag facts that need verification.

## 7. Trust and compliance rules

- No profit claims, win rates, guaranteed returns, buy or sell calls, or "live trading" promises.
- No invented testimonials, student numbers, press logos, certificates or registration numbers. Build the testimonial component but keep it hidden until real ones exist.
- No live or recent market data. Synthetic chart data only.
- Show a short risk disclaimer in the footer and on every course page.

## 8. How to work

Work in phases. Commit after each one.

0. **Plan.** `strategist` writes `docs/design.md` (tokens, type scale, wireframes for mobile and desktop, motion list). Write `docs/api.md` and the data model. **Stop and show the owner before building.**
1. **Foundation.** Scaffold, Docker Compose, migrations, seed script, design tokens, `CLAUDE.md` with commands and conventions.
2. **Build.** API and static pages in parallel.
3. **Interaction.** Chart replay, trading day, transitions.
4. **Review.** Screenshot every page at 375, 768 and 1440 px (use Playwright), have `strategist` critique them against section 4, fix, then have `tester` run its checks.

## 9. Done means

- `docker compose up` starts everything with seeded content, from a clean clone
- Editing a course in the database changes the site after revalidation
- Lighthouse mobile: performance 90+, accessibility 95+, SEO 95+
- No horizontal scroll at 360 px; full keyboard use; visible focus; WCAG AA contrast
- API tests with pytest; Playwright tests for course filtering and enquiry submission
- README covering setup, content editing and next steps for the CMS

When something is unclear, choose the simpler option, record it in `docs/decisions.md`, and carry on.

## 10. Changes from the owner, 16 December 2026

The plan is approved with these changes. **This section wins over everything above it.**

1. **MVP first.** Every feature works end to end, in its simplest complete form. Design quality is the exception: it is never the thing that gets cut.
2. **Courses are mostly pre-recorded,** studied at the student's own pace as on Udemy. A course can also be live, or recorded with live sessions. Course lengths in section 6 become the suggested pace. Copy must stop describing small live batches as the main format.
3. **Students enquire through the contact form for now.** Student accounts and a chatbot come later. No fake buy, enrol, log in, play or chat controls in the meantime.
4. **The teacher's details are set from the backend:** his profile, years of experience, photo, and his timetable, including when he is available live. A non-technical person must be able to do this, so a simple password-protected admin replaces "admin panel out of scope". It also edits courses and FAQs and shows enquiries.
5. **The site needs an area about the teacher** with his experience, registrations, certificates and track record. The site exists to showcase the courses and him.
6. **A stand-in teacher photo is fine.** It must be free to use, marked as a placeholder on the page, and replaceable from the admin.
7. **The design must look engineered, not AI-generated or typical.** Third-party skills, tools and MCP servers are allowed.
8. **A project manager agent** plans and tracks the work as a real IT company would.

How section 7 applies to the teacher area:

- Real registrations, certificates and records have not been supplied. Until they are, the page shows visibly marked empty slots ("Certificate to be added"). Never invent an issuer, number, date, employer or result.
- "Track record" means career and teaching history, and documents that can be checked. It does not show returns, profit, win rates or P&L. Anything more needs the owner's decision after legal advice.
- A placeholder entry must never look like a real credential, including in screenshots.

## 11. Redesign requested by the owner, 17 December 2026

The owner wants the UI and UX redesigned so it looks like a bespoke, professionally engineered product. **This section wins over everything above it on visual design.** Section 7 (compliance) and section 10 still apply in full.

Asked for:

1. **Design system first,** in CSS variables and Tailwind: one neutral surface ramp, one high-contrast ink, one restrained accent. No neon gradients, no multi-colour icons. A distinctive display font with a clean body font, -0.03em tracking on large headings, generous body line height. Section padding of 96 to 128 px on desktop. Asymmetric or editorial layouts, not repeated three-column icon grids.
2. **Page architecture:** slim dismissible announcement bar; sticky glass header with minimal navigation, a crisp logo and one main button; high-impact hero with a clear promise, subheading, two actions and an interactive product-focused centrepiece; feature and proof sections as a structured bento or alternating splits with real micro-interactions; polished multi-column footer with a closing call to action.
3. **Components and motion:** start from shadcn primitives where they fit. Staggered hero reveal, section entrances on scroll, tactile hover states, 150 to 400 ms with ease-out curves, and `prefers-reduced-motion` respected.
4. **Visual check:** screenshots at 1440 x 900 and 390 x 844, read critically for alignment, contrast, overflow and template clichés, and fixed before finishing.

How conflicts are settled:

- **Aesthetic:** the owner left the choice open. The strategist chooses it and records why.
- **One accent:** this ends cobalt plus marigold plus gain and loss colours. Candles must work without red and green, for example hollow and filled.
- **Proof:** no testimonials, numbers or logos exist, so none are invented. Proof comes from Rajesh's record, his method, sample teaching and the syllabus. Empty slots still look empty.
- **Announcement:** its text and link are set in the admin, and the bar is absent when the text is blank. It must state a fact, never false urgency.
- **Newsletter:** nothing sends one, so the footer has the call to action instead.
- **`design-revision` MCP:** not available on this machine. shadcn is.

## 12. Owner's feedback on the redesign sample, 17 December 2026

"Better than the previous one, but still not up to the level yet." **This section wins over everything above it.**

1. **The first screen opens on a market chart with the banner text,** and the visitor chooses which stock it shows.
2. **Reference for quality and feel:** https://in.tradingview.com/, as the personal portfolio of one trader. Inspired by it, not copied.
3. **A UI/UX engineer agent** designs and checks the interface.

This replaces "no live or recent market data" for the chooser chart only. Lessons, examples and Rajesh's annotations still use synthetic prices.

Facts checked on 17 December 2026:

- TradingView's free embed works for BSE symbols ("End-of-day data") and for NASDAQ and NYSE ("15 min delayed"). NSE symbols return "This symbol isn't available here". Its attribution must stay visible.
- SEBI circular of 8 May 2026, in force from 1 July 2026: a person engaged solely in education should not use price data of the preceding thirty days "to speak/talk/display the name of any security ... indicating the future price, advice or recommendation". Whether a neutral public chart is covered needs the lawyer.

So the chart stays neutral: no notes, signals or opinions from Rajesh on it; its data age is stated; it can be switched off before launch, leaving a complete first screen with the synthetic practice chart.

## 13. Design approved by the owner, 17 December 2026

The owner approved `docs/redesign/home-v2.html` ("this is really good. lets go forward with this design"), including the headline "Mumbai by day. New York by night." Build it across the whole site. **This section wins over everything above it.**

Added by the owner:

1. **A loading animation on the first visit,** built from trading candles.
2. **Smooth animation while scrolling.**

Limits on both:

- The loader shows once per browser session, on the first page opened, and lasts as little time as it can (about 1.2 s at most). It never waits for TradingView. It is skipped with reduced motion and without JavaScript, and a failed script can never leave it covering the page.
- Scrolling stays native: no library takes over the wheel or touch. Movement comes from what enters and reacts as the page scrolls, and from smooth in-page links. Content is readable even if the animation never runs.
- Candles in the loader are decoration, so they must not suggest a rising market or a profit.
- **The market chart has an on/off switch in the admin,** off by default, so it stays off in production until the lawyer clears it. Development has it on.

## 14. Market chart module (owner, 18 December 2026)

- Keep TradingView for now. Add a setting to switch the Home market chart between TradingView and our own chart at any time, as one module with its own documentation.
- Our own chart uses exchange end-of-day files (open data), always at least 31 days old, drawn with the open-source Lightweight Charts library.
- Research which open data sources can feed our own chart and list the best.
- A new agent, the trading and stock market expert (`trading-expert`), assesses and advises on market decisions.
- Production keeps the chart off until the owner clears the legal side; client presentations show it on.

## 15. Market data and companies editable in the admin (owner, 18 December 2026)

- The admin chooses **sample data or real data** for our own chart.
- **Real data** shows only once the owner fills in every required detail: provider name, the attribution text the licence requires, a licence reference, and a tick confirming the licence allows public display.
- Real prices come in **both ways**: a CSV upload per company in the admin, and an API key for a provider, with the site fetching prices itself. Each provider gets its own adapter.
- **The companies in the picker** (name, market, symbol, ISIN) are edited in the admin, not in code.
