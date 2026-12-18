# EduFex status

18 December 2026, checked at commit `98a1973` on branch `redesign`. Plan: [plan.md](plan.md).

## Now

**The redesign is accepted for the merge, once one set of screenshots is retaken.** Gates B and C pass. The owner then decides whether to merge. **It cannot go public yet:** six owner and lawyer items (B1 to B6) block launch. The market chart stays off until the lawyer and TradingView answer.

**Next:**
1. Retake the owner's screenshots from this build (gap 1).
2. Show them to the owner with the questions below.
3. Merge only after he says yes (MRG-1).

## What I checked myself

- **Chromium browser tests:** I ran the chart, switch and loader tests at this commit, against the running stack. All 19 passed, including:
  - T23, Tab leaves the chart after a click inside it.
  - "With the market chart switched off, Home is complete and nothing asks TradingView".
  - Every loader limit.
- **Web unit tests:** 119 of 119 passed.
- **Code and docs:**
  - The switch defaults to off in the migration and the seed.
  - The security policy adds only `frame-src https://www.tradingview-widget.com`.
  - The wording fixes S1 to S11 are in the code and seed.
  - The privacy and disclaimer drafts name TradingView.
- **Sign-offs:** the UI/UX sign-off (V1 to V13 closed) is in `docs/design-review.md`. The tester's retest (T15 to T22 closed, no blocker or major finding) is in `docs/review.md`.
- **Screenshots:** I opened Home with the chart off at 1440 and with the chart on at 390.
- **Not repeated:** Firefox and WebKit, the full browser suite (268 passed, 2 skipped, as the lead reported), the API suite (214) and Lighthouse. I accept those on the tester's record.

## Redesign tickets

| Ticket | State | Evidence |
|---|---|---|
| CON-1 | Done differently | No API field. `decisions.md` keeps the headline in the code as part of the design (`apps/web/lib/site.ts`), so Rajesh cannot edit it in the admin |
| API-8, API-9 | Done | Admin switch and seed; switch test passed in my run |
| OPS-3 | Done | No marigold or gain and loss rule remains in `CLAUDE.md` or the agent files. Root `package.json` and `.mcp.json` are committed. **One scratch file is uncommitted** (gap 2) |
| COPY-1, COPY-2 | Done | `copy-v2.md`; privacy names TradingView and what it stores. Legal review pending (B4) |
| UX-1 to UX-4 | Done | Prototypes, `design.md`, `v2-motion.md` |
| WEB-8 to WEB-15 | Done | Screenshots of every page, both widths; my test run |
| REV-3 | Done | UI/UX gate pass, 18 December, V1 to V13 closed |
| REV-4 | Done for the words | Strategist: message passes, launch blocked by B1 to B6 |
| TST-4 to TST-6 | Done | Retest pass, T23 fixed, test enquiries deleted, no personal data in logs |
| ACC-1 | **Done, with gap 1** | This file |
| MRG-1 | Waiting | Owner's approval |

## Gates

| Gate | State |
|---|---|
| A. Ready to build | Passed |
| B. Design sign-off | Passed, 18 December, by the UI/UX engineer and strategist. Any visible change voids it |
| C. Release check | Passed. No blocker or major finding is open |
| Merge | Needs the owner's yes after he has seen the screenshots |
| Launch | Blocked: B1 to B6 below, plus questions 1, 5 and 7 |

## Requests in brief sections 11 to 13

Every row of the table in the plan has evidence:
- **Recorded checks:** in `design-review.md`, `review.md` and `message-review.md`.
- **Screenshots:** in `docs/review/screens/v2`.
- **My own test run:** the switch, the loader and the chart's failure cases.

Two rows rely on judgement rather than measurement:
- The quality comparison with TradingView, in the UI/UX audit.
- "Stronger How a course works", which came from the lead and is not in the brief.

## Open gaps

| # | Gap | Next action | Who |
|---|---|---|---|
| 1 | The owner's screenshots in `docs/review/screens/v2` are from 17 December. They come before the T20 headline, T21 and V1 to V13 fixes, so they do not show the build he would approve | Retake every page from `98a1973` at 1440 x 900 and 390 x 844, with the chart on and off. Name the build in the folder | lead or ui-ux-engineer |
| 2 | `docs/redesign/tools/cls.mjs` has uncommitted changes. It is a scratch probe that writes to `/tmp` | Commit it as a review tool or discard the change | lead |
| 3 | `copy-v2.md` still has the old practice trade lead. The site has the S5 text | Update the copy file | strategist |
| 4 | Mobile Lighthouse for Home on 18 December ended before the chart loaded. Only the 17 December run includes it (100 simulated, 98 with a real slowdown) | Accept, or measure once with the chart on | tester |

## Blocked on the owner, lawyer or TradingView

These block **launch**, not the merge. Full wording is in `docs/redesign/message-review.md`.

| # | Item | Who |
|---|---|---|
| B1 | "12 years" must be true for both markets, or left blank | owner |
| B2 | Prices, lesson lengths and live sessions of all four courses | owner |
| B3 | Real portrait and hours, and every sentence in his voice | owner, Rajesh |
| B4 | Blanks in Privacy, Terms and Refunds; remove the "Draft" notice after review | owner, lawyer |
| B5 | Rajesh's SEBI status for the Disclaimer | lawyer |
| B6 | Mail server and alert address, then one test from the live site | owner, lead |
| M1, M2 | Market chart: SEBI answer, TradingView's permission, and the age of US "Pre" prices. Until then the switch stays off, which needs no change | lawyer, TradingView |

## Risks

| Risk | Effect | Owner | Next action |
|---|---|---|---|
| A change after Gate B alters a page | Sign-off and screenshots no longer match | lead | Send any visible change back to both reviewers |
| The switch is turned on in production too early | Possible breach of the SEBI circular | owner | Keep it off until M1 and M2 are answered in writing |
| TradingView changes its undocumented messages | Visitors get the practice chart even when the real one works | tester | The browser test watches for it |
| "12 years" is placeholder text shown as fact | A false claim about a real teacher | owner | B1 |
| Enquiries go unread | The site's only goal is lost | owner | Answer question 1 and B6 |

## What the owner must decide or supply

**Blocks the merge into `main`**

- **Final design approval.** Look at every finished page in `docs/review/screens/v2`, including Home with the market chart **off**. That is what visitors get at launch unless the lawyer clears the chart. The set is being retaken from the final build first (gap 1).

**Blocks launch.** None of this stops the build.

0. **Market chart, with a lawyer:** may a trading teacher's site show a neutral chart with recent prices under the SEBI circular of 8 May 2026? Do TradingView's terms allow this use on a site that sells courses? Until the answer is yes, the switch stays off. Also ask TradingView how old the US "Pre" and "Overnight" prices are (M2 in `docs/redesign/message-review.md`). This does not delay launch, because the practice chart replaces it.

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
