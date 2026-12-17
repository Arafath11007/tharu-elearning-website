# EduFex status

17 December 2026, last commit `4c59dc5` on branch `redesign`. Plan: [plan.md](plan.md).

## Now

**The first version is built and tested. The redesign is approved for Home, and work on it started today. No redesign ticket is done yet, and nothing is released.**

**Next:** the lead adds the new headline to `api.md` (CON-1), because the API and Home both need it. Then Gate A, once the motion, design file, prototypes and copy are checked.

## Redesign tickets

"Started" is what the lead told me, unless the last column says I saw it.

| Ticket | State | What I found |
|---|---|---|
| API-8 switch, announcement | In progress, mostly there | Uncommitted. I read the code: field, admin switch, warning, migration file, contract and tests exist, and the default is off. I did not run the tests. How to turn it on is in the README |
| UX-1 to UX-4 | Started | No new files yet |
| COPY-1 | Started | `copy-v2.md` does not exist yet |
| WEB-8 to WEB-10 | Started | No page or style changes yet |
| CON-1, OPS-3 | **Not assigned** | See gaps 1 and 3 |
| API-9, COPY-2 | **Not assigned** | See gaps 1, 2 and 4 |
| Everything else | Waiting | Order is in the plan |

## First version

The tester found it ready for the owner to review and closed all ten original findings. T11 to T14 were fixed afterwards. T11 has a passing browser test and T13 an API test, according to [review.md](../review.md). I read that record and did not repeat the tests. A full browser run after those fixes is not recorded, so TST-4 must include one.

## Open gaps

| # | Gap | Next action | Who |
|---|---|---|---|
| 1 | The new headline has no field. The API has one `headline`, which the approved design uses for the practice trade | CON-1, then API-9 | lead, backend |
| 2 | New copy will not reach a database that already has content, because the seed never overwrites rows | API-9 | backend |
| 3 | `CLAUDE.md`, two agent files, `design.md` and `decisions.md` still give rules from older designs | OPS-3, UX-2 | lead, UI/UX |
| 4 | The privacy draft does not mention TradingView | COPY-2 | strategist |
| 5 | Prototypes for inner pages started before their copy was ready | Put the final copy in before Gate A | UI/UX |
| 6 | Root `package.json`, its lock file and `.mcp.json` are uncommitted. They only add shadcn, which the design does not use so far | OPS-3 | lead |
| 7 | Home is being built before its new fields and final copy exist | Build the first screen first; finish the other sections after API-9 | lead |
| 8 | "Stronger How a course works" is being designed but is not in the brief | Confirm it is the owner's request and add it to the brief | lead |

## Risks

| Risk | Effect | Owner | Next action |
|---|---|---|---|
| The lawyer does not clear the market chart | The approved first screen cannot go live as seen | owner | Ask question 0 now, and judge the chart-off version too |
| TradingView changes its undocumented messages | Visitors get the practice chart even when the real one works | tester | Add the check in TST-4 |
| The loader slows the first view | Home misses the performance target of 90 | frontend | Measure in WEB-11, before the tester does |
| Motion and inner pages are built before Gate A | Work is done twice | lead | Hold WEB-11 to WEB-15 until it passes |
| "12 years" is placeholder text shown as fact | A false claim about a real teacher | owner | Confirm or correct it before launch |
| Enquiries go unread | The site's only goal is lost | owner | Answer question 1 |

## What the owner must decide or supply

**Blocks the merge into `main`**

- **Final design approval.** You will see every finished page, including the first screen with the market chart **off**. That is what visitors get at launch unless the lawyer clears the chart, and it looks different from the version with real prices.

**Blocks launch.** None of this stops the build.

0. **Market chart, with a lawyer:** may a trading teacher's site show a neutral chart with recent prices under the SEBI circular of 8 May 2026? Do TradingView's terms allow this use on a site that sells courses? Until the answer is yes, the switch stays off. This does not delay launch, because the practice chart replaces it.

1. **Enquiries:** who answers them, and how do they find out one has arrived? The email alert is built and tested, but off. It needs the address to send to and a mail account to send from.
2. **Rajesh's portrait and real details:** a portrait he owns the rights to, years of trading, weekly and live hours, contact email and phone. He must also approve the name, story and approach, which are written in his voice.
3. **SEBI, with a lawyer:** is he registered in any role, and does his teaching need it? How old is the market data in his lessons? Reports say it must be at least 30 days old for teaching since 1 July 2026. This question is about the lessons; the chart on Home is question 0.
4. **Courses:** are the prices, syllabus, lesson lengths and suggested weeks right? Will he give the promised live sessions (Reading price action in weeks 2, 4 and 6, Risk and position sizing in week 3), send dates by email before a student joins, and supply notes and worksheets?
5. **Legal pages:** who will review them? Supply the legal name and address, a privacy email, how long enquiries are kept, course terms, refund terms and how a parent asks for someone under 18. The lawyer fills in the complaint route, liability and governing law, and checks the risk disclaimer.
6. **Facts in the lessons:** a chartered accountant checks remittance and tax, and Rajesh checks the rest. The list is in [content-to-verify.md](../content-to-verify.md). Also confirm market hours and that the two invented company names are still unused.
7. **Hosting:** provider, country, domain and backups. The provider's own logs must be described on the Privacy page. Without the real web address, shared links show no picture.

**Can wait**

8. **Certificates, registrations and work history,** with documents people can open. Until then the page says "Not published yet", which is safe to launch.

Sources for the price data rule, read as summaries and not as the circular itself: [Kotak Neo](https://www.kotakneo.com/news/market-news/sebi-30-day-lag-market-data-educational-content-2026/), [Taxmann](https://www.taxmann.com/post/blog/sebi-revises-time-lag-norms-for-stock-price-data-sharing/), [NSE notice](https://nsearchives.nseindia.com/content/circulars/COMP74156.pdf).
