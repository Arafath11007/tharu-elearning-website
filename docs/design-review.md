# Design review

**Current decision for the redesign: the v2 gate passes (18 December 2026).** V1 to V13 are closed on the running site. The market chart stays off in production until M2 in `docs/redesign/message-review.md` is settled. What voids this: any later change to how a page looks. The sign-off of 16 December, further down, is for the earlier design.

## Market chart, own mode (commit ad493bb, 18 December 2026)

**Verdict: pass for client presentations with sample data once V14 is fixed; V15 to V19 can follow.** Production stays `off` (brief 14). Checked on the running site, Chromium, India and US, at 320, 390, 768, 1440 and 1920, with reduced motion, keyboard focus, Move/Done, bars request blocked, and JavaScript off. No sideways scroll at any width. axe on Home at 390 and 1440: no violations. Specification is in `design.md`, "Our own chart".

| ID | Page | Width | Problem | Why it matters | Exact fix | Severity |
|---|---|---|---|---|---|---|
| V14 | Home, own | 390, 320 | Caption runs 5 lines at 390 and 7 at 320. Chart starts at 574 (390) and 680 (320, leaving about 20 px of chart in a 700 px window) | The chart is the focal point of the first screen; at 320 it falls off it | Below 48rem render the phone caption in `design.md` ("Daily prices to 24 Apr 2026, at least 31 days old. Not a recommendation. Source: {source}. Chart: TradingView.", "TradingView" linked). Three lines at 390, four at 320. Strategist to confirm | Should fix |
| V15 | Home, own | All | Vertical grid lines and two-decimal axis labels ("120.00") make it look like a terminal; the practice chart beside it has horizontal lines only and whole numbers | One family of drawings across the site | `own-chart.tsx`: `grid.vertLines.visible: false`; `localization.priceFormatter` with `maximumFractionDigits: 0` on the axis when the visible range is over 20, two decimals in the crosshair | Should fix |
| V16 | Home, own | All | No volume bars, while the practice chart has them | Volume is part of reading price action, which is what the courses teach; the two charts should match | Add a `HistogramSeries` in `--gr-2` at 35% opacity, own price scale, `scaleMargins: { top: 0.82, bottom: 0 }`; candles get `bottom: 0.22`. One colour, never by up or down. **Decision: add it** | Should fix |
| V17 | Home, own, empty | 390, 1440 | Move shows disabled although nothing can move | A control that cannot work reads as broken, and costs a row on phones | Hide Move in the empty state; the note takes its place | Polish |
| V18 | Home, own | 1440, 1920 | Plot begins at the window edge (about 54 px) while the practice chart and the controls begin at the 64 px margin | Optical alignment with the controls above | Check the `.plot > .own-chart` offset from 48rem matches the practice chart; left grid border off (`leftPriceScale.visible: false`, no left border) | Polish |
| V19 | Home, own | All | Chart name for screen readers has no currency | The axis has no sign, so the name must say it | `aria-label`: "{company}, daily prices in rupees/dollars to {date}" | Polish |

**What works, keep it:** hollow/filled candles in ground and ink read clearly by day and by night; the turmeric Moving line and "Done" are unmistakable; focus ring on Move is clear at 390; the bars-blocked state falls back to the practice chart with a plain reason and a retry; no JavaScript gives the practice chart and its own note; Lightweight Charts loads only in `own`; the date of the last price is in the caption, so data age is exact.

**Not checked:** the waiting state on a throttled line (seen only in code: "Loading the {company} chart"), 200% text zoom, touch drag on a real phone, frame timing.

## v2 gate, recheck

Checked on the running site in Chromium at 1440 x 900, 1280 x 800 and 390 x 844, with other widths where a finding named them.

### Must fix before release

