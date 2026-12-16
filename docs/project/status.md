# EduFex status

16 December 2026, checked at commit `6636c6b`. Plan: [plan.md](plan.md).

## Now

**The site, API and admin are built and running. Design sign-off (Gate 2) has passed. The tester is at work, and nothing is released.** There is no `docs/review.md` yet, so there are no test results to report.

**Next:** tester's findings, then fixes (FIX-1), then the clean-clone check (OPS-2), then Gate 3.

## Tickets

I checked with read-only requests to the running site and API, by reading code and tests, and by opening 9 of the 107 screenshots. I ran no tests, sent no enquiry and did not log in to the admin, because the tester is using the same system. "Done" means I found evidence for every criterion. "Built" means the work is there and the last column says what is unproven.

| Ticket | State | Evidence, or what is missing |
|---|---|---|
| DSN-1 | Done | `design.md` covers every item in brief 10 and uses the fields in `api.md` |
| DSN-2 | Done | Four drafts in `legal-copy.md`, marked for review, with blanks left visible |
| API-1 | Built | Migration test exists. **No test covers `/health` returning 503** with the database stopped; only the code does |
| API-2 | Built | Live answers match the contract, including filters, 404 and 422. Tests for hidden drafts exist; run awaited |
| API-3 | Built | Tests cover every rule in the ticket; run awaited |
| API-4 | Built | Enquiries page shows the login form to a visitor. Tests exist. **Nobody has recorded trying the edits by hand** |
| API-5 | Built | Tests cover status, fixed visitor text and deletion; run awaited |
| API-6 | Built | Upload tests exist and files sit on a Docker volume. Surviving `down` and `up` is unproven |
| API-7 | Built | Live content has the right courses, prices, weeks and 3 to 6 lessons a week. All records and hours are placeholders. Second-run test awaited |
| OPS-1 | Done | Database, API and web are healthy in Compose. `.env.example` lists every variable. `CLAUDE.md` has the commands |
| WEB-1 | Done | Strict types, one token file, own fonts, 60-second refresh, secret check in the code, disclaimer in the footer |
| WEB-2 | Done | All parts are in the page the server sends, so it does not depend on JavaScript |
| WEB-3 | Built | All parts and placeholder marks are on the page. Changing photo and timetable from the admin is unproven |
| WEB-4 | Done | Duration, format, prerequisites and price show together for all four courses |
| WEB-5 | Done | All parts are on the four pages, with the course preselected and no play controls |
| WEB-6 | Built | Screenshots show errors, offline, rate limited and sent. A real submission reaching the database is unproven |
| WEB-7 | **Built, one problem** | Legal pages and 404 are right. **An unknown or draft course address returns 404 with an empty page until JavaScript runs** (gap 1) |
| INT-1 | Built | Chart data and keyboard tests exist. The strategist dragged the chart at four widths. Page scrolling by touch is unproven |
| INT-2 | Built | Tests cover both clock offsets, midnight and empty days; run awaited |
| INT-3 | Built | Tests cover filter, count and shared links; run awaited |
| REV-1 | Done | Findings and the Gate 2 decision are in `design-review.md` |
| REV-2 | Done | R1 to R10 closed by the strategist with new screenshots. Three later polish fixes need new shots (gap 2) |
| TST-1 to TST-3 | In progress | Only the `e2e` package files exist so far |
| FIX-1 | Waiting | Needs the tester's findings |
| OPS-2 | Part done | README covers setup, editing and CMS steps. Clean-clone start not checked |

Pytest's own saved record shows no failed tests from its last recorded run. That is encouraging, but TST-1 must confirm it.

## Gates

| Gate | State |
|---|---|
| 1. Design ready to build | Passed |
| 2. Design sign-off | Passed for commit `777098c`. Polish items P5 to P7 came after it. The strategist allowed them if done as written, and the code matches |
| 3. Release | Open. Needs the tester's recommendation, no open blocker or major finding, evidence for brief section 9 and the owner's approval |

## Open gaps

All ten earlier gaps are settled in `api.md`, `design.md` and `decisions.md`. One part of gap 8 remains: the owner has not set how long enquiries are kept (question 5). These are new:

| # | Gap | Next action | Who |
|---|---|---|---|
| 1 | `/courses/{unknown}` sends a 404 with no visible text, header or footer until JavaScript runs. `/nope` is fine | Confirm in a browser, then fix | tester, frontend |
| 2 | The saved screenshots are older than P5 to P7. The Courses shots, two course pages and About at 1024 px no longer match the site | Retake them before the owner approves | frontend |
| 3 | No test for `/health` when the database is down | Add it in TST-1 | tester |
| 4 | The admin has not been tried as a non-technical person would use it | Change the photo, timetable and a course by hand, and record the result | tester |

## Risks

| Risk | Effect | Owner | Next action |
|---|---|---|---|
| "12 years" is placeholder text, but it is the largest statement on About and has no placeholder mark | A false claim about a real teacher | owner | Confirm or correct it before launch |
| Test enquiries and edits stay in the database | False content or personal data reaches launch | tester | Remove them and say so in `docs/review.md` |
| A fix after testing changes how a page looks | Breaks the design sign-off | lead | Send it back to the strategist before Gate 3 |
| Enquiries go unread | The site's only goal is lost | owner | Answer question 1 |

## What the owner must decide or supply

**Blocks launch**

1. **Enquiries:** who answers them, and how do they find out one has arrived? The email alert is built and tested, but off. It needs the address to send to and a mail account to send from.
2. **Rajesh's real details:** years of trading, photo, weekly and live hours, contact email and phone. He must also approve the name, story and approach, which are written in his voice.
3. **SEBI, with a lawyer:** is he registered in any role, and does his teaching need it? How old is the market data in his lessons? Reports say it must be at least 30 days old for teaching since 1 July 2026. The site's own charts are synthetic, so this concerns the lessons.
4. **Courses:** are the prices, syllabus, lesson lengths and suggested weeks right? Will he give the promised live sessions (Reading price action in weeks 2, 4 and 6, Risk and position sizing in week 3), send dates by email before a student joins, and supply notes and worksheets?
5. **Legal pages:** who will review them? Supply the legal name and address, a privacy email, how long enquiries are kept, course terms, refund terms and how a parent asks for someone under 18. The lawyer fills in the complaint route, liability and governing law, and checks the risk disclaimer.
6. **Facts in the lessons:** a chartered accountant checks remittance and tax, and Rajesh checks the rest. The list is in [content-to-verify.md](../content-to-verify.md). Also confirm market hours and that the two invented company names are still unused.
7. **Hosting:** provider, country, domain and backups. The provider's own logs must be described on the Privacy page. Without the real web address, shared links show no picture.
8. **Design approval:** look at the signed-off screenshots once they are retaken (gap 2).

**Can wait**

9. **Certificates, registrations and work history,** with documents people can open. Until then the page says "Not published yet", which is safe to launch.

Sources for the price data rule, read as summaries and not as the circular itself: [Kotak Neo](https://www.kotakneo.com/news/market-news/sebi-30-day-lag-market-data-educational-content-2026/), [Taxmann](https://www.taxmann.com/post/blog/sebi-revises-time-lag-norms-for-stock-price-data-sharing/), [NSE notice](https://nsearchives.nseindia.com/content/circulars/COMP74156.pdf).
