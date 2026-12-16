# Design review

> P5, P6 and P7 were done by the lead in web build `inLTVFCZkwXkDxjg8Jqn0`, after the sign-off, and checked at 375, 1024 and 1440.

**Current decision: Gate 2 passes** (round 2, 16 December 2026). Signed for commit `777098c`, web build `Bg1tFvcs2cSbZ3aQq9qvL`. Round 1 is kept below.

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
