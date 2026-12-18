# Decisions

Choices made where the brief was silent. Newest at the bottom of each section.

## Process

- **Agent names.** The owner asked for strategist, front-end developer, backend developer and tester. They take over the roles of `designer`, `web-builder`, `api-builder` and `reviewer`.
- **frontend-design skill is stored in the repository** (`.claude/skills/frontend-design`), copied from the official Anthropic marketplace, so a clean clone has it.

## Design

- **The losing trade is the India example, and it shows first.** Most visitors are in India, and it supports the risk-first message.
- **The winning example shows no money made.** It gives the planned risk and the planned exit only, so it cannot read as a profit claim. Notes avoid "I bought", since the trades are invented.
- **Expanding sections open at once and the content fades.** Animating height would break the "transform and opacity only" rule.
- **The trading day runs from 6 am to 6 am IST,** so the US session is not split at midnight.
- **The chosen weekday stands for its next date,** which settles New York's clock. This replaces the winter and summer toggle.
- **The teacher area stays on About,** with anchors. His story and the proof for it answer one question, and a separate page would hold only empty slots for now.
- **Rajesh's years of experience are stated as a fact, in the first person.** "I have traded Indian and US stocks for 12 years" shows whose words they are without casting doubt. The owner must confirm the number before launch.
- **Empty slots ignore what is typed in the admin.** The web app writes their text from the entry's kind, so a half-filled entry cannot look real.
- **Example hours never produce a next live session.** They appear dashed and labelled.
- **The stand-in photo has fixed alt text** ("Placeholder portrait, not Rajesh") and its caption sits inside the picture.
- **Courses asks "How many hours a week do you have?"** Self-paced courses have no fixed length, so this answers the question a fixed number cannot.
- **Home requests each course's details at build time,** to draw study time per week. This needs no new API field.
- **No GSAP.** Nothing in the plan is tied to scrolling.
- **With doubled text on a phone, Rajesh's week is a written list.** The drawing has no room at that size, and the list says the same.
- **The site's security policy allows inline scripts.** Next.js needs them for static pages; blocking them would mean rendering every visit. Scripts from other sites and requests to other sites are still blocked.

## Redesign, 17 December 2026

These replace earlier design choices. Reasons and rejected ideas are in `docs/design.md`, section 14.

- **The idea is the cover sheet.** Rajesh hides the later days of a chart, so the hero does too. It replaces "sitting beside him while he marks up a chart".
- **Dark ledger red for ink, turmeric as the only accent.** Both come from Indian account books. Cobalt, marigold, green and red are gone.
- **Candles are hollow for rising and filled for falling.** No colour is needed to read them.
- **Accent means the sheet, the main button, a planned loss, or live time with Rajesh.** Errors still use ink, an icon and bold text.
- **Anek Latin and Schibsted Grotesk replace Bricolage Grotesque and Instrument Sans.** Both have the rupee sign, so the extra rupee font goes. Total 52 KB, down from 64.
- **The chart opens on day 14 and uncovers to day 24.** The old slider covered all 24 days, but days 1 to 13 ask nothing of the visitor. The losing trade still comes first and says so.
- **The sizing sum becomes an interactive panel on Home.** It is proof of what he teaches and needs no invented numbers about him.
- **The header button replaces the Contact link.** Both went to the same page. There is still no menu button.
- **The hero text stays still on load.** The owner asked for a staggered hero reveal. The candles do that; animating the headline would slow the first view on phones.
- **Only bars enter on scroll.** The owner asked for section entrances. Bars growing show what they measure, and content never waits for scrolling.
- **No shadcn parts are installed.** Native details, radios, ranges and selects cover every need and work without JavaScript.
- **The price panel on course pages is no longer sticky.** The lesson chart now uses the full width. The risk disclaimer stays in that panel, beside the price.
- **A line joins a credential to its proof when there is a document.** It is now ink. Without one, the page offers "Ask Rajesh for a copy".

## API and data

- **Site settings come with `/profile`.** The brief lists no settings endpoint, and every page needs both.
- **Filters include the wider group.** "India" also shows courses for both markets, and "Beginner" also shows "All levels" courses. Otherwise the risk course would vanish for the people it suits.
- **Filtering happens in the browser** on the full list, so the Courses page stays static. The API supports the same filters.
- **Chart replay examples live in the web code,** not the database. They are a drawing with tightly linked numbers, and the brief does not list them as editable content.
- **Rate limit is kept in memory.** This needs no extra service and stores no IP addresses, but counts reset on restart and it needs a single API process. Move it to Redis before running several.
- **The web app builds when its container starts,** after the API is healthy. Static pages need the seeded API, which does not exist while Docker images are being built. The first start is slower as a result.
- **Pages refresh every 60 seconds.** Saving in the admin refreshes them at once; a direct database edit waits for the 60 seconds.
- **Enquiries are read in the admin, and each one sends Rajesh an email** (the owner agreed on 16 December 2026). It uses any standard mail server, so no provider is tied in. The email holds the visitor's details so he can reply from his phone, which means a deletion request also covers his inbox.
- **"Set from the backend" means a small admin** at `/admin` on the API host, built with a ready-made library. The owner's other scope notes still rule out student accounts and payments for now.
- **The timetable is weekly.** The owner asked for the teacher's live times to be set from the backend. Weekly blocks with a type cover both his working day and when students can reach him live.
- **Track record excludes returns.** It shows history and documents that can be checked, in line with section 7.
- **Third-party skills:** installed and official ones only. Unreviewed skills from the internet can carry instructions or code, so any new one is read before use.