| ID | Page | Width | Problem | Exact fix | Severity |
|---|---|---|---|---|---|
| V13 | Home, practice trade | 1024 to about 1370 | In the opening state "200 shares, ₹2,000 at risk" runs under the yellow 402 price tag, so "risk" is cut. Also at many other stop-losses and for the US. It was there before these fixes; the first round did not test 1280 | `home.css`, `.trade-risk-label`: add `@media (64rem <= width < 90rem) { width: 6.5rem; white-space: normal; }`, after `white-space: nowrap`. The label becomes two lines. Tested at 1024, 1100, 1280 and 1399 with every stop-loss in both markets: no price tag or axis number is touched | Should fix |

**V13 closed on 18 December**, built as written. I rechecked it at 1024, 1280, 1366 and 1440 with every stop-loss in both markets. The label is two lines up to 1439 and one line at 1440, and it never runs under a price tag. At 1024 the US "$50" ends right against the edge of the 163 tag but is still easy to read.

### Results

| ID | Result | What I saw |
|---|---|---|
| V1 | Closed | No wick is visible from 615 ms on, at 390 and 1440, on Home and the US course |
| V2 | Closed | The label sits under its line and touches no axis number from 320 to 1920 |
| V3 | Closed | Two lines at all nine widths from 320 to 1920. The chart starts at 482 at 1920 x 1080 |
| V4 | Closed | Three lines. The chart starts at 536 in both markets at 390, and at 622 at 320 |
| V5 | Closed | At 1920 "6 am" is at 12 and Mumbai at 260 |
| V6 | Closed | The note has its own row at 768: one line for India, two for the US |
| V7 | Closed | Clear of the axis at 390, 360 and 320 |
| V8 | Closed | The chart waits for the loader. Worst loading frame 100 ms, from 167, and none late during the settle |
| V9 | Closed, built differently | The 40 px gap is the same with and without a filter. With one colour it reads as a heading and its text; with two it still separates them. The controls stay at the same height when a market is chosen. Better than my fix |
| V10 | Closed | "Courses" is underlined on course pages |
| V11 | Closed | "Open a week below to read its lessons." is true at every width |
| V12 | Closed | The slider has room under its label |

**Also judged**

- **Practice chart after a blocked TradingView:** clear at all three sizes, and "Try the market chart again" brings the chart back. A frame that answers but gets no prices now gives way to the practice chart after about 10 s.
- **Failed message:** the box is in view with focus on it, the answers are kept, and the words do not claim more than we know.
- **Longer course summaries:** three to five lines on Home and Courses. Nothing is cut, and price and button stay together. They explain the course names better than before.
- **Sideways scroll and axe:** 15 pages, no finding.

**Polish, can follow:** at 320 "Try the market chart again" breaks into two centred lines. Add `text-align: left` to the button in `.chart-note` below 64rem.

**Still open, not a layout matter:** the age of the "Pre" price on the US chart (M2 in `docs/redesign/message-review.md`). Keep the market chart off in production until it is settled. Not checked: Safari, Firefox, real phones, a screen reader.

## v2 gate, first round

Checked at http://localhost:3000, commit `ac3f7ee`, in Chromium. Fixes marked "tested" were tried as injected CSS on the running site. Nothing in `apps/` was changed.

### Must fix before release

