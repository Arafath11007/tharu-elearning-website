# EduFex delivery plan

Turns `docs/brief.md` into work someone can check. The latest numbered section of the brief wins. Progress is in [status.md](status.md).

A ticket is done when the project manager has checked its evidence, not when its owner reports it. Fixes found in review go back to the ticket's owner and are tracked in the review file, not as new tickets here.

- [Milestone 2: redesign](#milestone-2-redesign) is the current work.
- [Milestone 1: first version](#milestone-1-first-version) is built and tested. Its acceptance criteria still apply wherever milestone 2 does not replace them.

# Milestone 2: redesign

Covers brief sections 11 to 13, on branch `redesign`. Compliance (section 7) and section 10 still apply in full.

**Which design to follow:** `docs/redesign/home-v2.html` for Home. Until UX-2 is done, `docs/design.md` describes the replaced "cover sheet" version, so do not build from it.

## Order and gates

```
UX-1 motion ─────────┬─> UX-2 design.md ──┐
COPY-1 copy ─┬─> UX-3, UX-4 prototypes ───┴─> GATE A ─> WEB-11 to WEB-15 ─┐
             └─> API-9 seed copy                                          │
CON-1 headline fields ─> API-9 ─> WEB-10                                  │
WEB-8 foundation ─> WEB-9 first screen, WEB-10 rest of Home ──────────────┤
                                                                          v
MRG-1 merge <─ owner <─ ACC-1 <─ GATE C <─ TST-4 to TST-6 <─ GATE B <─ REV-3, REV-4
```

| Gate | Passes when | Who decides |
|---|---|---|
| **A. Ready to build motion and inner pages** | UX-1 to UX-4 and COPY-1 are checked, and agree with each other and with `api.md` | Project manager checks, lead accepts |
| **B. Design sign-off** | REV-3 and REV-4 are signed for one named build, with no open blocker or should-fix finding | UI/UX engineer and strategist |
| **C. Release check** | Tester recommends it, and no blocker or major finding is open | Lead |

After Gate B, any visible change goes back to both reviewers. Merging needs the owner's yes. Launching is separate: see "Blocks launch" in [status.md](status.md).

## Tickets

| ID | Owner | Depends on | Ticket |
|---|---|---|---|
| CON-1 | lead | none | Add the new Home headline to `api.md` |
| OPS-3 | lead | none | Remove outdated design rules; settle the loose root files |
| API-8 | backend | none | Market chart switch and shorter announcement |
| API-9 | backend | CON-1, COPY-1 | Headline fields and new copy in the seed |
| COPY-1 | strategist | none | Copy for every page |
| COPY-2 | strategist | none | Privacy text for TradingView |
| UX-1 | UI/UX | none | Loader, scroll motion and "How a course works", in the Home prototype |
| UX-2 | UI/UX | UX-1 | Rewrite `design.md` for the approved design |
| UX-3 | UI/UX | COPY-1 | Prototypes: About and Contact |
| UX-4 | UI/UX | COPY-1 | Prototypes: Courses and course page |
| WEB-8 | frontend | none | Foundation: tokens, fonts, header, announcement bar, closing call, footer |
| WEB-9 | frontend | WEB-8, API-8 | Home: first screen and chart |
| WEB-10 | frontend | WEB-8, API-9 | Home: the other sections |
| WEB-11 | frontend | Gate A, WEB-9, WEB-10 | Loader |
| WEB-12 | frontend | Gate A, WEB-9, WEB-10 | Scroll motion and "How a course works" |
| WEB-13 | frontend | Gate A, WEB-8, API-9 | About |
| WEB-14 | frontend | Gate A, WEB-8, API-9 | Courses and course page |
| WEB-15 | frontend | Gate A, WEB-8, COPY-2 | Contact, legal pages, 404, error page, shared-link picture |
| REV-3 | UI/UX | all WEB | Audit of the real pages: look and use |
| REV-4 | strategist | all WEB | Review of the real pages: message and compliance |
| TST-4 | tester | Gate B | Function and regression tests |
| TST-5 | tester | Gate B | Accessibility, layout and performance |
| TST-6 | tester | Gate B | Compliance, privacy and security |
| ACC-1 | project manager | Gate C | Final acceptance against the table below |
| MRG-1 | lead | ACC-1, owner's approval | Merge into `main` |

## Done when

### Contract and API

**CON-1:** `api.md` and `data-model.md` name fields for both lines of "Mumbai by day. New York by night.", so each can light up with its market. They say what `headline` is for now: the practice trade.

**OPS-3:** `CLAUDE.md`, `frontend-developer.md` and `strategist.md` no longer mention marigold or gain and loss colours. `decisions.md` marks the choices that section 13 replaces, including "The hero text stays still on load" and "Only bars enter on scroll". The root `package.json`, its lock file and `.mcp.json` are either committed for a stated reason or removed.

**API-8:** the switch can be changed in the admin, is off in a new database and in the seed, and reaches `/profile` at once after saving. Its help text says to wait for the lawyer. The way to turn it on in development is written down. The seeded announcement fits one line at 390 px. Migration goes up, down and up. API checks pass.

**API-9:** the CON-1 fields are in the model, admin, API, schema and web types, and admin help text says where each headline appears. Database text matches `copy-v2.md`. Because the seed never overwrites existing rows, the ticket also says how an existing development database gets the new text, without touching rows Rajesh has edited.

### Copy

**COPY-1:** `docs/redesign/copy-v2.md` covers Home, About, Courses, course pages, Contact, legal page headings, 404, error page, chart and form states, and page titles and descriptions. Each text is marked "database" (with its field) or "interface". It makes no profit claim, invents no proof and creates no false urgency. Anything Rajesh must confirm is listed.

**COPY-2:** the Privacy draft says that with the market chart on, TradingView receives the visitor's IP address, page address and chosen company. It is true with the switch on and off. The cookie sentence is checked against what the chart frame really stores. It stays marked "needs legal review".

### Design

**UX-1:** in `home-v2.html`:
- The loader is made of candles, with no rising pattern and no red or green. It follows every limit in WEB-11.
- A motion list gives each movement's trigger, property, duration and reduced-motion version. It includes the staggered hero reveal, section entrances, hover states and in-page links.
- "How a course works" is clearly stronger than in `v2-full-1440.png`, with before and after screenshots and a stated reason.
- Screenshots or a recording show the loader at start, middle and end, at 1440 x 900 and 390 x 844.

**UX-2:** `design.md` makes all eight changes listed in `v2-notes.md` and includes the UX-1 motion list. It specifies legal pages, 404 and error page, which get no prototype. It defines the complete first screen with the market chart off, and says which shadcn parts are used or why none are, including for the company list. No rule from the cover sheet version remains. Contrast ratios are calculated by script.

**UX-3 and UX-4:** each page has a working prototype using `copy-v2.md` and only fields in `api.md`, with screenshots at 1440 x 900 and 390 x 844 and no sideways scroll at 320 px.
- UX-3: teacher area with empty and real entries, labelled stand-in photo, weekly timetable, every form state.
- UX-4: filter, no results, comparison, syllabus, and recorded, live and mixed courses.

### Build

**WEB-8:**
- Colours exist only in the token file and match the prototype. Large headings track at about -0.03em. Section padding is 96 to 128 px on desktop.
- The announcement bar shows the API text, is absent with no gap when blank, and stays dismissed until the text changes.
- The header is sticky, with two links and one main button. The footer has the closing call, columns and risk disclaimer, and no newsletter.

**WEB-9:**
- Switch on: the visitor chooses from the Indian and US lists by mouse, touch and keyboard. Data age, "not a recommendation" and TradingView's credit are always visible. Nothing from Rajesh appears on the chart.
- Switch off: the first screen is complete with the practice chart, and the browser makes **no request** to TradingView.
- Blocked or failed chart, no JavaScript, and slow network each end with the practice chart, not a blank.
- The security policy allows frames from TradingView's widget address and nothing else new.
- The page shows the right side from 7 pm to 6 am IST without a visible flash of the other one.

**WEB-10:** the sections match the prototype at both sizes. Profile, course, lesson and FAQ text comes from the API. The practice trade works by mouse, touch and keyboard, shows the same sums as its unit tests, and is labelled as invented. US hours pass the clock-change tests. The course count and lesson count are calculated.

**WEB-11:** tested on Home and on one inner page as the first page opened:
- Shows once per browser session, about 1.2 s at most, and does not wait for TradingView.
- Never shows with reduced motion or without JavaScript.
- Goes away by itself when the site's scripts are blocked.
- Animates only transform, opacity or SVG stroke.

**WEB-12:** movement matches the motion list. No script listens to the wheel or touch to move the page, and no smooth-scroll library is installed. With scripts blocked, or after jumping to the end of the page, all content is visible. Reduced motion removes the movement and instant links replace smooth ones. "How a course works" matches UX-1.

**WEB-13, WEB-14 and WEB-15:** each page matches its prototype or its `design.md` section, and still meets the milestone 1 criteria for that page (WEB-3 to WEB-7). The shared-link picture and site icon use the new design.

All WEB tickets: types, lint and web tests pass.

### Review and release

**REV-3 and REV-4:** findings are recorded in `docs/design-review.md` with page, width, problem, fix and severity, for a named production build. Evidence is first-screen and full-page shots of every page at 1440 x 900 and 390 x 844, checked also at 320, 768 and 1920. Home is reviewed on both sides, with the chart on, off and failed. REV-3 also covers the loader and scrolling in use, and compares the result with the TradingView reference for quality without copying it.

**TST-4:** old tests for the replaced design are updated or removed with a reason. All API, web and browser suites pass. New browser tests cover the switch both ways, chart failure, company list, every WEB-11 limit, WEB-12 with scripts blocked, and the announcement bar. One check reports if TradingView's undocumented "chart has drawn" messages stop arriving.

**TST-5:** Lighthouse mobile on every page **as a first visit, with the loader running**, and Home with the switch on and off: performance 90+, accessibility 95+, SEO 95+. No sideways scroll at 320 to 1920 px or with text at 200%. Keyboard, focus, contrast and reduced motion pass on both sides.

**TST-6:** no profit claims, invented proof, opinions on the market chart, or fake controls. Prices are never called live. Placeholders look like placeholders. Privacy text matches recorded network requests with the switch on and off. Test enquiries are deleted.

**ACC-1:** every row below has evidence the project manager opened or ran.

**MRG-1:** the owner has seen the final screenshots **with the market chart on and off**, and said yes. After merging, a clean clone of `main` starts and shows the redesign with the switch off.

## Every request and its proof

"Shots" are the REV-3 screenshots.

| Owner's request | Ticket | Evidence |
|---|---|---|
| **11.1** One neutral ramp, one ink, one accent, no neon or multi-colour icons | UX-2, WEB-8 | Token file; search for colours elsewhere; shots |
| 11.1 Display and body fonts, tight headings, generous body text | WEB-8 | Computed styles; shots |
| 11.1 Section padding of 96 to 128 px | WEB-8 | Measured on desktop |
| 11.1 Asymmetric layouts, no repeated three-column icon grids | UX-3, UX-4, REV-3 | Shots and sign-off |
| **11.2** Slim, dismissible announcement bar, set in the admin, absent when blank | API-8, WEB-8 | Admin test; browser test |
| 11.2 Sticky glass header, minimal links, one main button | WEB-8 | Shots while scrolled |
| 11.2 Hero with promise, subheading, two actions and interactive centrepiece | CON-1, WEB-9 | Shots; browser test, switch on and off |
| 11.2 Feature and proof sections with real interactions, no invented proof | WEB-10, TST-6 | Practice trade test; compliance record |
| 11.2 Multi-column footer with closing call, no newsletter | WEB-8 | Shots |
| **11.3** shadcn where it fits | UX-2 | Decision in `design.md` |
| 11.3 Staggered hero reveal, section entrances, hover states, 150 to 400 ms ease-out | UX-1, WEB-12 | Motion list against code; recording |
| 11.3 Reduced motion respected | WEB-11, WEB-12, TST-5 | Browser tests |
| **11.4** Critical check at 1440 x 900 and 390 x 844 | REV-3, REV-4 | Findings and sign-off in `design-review.md` |
| **12.1** First screen opens on a market chart with the banner text | WEB-9 | Shots, switch on |
| 12.1 Visitor chooses the stock | WEB-9, TST-4 | Browser test, both markets |
| 12 Chart neutral, data age stated, TradingView credited | WEB-9, TST-6 | Shots; compliance record |
| 12 Complete first screen without the market chart | WEB-9, TST-4 | Shots and network record, switch off |
| **12.2** TradingView as reference for quality, not copied | REV-3 | Written comparison in the audit |
| **12.3** A UI/UX engineer designs and checks | UX-1 to UX-4, REV-3 | `.claude/agents/ui-ux-engineer.md` exists; signed audit |
| **13** Approved design across the whole site | WEB-8 to WEB-15 | Shots of every page against prototypes |
| 13 Headline "Mumbai by day. New York by night." | CON-1, API-9, WEB-9 | API answer; shots of both sides |
| **13.1** Candle loading animation on the first visit | UX-1, WEB-11 | Recording; browser test |
| 13 Loader limits: once, about 1.2 s, never stuck, no rising market | WEB-11, TST-4, TST-5 | Browser tests; first-visit Lighthouse |
| **13.2** Smooth animation while scrolling | UX-1, WEB-12 | Recording; sign-off |
| 13 Native scrolling, content readable without animation | WEB-12, TST-4 | Code search; scripts-blocked test |
| 13 Market chart switch, off by default, on in development | API-8, TST-4 | API test; new database shows `false`; written development step |
| Lead's work order, not in the brief: stronger "How a course works" | UX-1, WEB-12 | Before and after shots |

# Milestone 1: first version

Built and tested. Evidence is in [docs/review.md](../review.md). Its gates below are closed; milestone 2 has its own.

## First version: order and gates

```
DSN-1 design revision ──> GATE 1 ──> WEB foundation ──> static pages ──> interactions
API-1 to API-7 (running alongside) ────────┘                                  │
                                                                              v
            launch <── GATE 3 <── tester <── GATE 2 <── fixes <──> strategist review
```

| Gate | Passes when | Who decides |
|---|---|---|
| **1. Design ready to build** | DSN-1 is checked: every item in brief 10 has a place in `design.md`, and it agrees with `api.md` | Project manager checks, lead accepts |
| **2. Design sign-off** | All of the list below | Strategist signs, project manager checks the evidence |
| **3. Release** | Tester recommends release, no blocker or major finding is open, every item in brief 9 has evidence | Lead, then the owner |

**Gate 2 is a stop.** Tester's full run does not start until it passes. It is never waived to save time; if something has to give, a feature gets simpler (brief 10.1). It needs:

1. Screenshots of every page at 375, 768 and 1440 px, from a production build with seeded content.
2. Screenshots of the states a page shot misses: both chart examples, each chart note, reduced motion, syllabus open, filter with no result, form errors, form sent, empty credential slots.
3. Each shot judged against brief section 4, including its "do not use" list, and 10.7 ("engineered, not AI-generated or typical").
4. No open blocker or should-fix finding. Polish items may stay open if listed.
5. A written sign-off in `docs/design-review.md` naming the build it covers.

The owner sees the signed-off screenshots and must approve them before launch. Any later change that alters how a page looks goes back to the strategist before Gate 3.

## Phase 1: design revision and API

| ID | Owner | Depends on | Ticket |
|---|---|---|---|
| DSN-1 | strategist | none | Revise `design.md` for brief section 10 |
| DSN-2 | strategist | DSN-1 | Write the four draft legal texts |
| API-1 | backend | none | API scaffold and migrations |
| API-2 | backend | API-1 | Public read endpoints |
| API-3 | backend | API-1 | Enquiry endpoint |
| API-4 | backend | API-1 | Admin: content editing |
| API-5 | backend | API-3, API-4 | Admin: enquiries |
| API-6 | backend | API-4 | Photo and certificate uploads |
| API-7 | backend | API-1 | Seed content |
| OPS-1 | lead | API-1 | Root files: Compose, `.env.example`, `CLAUDE.md` |

**DSN-1 is done when**
- No copy presents small live batches as the main format, including the Home lead, class steps, contact text and course page headings (10.2).
- Recorded, live and recorded-with-live courses each have a specified display, and course length reads as suggested pace (10.2).
- The teacher area is specified with experience, registrations, certificates and track record, for both empty slots and real entries. An empty slot cannot be mistaken for a credential in a cropped screenshot (10.5).
- The trading day shows the weekly timetable from `schedule`, all five `kind` values, and when students can reach Rajesh live (10.4).
- The stand-in photo has a visible "Placeholder photo" caption, and a named source and licence that allow this use (10.6).
- Placeholder timetable hours and years of experience have a decided treatment.
- There are no buy, enrol, log in, play or chat controls (10.3).
- Every field it uses exists in `api.md`; `trading_day` is gone.
- States, 360, 768 and 1440 px behaviour, keyboard use and reduced motion are specified for each new part, and a critique pass is recorded.

**DSN-2 is done when** Disclaimer, Privacy, Terms and Refunds exist as draft copy marked "needs legal review"; Privacy matches what the enquiry form really stores; Refunds does not imply payments are taken on the site.

**API-1 is done when** migrations run up, down and up again on an empty PostgreSQL; the tables match `data-model.md`; `GET /health` returns 200, and 503 with the database stopped; lint and type check pass.

**API-2 is done when** `/profile`, `/courses`, `/courses/{slug}` and `/faqs` return the shapes in `api.md`; filter matching and 422 on bad values are tested; drafts stay hidden, including a draft lesson in a published course; the OpenAPI schema matches the contract.

**API-3 is done when** tests cover a valid enquiry, every field rule, missing consent, an unpublished course, the honeypot (201, nothing stored) and the 11th request in 10 minutes (429 with a readable `Retry-After`); a log search after the tests finds no name, email, phone or message.

**API-4 is done when**
- Every admin route except login refuses a visitor who is not logged in, and login attempts are rate limited.
- Profile, years of experience, timetable, milestones, credentials, site settings, courses, modules, lessons, FAQs and testimonials can be added to or changed without writing JSON or code.
- Unusual fields have help text, and a bad value gives a plain message instead of an error page.
- Saving calls the web app's revalidate address, and a failed call does not block the save.

**API-5 is done when** enquiries list newest first, filter by status, and can be set to `new`, `contacted` or `closed`; the visitor's own words cannot be edited.

**API-6 is done when** a JPEG, PNG, WebP or PDF up to 5 MB uploads and is served from `/media`; a renamed text file and an oversized file are refused; stored names are random; files survive `docker compose down` and `up`.

**API-7 is done when**
- All four courses have the section 6 prices, levels and week counts, with 3 to 6 lessons a week and lesson kinds that suit recorded study.
- Every milestone and credential is a placeholder. There are no testimonials.
- The US course covers remittance, tax and currency risk, with uncertain facts noted on the lesson and in `docs/content-to-verify.md`.
- A second run changes nothing, and an edited row survives it.
- Visible text matches the DSN-1 copy, and a search finds no profit claim, win rate, call or "live trading" promise.

**OPS-1 is done when** `docker compose up` starts the database and API with seeded content; secrets come from the environment and `.env.example` lists every variable; `CLAUDE.md` gives the real commands and conventions. WEB-1 adds the web service.

## Phase 2: web foundation and static pages

| ID | Owner | Depends on | Ticket |
|---|---|---|---|
| WEB-1 | frontend | Gate 1, API-2, API-7, OPS-1 | Foundation: scaffold, tokens, fonts, API types, header, footer |
| WEB-2 | frontend | WEB-1 | Home, with the chart in its finished static state |
| WEB-3 | frontend | WEB-1 | About, with the teacher area and static trading day |
| WEB-4 | frontend | WEB-1 | Courses page |
| WEB-5 | frontend | WEB-1 | Course detail |
| WEB-6 | frontend | WEB-1, API-3 | Enquiry form and Contact page |
| WEB-7 | frontend | WEB-1, DSN-2 | Legal pages, 404 and error page |

**WEB-1 is done when**
- TypeScript is strict, and types are generated from the OpenAPI schema by a documented command.
- Palette values exist only in the token file. Both fonts are self-hosted and ₹ shows in Bricolage.
- The footer shows the risk disclaimer from the API on every page.
- The web service builds and starts in Compose once the API is healthy. Pages are static, revalidate every 60 seconds, and `/api/revalidate` returns 401 for a wrong secret.

**WEB-2 is done when** Home has the hero, who Rajesh is, learning path, how a class works, FAQ and enquiry call to action; all content except the chart examples and interface labels comes from the API; the chart is readable and labelled "Illustrative example, not a recommendation" with JavaScript off.

**WEB-3 is done when** About has story, approach, markets, teacher area, trading day, vision and mission; empty slots match DSN-1; the photo caption follows `photo_is_placeholder`; both timetable and photo change when edited in the admin.

**WEB-4 is done when** every course shows duration, format, prerequisites and price together; it is one list at every width, as designed, and the study weeks follow the weekly hours the visitor picks.

**WEB-5 is done when** each course has every part listed in brief 5.4, the risk disclaimer, the delivery type and the preselected enquiry form; the syllabus is readable with JavaScript off; there are no play controls.

**WEB-6 is done when** a real submission reaches the database; every state in `design.md` works, including rate limited and offline; what the visitor typed survives an error; focus moves to the summary.

**WEB-7 is done when** all four legal pages show the "needs legal review" box and are linked from the footer; an unknown address and a draft course both show the custom 404 with status 404.

## Phase 3: interactions

| ID | Owner | Depends on | Ticket |
|---|---|---|---|
| INT-1 | frontend | WEB-2 | Chart replay |
| INT-2 | frontend | WEB-3 | Trading day |
| INT-3 | frontend | WEB-4, WEB-5, WEB-6 | Filter, syllabus and form motion |

**INT-1 is done when** the chart draws in once; mouse, touch and keyboard all scrub it; page scrolling still works when a finger starts on the chart; notes appear at stop-loss, entry and exit; the toggle switches examples and one is a loss explained by what limited it; a text version exists; the data checks in `design.md` section 6 are unit tests; reduced motion gives a complete chart.

**INT-2 is done when** US hours are calculated from `America/New_York` and tested on dates either side of both clock changes; the caption says regular hours, excluding holidays; blocks that cross midnight and days with no live class show correctly; a text version exists.

**INT-3 is done when** filtering updates the list, count and URL, a shared filter link opens filtered, and the syllabus and form confirmation move as in the motion list, with only transform, opacity or SVG stroke animated.

## Phase 4: review and release

| ID | Owner | Depends on | Ticket |
|---|---|---|---|
| REV-1 | strategist | all WEB and INT | Screenshot review against Gate 2 |
| REV-2 | frontend | REV-1 | Design fixes, then back to REV-1 until Gate 2 passes |
| TST-1 | tester | Gate 2 | Automated tests |
| TST-2 | tester | Gate 2 | Accessibility, layout and performance |
| TST-3 | tester | Gate 2 | Security, privacy, compliance and time zones |
| FIX-1 | frontend, backend | TST-1 to TST-3 | Fix findings; tester repeats the original steps |
| OPS-2 | lead | FIX-1 | README and clean-clone check |

**REV-1 is done when** `docs/design-review.md` lists each finding with page, width, rule broken, exact fix and severity, and records the Gate 2 decision.

**REV-2 is done when** each finding has a new screenshot of the same page and width, and the strategist has closed it.

**TST-1 is done when** pytest passes on real PostgreSQL, and Playwright tests pass for course filtering, enquiry submission, validation errors, honeypot, rate limit and API failure. A course edited directly in the database reaches the page after 60 seconds (the first visit after that may still show the old page; the next must not). An edit in the admin shows on the next load.

**TST-2 is done when** these are measured on a production build and recorded: Lighthouse mobile for every page (performance 90+, accessibility 95+, SEO 95+); no horizontal scroll at 360, 375, 768 and 1440 px; WCAG AA contrast; visible focus; a full keyboard pass; reduced motion; 200% zoom.

**TST-3 is done when** the checks under Security, Compliance and Time zones in `.claude/agents/tester.md` have recorded results, the admin and uploads are included, and no placeholder could pass as a real credential in a screenshot.

**FIX-1 is done when** no blocker or major finding is open in `docs/review.md`, and the strategist has seen any visual change.

**OPS-2 is done when** a fresh clone starts with `docker compose up` after only the steps in the README, showing seeded content; the README covers setup, editing content in the admin and next steps for the CMS.

## Where each requirement is covered

| Brief | Tickets |
|---|---|
| 5.1 Home | WEB-2, INT-1 |
| 5.2 About | WEB-3, INT-2 |
| 5.3 Courses | WEB-4, INT-3 |
| 5.4 Course detail | WEB-5, WEB-6 |
| 5.5 Contact | WEB-6 |
| 5.6 Legal pages | DSN-2, WEB-7 |
| 5.7 404 | WEB-7 |
| 9 Compose from a clean clone | OPS-1, WEB-1, OPS-2 |
| 9 Database edit changes the site | WEB-1, TST-1 |
| 9 Lighthouse | WEB-1, TST-2 |
| 9 360 px, keyboard, focus, contrast | All WEB and INT, TST-2 |
| 9 pytest and Playwright | API-1 to API-7, TST-1 |
| 9 README | OPS-2 |
| 10.1 MVP, design never cut | Gate 2 |
| 10.2 Mostly recorded courses | DSN-1, API-7, WEB-5 |
| 10.3 Enquiry only, no fake controls | DSN-1, API-3, WEB-6, TST-3 |
| 10.4 Teacher details set from the admin | API-4, API-5, WEB-3 |
| 10.5 Teacher area | DSN-1, API-7, WEB-3 |
| 10.6 Stand-in photo | DSN-1, API-6, API-7, WEB-3 |
| 10.7 Engineered look | DSN-1, REV-1, REV-2, Gate 2 |
| 10.8 Project manager | This plan and `status.md` |
| 10 Section 7 rules for the teacher area | DSN-1, API-7, TST-3 |