## Redesign delivery, 17 December 2026

- **Home headline stays in the code.** "Mumbai by day. New York by night." is two lines tied to the market switch and its colours, so it is part of the design, not editable content. The database `headline` leads the practice trade.
- **Old hero motion rule dropped.** The rule that the hero stays still and only bars enter on scroll belonged to the cover sheet design. Motion now follows `docs/redesign/v2-motion.md`.
- **Chart switch:** off in the seed. Each developer turns it on once in the admin, as the README explains.

## Owner approval, 18 December 2026

- Approved and merged the redesign into `main`. The chart-off Home is the launch version.
- The market chart stays off in production. The owner handles the lawyer. For client presentations, the chart is shown switched on.
- The headline "Mumbai by day. New York by night." defines the site's character and stays in code.
- At the final state, a production-ready version goes in its own branch. Suggested name: `release/1.0`.
- Our own market chart (brief section 14): the API keeps its own copy of the company symbols in `apps/api/app/market_symbols.py`, because the API image does not contain the web app. A test compares it with `apps/web/lib/companies.ts`, so a company added on one side only fails the API tests. The endpoint uses the existing `market` values `india` and `us` (not `in`) and the existing base path, `/api/v1/market/bars`. The table is `market_bars`, plural like the others.

## Market chart module, 18 December 2026

- **Three sources, one setting.** `market_chart_source` is `off`, `tradingview` or `own`, chosen in the admin. Production stays `off`. Module guide: `docs/modules/market-chart/README.md`.
- **No free source allows public display on a commercial site** (trading-expert, `docs/modules/market-chart/data-sources.md`). So `own` runs on sample data until the owner licenses a provider.
- **Security policy keeps TradingView's frame in every mode**, because the setting changes without a rebuild.
- Our own market chart shows no bar newer than today minus 35 calendar days in the market's time zone (trading-expert review, section 1): SEBI's 30 days plus five days of margin, so a stricter reading of "thirty days" needs no code change. It is one constant, `BAR_AGE` in `apps/api/app/services.py`. The captions' "at least 31 days old" stays true.
- Prices for our own chart are stored with an adjustment mode, `splits` (adjusted for splits and bonus issues, not dividends; the default) or `raw`, one per symbol. The importer refuses to mix them.
- **Own-mode wording says 35 days** everywhere (admin, caption), matching `BAR_AGE`. **Volume bars are left out** until a licensed source is chosen, because BSE-only volume would mislead (trading-expert review). Phone caption and empty state follow ui-ux V14 and strategist C6.
- **Phone caption at 390 px is 4 lines** (chart starts at 555, not 536). Accepted: the chart stays clearly in the first screen, and shorter words would drop the source or the age.
- Market companies and market data are edited in the admin (brief section 15). The company list replaces `apps/api/app/market_symbols.py` and its drift test; the seed copies `apps/web/lib/companies.ts` as of 18 December 2026 once, into an empty list. Companies have `active` instead of `status` and are hidden, never deleted, so their prices stay.
- The provider API key is kept in the database, because the owner enters it in the admin, against the usual rule that secrets come from the environment. It is encrypted at rest (Fernet, `apps/api/app/key_box.py`) with a key derived from `SECRET_KEY` for this purpose only; the admin encrypts it on save and only `app.market_fetch` decrypts it. It stays write-only: never returned by the API, never put in an admin page, never logged, sent to the provider only in a header. Migration `0009` encrypts a key saved before it (it needs `SECRET_KEY` set). If `SECRET_KEY` changes, the saved key can no longer be read: the fetch result says "The saved API key can't be read; enter it again", and nothing else breaks.
- Sample and real prices live in the same table, told apart by `kind`; the API serves only the kind matching `data_mode`, so they never mix on screen. Sample prices are seeded for every company without any, ending 36 days before the seed, so they show at once.
- The admin's "Fetch now" runs the fetch in the background, because providers allow only a few requests a minute and a full run takes minutes. Only one runs at a time per process.
- **Sample mode uses invented companies** ("Sample company A" and so on, round base prices, no ticker or ISIN), not real names with invented prices (trading-expert review, 18 Dec 2026). This is the safer option while the lawyer's view is pending.
- **Real mode also needs** a licence expiry date (after which the chart falls back to sample data), a tick per market covered, and a record of who confirmed the licence and when. Each CSV upload carries its own attribution.
- Licence end date: its last day is judged in each market's own time zone (India in Asia/Kolkata, the US in America/New_York), for serving, the admin notice and fetching alike. A fetch skips a market whose licence day has ended and still fetches the other (review T30).