| ID | Page | Width | Problem | Exact fix | Severity |
|---|---|---|---|---|---|
| V1 | Every page with the loader | All, worst at 390 | From about 700 to 1000 ms, thin wicks hang below the settling blocks and cross the company name, the note and the links. They look like a drawing fault. **Decision: hide them** | `motion.css`, `.loader b`: `animation: loader-wick 240ms calc(var(--i) * 14ms) var(--ease-soft) both, loader-end 1ms 610ms both;`. At 610 ms the bodies fill the screen, so nothing is seen to vanish. Tested | Should fix |
| V2 | Home, US practice chart | 1024 to 1440, also phones | "Buying price $168" runs 35 px past the plot at 1440 and into the 165 and 170 axis numbers. Below 1024 the label covers candles | `home.css`: replace the `.for-us .mark-entry span` rule, and put it **after** `.mark-entry span`: `.for-us .mark-entry span { left: auto; right: 0; top: 0.375rem; padding: 0; @media (width < 48rem) { right: -2.25rem; } }`. The label then sits under its own line, inside the plot. Tested at 320 to 1920: no axis number is touched. At 1024, 1200 and on phones it trims the foot of one or two candles, which is acceptable | Should fix |
| V3 | Home, first screen | About 1510 and up, and 1024 to about 1330 | The headline breaks into three lines and leaves "night." alone. At 1920 x 1080 the chart starts at 637 instead of 482 | `home.css`, `.sky h1` from 64rem: `font-size: min(8.9vw, 17svh, 8.25rem, (100vw - 32.5rem) / 6.95);`. Two lines at 1024, 1200, 1279, 1440 and 1920. Tested | Should fix |
| V4 | Home, first screen, chart on | 320 and 390 | The note takes four or five lines. The chart starts at 555 (India) and 575 (US) at 390 | Keep the row: Move on the left, note on the right. Below 48rem hide the "What TradingView receives" link in the note, because the company list has the same link: `.chart-note > a[href^="/privacy"] { @media (width < 48rem) { display: none; } }`. Shorten the note to "End-of-day prices. An example, not a recommendation. Chart by TradingView." and, for the US, "Delayed about 15 minutes. An example, not a recommendation. Chart by TradingView." Result: three lines, and the chart starts at **536** in both markets at 390 (622 at 320, from 642 and 661). Data age, "not a recommendation" and credit all stay. Tested. `strategist` to confirm the wording | Should fix |
| V5 | Contact, hours strip | About 1800 and up | "6 am" follows the page margin but the bars follow the window. At 1920 the Mumbai bar starts at 260 and "6 am" at 304, so Mumbai seems to open before 6 am | `pages.css`, `.day-band`: change `span { left: var(--side)` to `span { left: 0.75rem`. "6 pm" already works this way, and so does the hours section on Home. Not tested | Should fix |

### Can follow release

| ID | Page | Width | Problem | Exact fix | Severity |
|---|---|---|---|---|---|
| V6 | Home, chart on | 768 | The note is squeezed into a narrow column of five lines beside the controls | `.chart-note { @media (48rem <= width < 64rem) { flex-basis: 100%; } }`. It costs 17 px for India at 1023 and saves 22 px for the US at 768. Tested | Polish |
| V7 | Home, India practice chart | 320 to 390 | The end of "Buying price ₹412" touches the 420 axis number | `.mark-entry span` below 64rem: `left: calc(100% - 2rem)`. Clear at 390 and 360. At 320 it still touches, so hide that one number there. Tested | Polish |
| V8 | Home, loader | 390 and 1440, 4x slower CPU | Frames are late while the page starts: eight or more, the worst 167 ms, some during the settle. The prototype had two or three | Start the TradingView script only after the loader ends (1100 ms, or at once when there is no loader), then measure again. The long tasks at 300 to 740 ms are mostly React starting, so this may help only in part | Polish |
| V9 | Courses, India or US chosen | Below 1024 | Both head panels have the same colour, so their two paddings make a gap of about 80 px between heading and text | When a market is chosen, set the second panel's `padding-top` to 0 below 64rem | Polish |
| V10 | Course pages | All | "Courses" has no underline, as it has in the prototype. `design.md` asks for it only on the current page, so this is not a fault | Optional: in `site-nav.tsx` give `/courses` `aria-current="true"` when the path starts with `/courses/`, and style it the same | Polish |
| V11 | Reading price action | 390 | "Choose a week to read its lessons" stands above plain numbers, because the links hide when a week is narrower than 44 px. The list below works | Say "Open a week below to read its lessons." in every case | Polish |
| V12 | Home, practice trade | 390 | The focus ring on the stop-loss slider touches the "Your stop-loss" label | Add 0.5rem above the slider | Polish |

**Open, not a layout matter:** TradingView's US chart shows a "Pre" or "Overnight" price beside delayed prices, and its age is not proven. See M2 in `docs/redesign/message-review.md`. The market chart stays off in production until that is settled.

### Motion on the inner pages: pass

