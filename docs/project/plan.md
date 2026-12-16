# EduFex delivery plan

Turns `docs/brief.md` into work someone can check. Section 10 of the brief wins. Progress is in [status.md](status.md).

A ticket is done when the project manager has checked its evidence, not when its owner reports it. Fixes found in review go back to the ticket's owner and are tracked in the review file, not as new tickets here.

## Order and gates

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
