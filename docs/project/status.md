# EduFex status

16 December 2026. Plan: [plan.md](plan.md).

## Now

**Phase 1 has started. No ticket has been checked yet.** `apps/api` has just appeared and `design.md` is still the version from before the scope change.

| Work | Owner | State |
|---|---|---|
| Phase 0 plan | lead | Approved by the owner, with the changes in brief section 10 |
| DSN-1 design revision | strategist | In progress |
| API-1 to API-7 | backend-developer | In progress |
| OPS-1 root files | lead | Not started, owner to be confirmed (gap 7) |
| Web, interactions, review, tests | | Waiting, in plan order |

**Next:** settle gaps 1 to 4 while the design and API are still open, then check DSN-1 at Gate 1.

## Gaps and contradictions in the documents

Settle 1 to 4 before Gate 1, because they change the design or the API. The "proposed" answers are suggestions for the named person, not decisions.

| # | Gap | Proposed | Who |
|---|---|---|---|
| 1 | **Invented timetable hours look real.** Milestones, credentials and the photo have `is_placeholder`; `schedule` does not. Visitors would see made-up times when Rajesh is "available live". | Add `is_placeholder` to schedule blocks and mark them on the page | lead (contract), strategist |
| 2 | **"12 years" looks real too.** Brief section 6 calls it placeholder, but `years_trading` has no marker, and the story text repeats it, so changing the number in the admin leaves the story wrong. | Keep the number out of the story. Treat the real figure as a launch blocker | lead, strategist, backend |
| 3 | **Photo: two different placeholders.** `design.md` specifies a drawn box; brief 10.6 allows a stand-in photo. Nobody is assigned to find one or record its licence. | Strategist picks it, backend seeds it, the drawn box stays for when there is no photo | lead |
| 4 | **Photo address inside Docker.** `photo_url` is absolute, but the web server and the browser reach the API at different addresses, and no setting for the public one is named. Images may work in one and fail in the other. | Name the setting in `api.md`; test the photo in Compose | lead, backend, frontend |
| 5 | **`design.md` is behind the new scope.** It still has live classes as the main format, "batch dates", `profile.trading_day` for a single day, and no teacher area, `delivery` or live availability. | Covered by DSN-1 | strategist |
| 6 | **Slider label mismatch.** The visible label is "Drag to replay the chart day by day" but the spoken name is "Day in the example". Voice control users say what they see, so this risks failing WCAG 2.5.3. | Use the visible label as the name | strategist |
| 7 | **Files with no owner:** `docker-compose.yml`, `.env.example`, `CLAUDE.md`, README and the legal text. | Lead owns the root files, strategist the legal text, as in the plan | lead |
| 8 | **No way to delete enquiries.** The data model mentions later deletion, but there is no retention period and the admin cannot delete. The privacy page cannot promise what the site cannot do. | Owner sets a period; add a delete action to the admin | owner, lead |
| 9 | **Rate limit behind a proxy.** It counts by IP address, but nothing says how the real address is found. Behind a host's proxy all visitors could share one limit of 10. | Trust forwarded addresses only from a configured proxy; check on the chosen host | backend |
| 10 | **`decisions.md` is out of date.** It says immediate refresh can come later with a CMS; `api.md` already has the admin do it. | Correct the entry | lead |

## Risks

| Risk | Effect | Owner | Next action |
|---|---|---|---|
| The result looks typical or AI-generated | Fails the owner's top priority | strategist | Enforce Gates 1 and 2. Show the owner the screenshots |
| API and design are changing at once | Seed text and fields no longer match the design | lead | Pass DSN-1 copy and any contract change to backend before API-7 is checked |
| Placeholders are taken for real facts | Misleads visitors, breaks section 7 | strategist | Settle gaps 1 and 2; TST-3 checks the screenshots |
| The admin is too hard for a non-technical person | Owner depends on a developer for each edit (10.4) | backend | Check timetable, course and photo edits by hand in API-4 and API-6 |
| Enquiries go unread | The site's only conversion is lost | owner | Answer question 1 |

## Launch blockers

None of these stop the build.

| # | Blocker | Who |
|---|---|---|
| L1 | **Nobody is told when an enquiry arrives.** Rajesh would have to keep checking the admin, while the site tells visitors he will reply. | owner |
| L2 | **Real teacher details:** hours, photo, contact details, years of experience, credentials and story. Empty credential slots may stay if clearly marked; invented hours and years may not. | owner |
| L3 | **SEBI registration status** is unknown. Whether Rajesh is registered, and what he must show or may not say, needs a lawyer. | owner |
| L4 | **Legal review** of Disclaimer, Privacy, Terms and Refunds, and of the risk disclaimer. | owner |
| L5 | **SEBI's 30-day price data rule,** in force since 1 July 2026. Details below. | owner |
| L6 | **Facts marked for checking:** remittance, tax and currency content, exchange hours, and the invented company names in the chart. | owner, strategist |
| L7 | **Course details are placeholders:** prices, syllabus and which courses are recorded or live. | owner |
| L8 | **Hosting, domain, backups and HTTPS** are not chosen. The brief only covers running it with Docker Compose. | owner |

**L5 in short.** Reports of SEBI's circular of 8 May 2026 say that price data used for teaching must be at least 30 days old. They also say educators may not name a security, using its last 30 days, in a way that suggests where its price is going. The site itself is safe because its charts are synthetic. The exposure is in the recorded lessons and any live session, including lessons recorded under earlier rules. I have read summaries, not the circular, so a lawyer should confirm how it applies to Rajesh. Sources: [Kotak Neo](https://www.kotakneo.com/news/market-news/sebi-30-day-lag-market-data-educational-content-2026/), [Taxmann](https://www.taxmann.com/post/blog/sebi-revises-time-lag-norms-for-stock-price-data-sharing/), [NSE notice](https://nsearchives.nseindia.com/content/circulars/COMP74156.pdf).

## Questions for the owner

1. How should Rajesh hear about a new enquiry: email, WhatsApp, or by checking the admin daily? An alert is not in the approved scope and would be a new ticket.
2. Is Rajesh registered with SEBI in any role? If so, which one and what is the number?
3. What are his real weekly hours, years of trading, contact email and phone, and can you send a photo?
4. Which certificates or records can he show, with documents people can check?
5. Which courses are recorded, live, or both? Are the prices right?
6. Do his lessons, recorded or live, use real market prices? How old are those prices when the lesson is recorded or taught?
7. Who will do the legal review?
8. How long should enquiries be kept before they are deleted?
9. Where will the site be hosted, and on what domain?