At 4x slower CPU, 1440 and 390: scroll frames 17 ms at the 95th percentile and none late, except one 50 ms frame on About at 1440. Layout shift 0 (404 page 0.004). Largest paint 124 to 280 ms, on this computer. While an inner page loads, the worst frame is 100 to 150 ms.

Home with TradingView: 17 ms at 390. At 1440 it is 33 ms, with two or three frames of 50 to 67 ms. Acceptable.

### Passed

- **Layout:** 15 pages at 320, 390, 768, 1024, 1440 and 1920. No sideways scroll, no page error. The pages match the prototypes, apart from the findings above.
- **Accessibility:** axe finds nothing on the 15 pages at 390 and 1440. Focus is visible on every stop in five pages. All links and buttons on four pages change on hover, except the logo and the current page.
- **Market chart:** ready in 1.8 to 2.4 s, one frame only. With TradingView blocked, the practice chart and its message appear, and "Try the market chart again" loads the chart and moves focus to the company button.
- **Company list, practice trade, filters:** keyboard, focus return, no-match text, sums and web address are correct.
- **Form:** errors, sent, too many, server error and offline, at 1440 and 390. Requests were stopped in the browser, so no enquiry was stored.
- **Reduced motion:** no loader and no running animation on five pages. **No JavaScript:** practice chart, courses and text are there, and the form says what it needs.

### Not checked

Safari, Firefox, real phones and a screen reader. The site setting that turns the market chart off was not switched; the blocked chart and the page without JavaScript were used instead.

### Recheck

V1 at 390, frames at 700 to 1000 ms. V2 at 390, 1024 and 1440. V3 at 1024, 1440 and 1920. V4 at 390, both markets. V5 at 1440 and 1920. Update `design.md` and `v2-motion.md` with the accepted values.

---

# Earlier design: gate 2

> P5, P6 and P7 were done by the lead in web build `inLTVFCZkwXkDxjg8Jqn0`, after the sign-off, and checked at 375, 1024 and 1440.

**Decision for the earlier design: Gate 2 passes** (round 2, 16 December 2026). Signed for commit `777098c`, web build `Bg1tFvcs2cSbZ3aQq9qvL`. Round 1 is kept below.

## Round 2

### Sign-off

All ten should-fix findings from round 1 are closed and no new blocker or should-fix finding is open. Three polish items are listed below.

- **Build:** the source inside the running container is identical to commit `777098c` (compared by checksum). `BUILD.txt` names the earlier commit plus uncommitted changes, which became `777098c`.
- **Live check:** Home, About, Courses, all four course pages and Contact, viewport by viewport at 375, 768, 1024 and 1440. I dragged the chart, chose Sunday, set one hour a week and opened a week from the course page at each width. Ten pages were measured at 360, 1024, 1343 and 1344: none scrolls sideways.
- **Screenshots:** 107 in `docs/review/screens/`. I opened the fixtures for one certificate, a credential without a file and mixed entries, the sent form, the Courses evidence shot and the link preview. Fixture shots come from a second build of the same source with test data, which is the only way to show those states.
- **Not repeated:** I did not repeat the 429 and offline form errors, or the next-live-time fixture. They passed in round 1 and were not part of these fixes.
- **What voids this:** any later change to how a page looks, except P5 to P7 done exactly as written.

### Round 1 findings

| ID | Result | What I saw |
|---|---|---|
| R1 | Closed | The sentence leads, the markets explain it, and one dashed box holds everything missing. With a real certificate the line and proof box appear above it; without a file the page offers "Ask Rajesh for a copy" |
| R2 | Closed | Photo and four facts fill the section at 1440 and 1024, and stack cleanly on phones |
| R3 | Closed | The question, the large control and the week count now read as the page's idea. At one hour a week the longest course fits at every width |
| R4 | Closed | The outline joins the chart, pressing a week opens it and moves focus, and the outcomes read as statements |
| R5 | Closed | Tops are 40, 75, 60 and 40. The shapes of the four courses now differ clearly |
| R6 | Closed | Once on Courses (footer), twice on a course page (price panel and footer), no longer on one screen together |
| R7 | Closed | The line is on the first screen at 375, 768, 1024 and 1440, and it is the slider's description. Dragging changes the day at all four widths |
| R8 | Closed | The day's list is for screen readers only |
| R9 | Closed | Sunday at 375 and 768 is two sentences; the drawing stays from 1024 |
| R10 | Closed | 1200 × 630, 46 KB. Headline, risk band and name are clear, with no photo and no result |
| P1, P4 | Closed | Bars use the row at 768. After sending, steps 2 and 3 remain |
| P2, P3 | Closed | The hours no longer disagree, and the caution line is accurate. See P5 for a repeat this left |

**Departure accepted:** Courses keeps the 768 layout up to 1343. My columns were wrong below that: the cells ran into the price. `design.md` is corrected, along with the old slider text in section 6.

### The lead's two points

- **"Not published yet" on a phone: it looks right.** One column, six lines of 41 px, inside one box about 390 px high. It was about 1,500 px of separate slots. Every line still says "to be added", so a crop of any one is safe.
- **Repeated study lines:** drop a different one on each page, see P5.

### Fresh look

- **Home** passes. Opening on a losing trade that you can drag is specific to how he teaches, and Rajesh now gets a proper introduction.
- **About** passes. It introduces a person with a method instead of listing what is missing. It will get better with each document, without a redesign.
- **Courses** passes. The answer changes in large type next to the question.
- **Course pages** pass. Each has its own chart, and the price, the risk text and the button stay in view on a desktop.
- **Contact** is plain where it should be. The legal pages and the 404 were not part of these fixes; I judged their look in round 1 and only measured width this time.

The site looks designed for this teacher and not filled into a template. What holds it back now is content only the owner has: his own photo, real hours and papers.

### Open polish

None of these blocks the gate.

| ID | Page, width | Fix | Owner |
|---|---|---|---|
| P5 | Reading price action and US stocks, "How you study" | **Reading price action:** delete "Study at the suggested pace or your own." The first line carries "on historical charts", so it stays. **US stocks:** delete "Recorded lessons, studied in your own time." The lead line above already says "Recorded lessons with checklists and worksheets". Apply to the running database too, since the seed never overwrites a row | backend-developer |
| P6 | About, 1024 | In the "Not published yet" box most labels break before "be added" in three narrow columns. Use two columns from 768 to 1343, three from 1344 | frontend-developer |
| P7 | Courses, all | "4 courses" stands alone between the filters and the question. Put it, with "Clear filters", 16 px under the Level filter, in the same column. Remove its own row | frontend-developer |

### Before launch

- Set `SITE_URL` to the real address. The link preview now points to `http://localhost:3000`, so a shared link would show no picture.
- The owner confirms "12 years", the largest statement on About.
- The owner sees and approves the signed screenshots, as `docs/project/plan.md` requires.

---

## Round 1 (REV-1)

**Gate 2 did not pass in round 1.** There is no blocker, and ten should-fix findings are open. Seven of them change how a page works; those are first.

- **Build reviewed:** commit `febf43f`, web build `Tt04t_dw0ARV337_0HJEw`, started 16 December 2026 at 15:23 IST.
- **How:** Home, About, Courses, two course pages and Contact on the live site, viewport by viewport at 375, 768 and 1440. Then chart scrubbing by keyboard and by pressing the plot, example toggle, weekday, weekly hours, filters, opening a week, and form errors, at 375 and 1440. No enquiry was sent. The other states and pages come from `docs/review/screens/`; not every one of the 82 files was opened.
- **Evidence problem:** most of those screenshots were taken between 15:04 and 15:21, before this build started. They matched what I saw live, but Gate 2 needs shots of the build it signs. Retake the full set after the fixes.

Exact layouts are now in `docs/design.md`, sections 4 and 5. I built the new About record, Courses rows and outcomes as a rough page with the real fonts and checked them at 1440 and 360: they fit, with no sideways scroll.

### The lead's five points

1. **About undersells Rajesh: agreed, and the fault is in my design.** See R1. One part I changed rather than followed: the years are stated in the first person, "I have traded Indian and US stocks for 12 years." That is confident and still shows whose statement it is.
2. **"Who is teaching" is half empty: agreed.** See R2.
3. **Courses is tidy, not memorable: agreed.** See R3.
4. **Course pages are one list after another: agreed.** See R4 and R5.
5. **Risk text twice in one screen: agreed.** See R6. On Courses the first one goes completely, because the brief asks for it on course pages and in the footer only.

### Should fix

Owner is frontend-developer unless stated.

| ID | Page, width | What is wrong | Rule | Fix |
|---|---|---|---|---|
| **R1** | About, all | "Check the teacher first", "Nothing here can be checked yet", six separate empty slots (about 1,500 px at 375), "He says he has traded for 12 years", "No document is published for this." The section meant to introduce him casts doubt on him | Brief 1 and 10.5 | h2 "I have traded Indian and US stocks for {years_trading} years." in `display` 88/84 (72/68 at 768, 46/44 on phones), max 1036 wide. The two markets move up under it and lose their own h2. Then groups, only those with a real entry. Then **one** 1.5 px dashed box, "Not published yet", with "Rajesh's history and papers will go here. Nothing in this box is a qualification." and one line per placeholder kind, such as "Certificate to be added": three columns at 1440, two at 768, one at 375. Small text below: "Trading results are not shown. Past results say little about what you would make or lose." Remove the count line, "Rajesh's own statement" and the dashed leader. A real credential without a file gets the link "Ask Rajesh for a copy". See "The record" in section 5 |
| **R2** | Home, 1440 and 768 | Beside the photo there are three lines and two links, then empty space. Nothing says what he teaches | Brief 1, job 1 | Photo 408 × 510 in cols 1-4, text in cols 6-12. Add a ruled `<dl>`, label 144 wide, values 22/28 `heading` (20/26 on phones, under the label), 12 padding: Experience "12 years of trading", Markets "Indian stocks, US stocks", First rule `approach[0].title`, Teaches the four course titles as links in 17/28 |
| **R3** | Courses, all | The hours control looks like a third filter. "Before you start" runs to 9 lines in 152 px beside empty space. Week cells are small | Brief 10.7; compare courses (5.3) | "How many hours a week do you have?" becomes an h2 at 48/48 directly above the list, with a 56 px high control: Suggested, 1, 2, 3, 5. Filters move to the header. One list at every width replaces the table and the phone list. Weeks are 40 px high cells, pitch 40 for the current courses, with "5 weeks" in `display` 48/48 after them. Facts go under the weeks in columns of 168, 144 and the rest. On phones cells are 28 high across the full width, and the answer is 34/36 below them. Rows are separated by 1.5 px `ink` lines |
| **R4** | Course, all | Chart, three lists, then the syllabus far below it. Pressing a week jumps down about two desktop screens. Every section has the same 48 px heading and dash list | Brief 4, "vary layout by content" | Put the syllabus directly under the lesson chart, no heading between them, all weeks closed at first. Then outcomes without dashes: `heading` 22/28 in two columns, 1 px rule above each, 16 above and 24 below (one column, 20/26, on phones). Then Who it is for and not for. Then "How you study" (cols 1-5) beside "Before you start" (cols 6-9). Then questions |
| **R5** | Course, all | The 30-minute axis leaves the top third of the chart empty for Market foundations and US stocks | "Lengths are real", section 1 of the design | Steps of 10 minutes up to a longest lesson of 40, 15 up to 75, otherwise 30. Top is the longest lesson rounded up to a step. Expected tops: 40, 75, 60, 40 |
| **R6** | Courses and course, all | The same 38 words appear twice within one screen | Brief 7 asks for course pages and the footer | Course page: show `short_disclaimer` once in the price panel, under the facts, small, `ink-muted`, 1 px rule above. From 1024 it stays beside the price and button; below that it follows the facts. Remove it after the form. Courses: remove it, keep the note about weeks |
| **R7** | Home, all | The replay is the site's signature, but on load nothing on the first screen says the chart moves. The slider is below it, with a 14 px grey hint | Brief 4, signature element | Add "Drag across the chart to replay it, day by day" (phones: "Drag across the chart to replay it") in ink, weight 600, in the chart header under "Illustrative example, not a recommendation". Remove "Drag to replay the chart" below the slider and point `aria-describedby` to the new line |
| **R8** | About, all | The day's blocks are written twice: in the drawing and again in "Wednesday in order". On a phone that adds about 450 px and seven more "Example:" labels | Section 7; brief 10.7 | Keep the ordered list for screen readers only. Keep "Read the whole week as text" visible |
| **R9** | About, 375 and 768, Sunday | More than a full phone screen of empty lanes to say that nothing happens | "No line is there for decoration" | When markets are closed and there are no blocks, show only "Indian and US markets are closed on Sunday" and "No hours listed for Sunday". Keep the drawing from 1024 |
| **R10** | All pages, shared links | No link preview image. In India most links will be opened from WhatsApp, so this is often the first thing seen | Brief 1, job 1 | One static 1200 × 630 PNG, described under "Link preview" in section 4. No photo, no result |

### Polish

| ID | Page, width | What is wrong | Fix | Owner |
|---|---|---|---|---|
| P1 | Home, 768 | Study-time bars stop at about 72 px in a 720 px row, so the right half is empty | Bars up to 300 long, text starts at 332 | frontend-developer |
| P2 | Course seed text | US course says "About an hour a week" beside the calculated "about 1 h 15 min a week". Market foundations has the same | Remove the hours from `format_details`: "Study at the suggested pace or your own." Keep "No live sessions." as its own line. Same for the two other courses, but keep "Weeks with a live session take longer." | backend-developer |
| P3 | US course seed text | "Cautions on every lesson about rules that change" reads as if every lesson has one | "A caution on each lesson that covers rules that change." | backend-developer |
| P4 | Contact and course, after sending | The steps still begin "You send this form" | After a successful send, hide step 1 and keep steps 2 and 3 with their numbers | frontend-developer |

### Departures from the design

| Departure | Decision |
|---|---|
| Narrower time-to-finish cells | **Accepted as built,** now replaced by R3. My widths did not leave room for the answer |
| Plain week numbers for the 6-week course at 375 | **Accept.** Buttons would be under 44 wide, and after R4 the weeks sit directly below |
| Item-size headings for "How he trades", Vision and Mission | **Accept.** The 48 px statements should lead |
| "Lessons" fact left out | **Accept.** The chart's heading says it |
| Clock times without ":00" | **Accept.** Easier to read |
| Hidden "Show hours for" legend | **Accept.** "Rajesh's week" and the date already say it on screen |
| CSS instead of Motion for the form | **Accept.** Same effect, less code |
| 4 px checkbox corners | **Accept.** 8 px on a 24 px box looks like a radio button |
| No social sharing image | **Reject.** See R10 |

### What works, keep it

- The losing trade as the opening, with the risk band, leader line and notes. Scrubbing by keyboard and by pressing the plot both work, and the US example is as restrained as it should be.
- The condensed headlines. They give every page the same voice without decoration.
- The learning path. Course width and weekly bars explain the order at a glance.
- The photo's single tone, with the caption inside it.
- "How he trades", and the next live time with its highlighter in the fixture.
- Form errors: clear, calm, focus goes to the summary, nothing is lost. The 404 page.
- Nothing from brief 4's "do not use" list was found. No sideways scroll at 360 on the five pages measured: Home, About, Courses, Reading price action and Contact.

### To pass Gate 2

1. Close R1 to R10. P1 to P4 may stay open if listed.
2. Retake every screenshot from the final build, at 375, 768 and 1440, plus the states in the plan. Add: About with no real entries, with one real certificate, and with a credential that has no file (fixtures); Courses at 1 hour; Sunday at 375; the link preview.
3. Send it back for round 2.

**For the owner before launch:** the years of experience are now the largest statement on About. "12" comes from the brief's placeholder content, so he must confirm it.
