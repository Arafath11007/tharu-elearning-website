# Message review of the finished redesign

17 December 2026, branch `redesign`. Read on the running site and in `docs/review/screens/v2/`, at 1440 and 390 px. Visuals and tests are reviewed separately.

## Verdict

| Question | Result |
|---|---|
| Is the approved copy in place, and is the message right? | **Pass.** 15 wording fixes are listed below; none changes the message |
| Can the site go public? | **Fail.** Six blockers, all waiting for the owner or a lawyer |

No page gives a tip, promises a result, pushes the visitor or calls a price live. The market chart needs its own clearance before it is switched on (section 3).

## 1. Blockers before release

| # | Page | Exact current text | Exact replacement | Why |
|---|---|---|---|---|
| B1 | Home, About | "Trading for 12 years" and "I have traded Indian and US stocks for 12 years." | Keep only if true for **both** markets. Until confirmed, leave years blank in the admin: the Home row goes, and the About heading becomes "Experience and certificates" | Reads as a fact in his own voice, with no placeholder mark. It comes from demo content |
| B2 | Home, Courses, course pages | "₹4,999", "₹9,999", "₹5,999", "₹11,999" "for the full course", plus lesson lengths and which courses include live sessions | Owner confirms each. If a course is not ready, save it as draft so it is not shown | Demo figures that look real. A visitor would rely on them |
| B3 | Home, About | "Placeholder photo", "Example hours", "Not published yet" | Real photo and hours. If none exist by release, keep these labels and remove nothing else. Also confirm every sentence written as "I", including "New York by night." | The labels are honest, but a placeholder face cannot earn trust |
| B4 | Privacy, Terms, Refunds | Every `[ ]` blank, such as "[legal name and address]" and "[Retention period: owner to decide.]" | Owner and lawyer supply the text. Then remove "Draft text. Needs legal review before this site goes live." | The form collects personal data while the site cannot say who holds it, for how long, or how to have it deleted |
| B5 | Disclaimer | "[Owner and lawyer to state Rajesh's regulatory status in India, including whether he holds any SEBI registration.]" | The lawyer's sentence. Use the same answer in a Home question, "Is Rajesh registered with SEBI?" | The first thing a careful visitor will check |
| B6 | Contact, course pages | "Rajesh reads it and replies by email." and, on Privacy, "Each enquiry is also sent to Rajesh by email" | Keep both. Set up the mail server and alert address, then send one test from the live site | No mail server is set on this installation, so today neither statement is backed by anything except the admin list |

## 2. Wording fixes

Should fix before release. `DB` is edited in the admin and should also change in the seed; `UI` is in the web app.

| # | Page | Exact current text | Exact replacement | Why |
|---|---|---|---|---|
| S1 | Form, sending failed (UI) | "Your message was not sent. Check your connection and try again. Your answers are still here." | "**We could not confirm that your message was sent.** Check your connection and try again. Your answers are still here." | The same text shows after a 10-second timeout, when the message may already be stored. "Was not sent" can be false |
| S2 | Disclaimer, the market chart (UI) | "You choose the company. The list is in alphabetical order and is not a recommendation." | "It opens on the first company in an alphabetical list, and you can choose another. The list is not a recommendation." | A company shows before anyone chooses. Privacy already says so *(needs legal review)* |
| S3 | Privacy, what we collect (UI) | "When you send an enquiry we store:" and "a status showing whether we have replied" | "When you send a message through the form (an enquiry), we store:" and "whether we have replied, and whether the email telling Rajesh about it was sent" | The form says "message". The database also keeps the email status *(needs legal review)* |
| S4 | About, How he decides (DB) | "Wait for the close. Prices jump around during the day. I make decisions from finished candles, when there is time to think." | "**Plan after the close.** Prices jump around during the day. I plan when the market has closed and there is time to think. Orders come after the plan." | "Finished candles" is unexplained. It also seems to contradict his example week, which shows trading from 9:15 am. Owner must confirm |
| S5 | Home, practice trade lead (UI) | "Choose one, see how many shares it allows, then uncover what happened." | "Each candle on the chart is one day. Choose a stop-loss, see how many shares it allows, then uncover what happened." | Candles are never explained, and this is the main thing a beginner tries |
| S6 | Risk course, before you start (DB) | "Basic arithmetic and what a stop-loss is. Take it before or after any other course." | "Basic arithmetic, and knowing that a stop-loss is the price at which you sell if a share falls. New to shares? Take Market foundations first." | "Before any other course" sends a complete beginner into "entry", "slippage" and leverage. With US and Beginner chosen, this is the only course shown |
| S7 | Risk course, it suits you if (DB) | "You are new and want to learn limits before anything else." | "You know how to buy a share and want to learn limits before you trade." | Must agree with S6 |
| S8 | Risk course, summary (DB) | "Decide how much you can lose, then let that number set the size of every trade. Useful at any level and for either market." | "Decide how much you could lose on a trade, then work out how many shares that allows. This is called position sizing. It works the same way in both markets." | The course name uses a term that its summary never explains |
| S9 | Price action course, summary (DB) | "Read trends, levels and breakouts from price and volume alone, then turn what you see into a written plan." | "Price action means how a share's price moves. Learn to read it on a chart, along with volume, the number of shares traded, and turn what you see into a written plan." | On Home and Courses the name is unexplained; its meaning appears only after opening the page |
| S10 | US course, summary (DB) | "How a resident of India can reach US shares, and the remittance, tax and currency questions to settle before sending any money." | "How a person living in India can buy US shares, and the questions to settle first about sending money abroad, tax and currency." | "Remittance" and "reach US shares" are hard words at the point of choosing |
| S11 | US course, before you start (DB) | "The basic order types and working out a position size. Market foundations and Risk and position sizing cover these." | "The basic order types, and working out how many shares to buy. Market foundations and Risk and position sizing cover these." | Same term, unexplained |

S1 also needs its browser test changed. S6 and S7 must change together.

Polish, can follow release:

| # | Page | Exact current text | Exact replacement | Why |
|---|---|---|---|---|
| P1 | Home, how to join (DB) | "Send an enquiry from the course page." and "an enquiry does not commit you to a course" | "Send a message from the course page." and "a message does not commit you to a course" | One word for one thing |
| P2 | Market foundations, what you will learn (DB) | "Follow an order from your broker to your demat account." | "Follow an order from your broker to your demat account, where your shares are held." | First use of "demat" |
| P3 | Form, name (UI) | "Enter your name, at least 2 characters." | "Enter your name, using 2 to 100 characters." | The current text is wrong when a name is too long |
| P4 | Market foundations, how you study (DB) | "One paper exercise or more each week, with Rajesh's notes to compare." | "At least one paper exercise each week, with Rajesh's notes to compare." | Awkward |

## 3. Before the market chart is switched on

The switch is off in the seed and on in this development copy. Keep it off in production until all of these are done. The practice chart makes a complete first screen, so this does not delay release.

| # | Exact current text | What is needed |
|---|---|---|
| M1 | "An example to explore, not a recommendation." | The lawyer's answer on SEBI and TradingView's written permission, as listed in `docs/content-to-verify.md`. Wording cannot settle either |
| M2 | "Prices delayed by about 15 minutes." | The US chart also shows an extra price marked "Pre" (272.20 beside the last close of 266.00). Its age is not proven, and our note covers it. Find out from TradingView. If it is not delayed, remove the US list. If it is, use: "US prices, delayed by about 15 minutes. Pre and Post mark prices from outside regular hours." Put the same text in the company list |
| M3 | Home question on tips: "The examples use historical or invented prices and are not recommendations." | Add: "The market chart on the Home page is there to explore. It is not a list of what Rajesh buys." Without it the answer is incomplete while the chart is on |
| M4 | Privacy: "TradingView's chart may set its own cookies or store data in your browser. [List what it stores, after testing the live site. Lawyer to say whether consent is needed first.]" | Proposed *(needs legal review)*: "TradingView's chart stores data in your browser, such as chart settings and a record of your chart sessions. [Confirm on the live site. Lawyer to say whether consent is needed first.]" In this test it stored six local items, including `tradingview-widget.sessions`, one session item and no cookies |

## 4. Page by page

| Page | Trust | Next step | Result |
|---|---|---|---|
| Home, India and US | His rule, then a practice trade that loses | "See the courses", then a course, then "Ask" | Pass after B1, S5. All 29 stop-loss positions give correct sums and the right result text |
| About | Honest about what is missing | "See the courses" or "Ask a question" | Pass after B1, B3, S4 |
| Courses and filters | Says who each course is for | "See the course" | Pass after S6 to S11. The filter note explains why "both markets" courses appear |
| Market foundations | Clear for a beginner, no change of message needed | "Ask about this course" | Pass after B2 |
| Reading price action | "You want a pattern that always works. There is none." is excellent | Same | Pass after B2 |
| Risk and position sizing | Strong, but entry level is confused | Same | Pass after B2, S6 to S8 |
| US stocks from India | Cautions sit on the lessons that need them | Same | Pass after B2 and the checks in `docs/content-to-verify.md` |
| Contact, errors, too many, sent | Steps and errors are plain | Clear in every state | Pass after B6, S1 |
| Disclaimer, Privacy, Terms, Refunds | Marked as drafts, blanks visible | Not applicable | Fail until B4, B5 |
| 404 and error page | Plain, no blame | Two ways out | Pass |

## 5. Keep

- "Mumbai by day. New York by night.", "Two markets. One rule." and the opening quote.
- The losing trade shown first, and "This plan worked. The next one may not, and one trade proves nothing."
- "Trading results are not shown." and "Nothing in this box is a qualification."
- "It does not suit you if", on every course.
- "You pay nothing on this site." beside the price.
- "These are market hours, not class hours."

## 6. Privacy and disclaimer against the site

| Statement | Check | Result |
|---|---|---|
| No advertising or tracking cookies | Visited Home, Courses and Contact, then read storage | True: no cookies |
| Remembers the closed announcement and the opening animation | Code and browser storage | True |
| IP address is kept in memory for a short time and not saved | Code; the API's access log is off | True. The limit counts 10 minutes |
| A filled hidden field stores nothing | Code | True |
| The chart starts before a company is chosen | Code and browser | True on Privacy, not clear on Disclaimer (S2) |
| We keep no record of the company chosen | Code | True |
| Stored details | Compared with the database | One missing (S3) |
| Sent to Rajesh by email | No mail server set here | Not proven (B6) |

`docs/legal-copy.md` now matches the site, still marked as needing legal review. S2, S3 and M4 must go into it and the site together.

## 7. Only the owner can answer

1. Is 12 years right for both markets, and does he still trade US stocks in the Indian evening?
2. Are the prices, course lengths and live sessions real?
3. What is his SEBI status?
4. When does he decide and when does he place orders (S4)?
5. What are his legal name, address, privacy email, retention period and refund terms?

## Test notes

One test message was sent, shown as "Message sent", and deleted: one row, by its test address. The failed and "too many" states were simulated in the browser. The error page was read in its screenshot and code.

## 8. Market chart module, words (branch market-chart-module, ad493bb, 18 December 2026)

Checked against brief sections 12 and 14 and the module README. No code changed. Developers make the edits below.

### What works
- The three admin choices name what Home shows, not how it is built. Keep "Practice chart only".
- The 31-day rule is stated where the prices are, and the date of the last bar is given. That is the brief's "data age is stated".
- The empty state keeps the visitor moving: the company button stays, the practice chart shows, and the reason is in words.
- The own-mode loading text drops "from TradingView". Correct, since nothing is fetched from TradingView.

### Findings

| # | Where | What is wrong | Fix | Severity |
|---|---|---|---|---|
| C1 | Privacy, "The market chart on the Home page" (`apps/web/content/legal.ts`) | Says the chart comes from TradingView and that TradingView receives the IP address. In `own` mode that is false, and the visitor is told about a transfer that does not happen | Replace the first paragraph with the text under "Privacy" below. Keep the list and the rest, now scoped to the TradingView chart | Blocker before `own` is shown to anyone |
| C2 | Disclaimer, "The market chart" (`legal.ts`) | "Supplied by TradingView" and "Prices are delayed" are false in `own` mode | Text under "Disclaimer" below | Blocker, same |
| C3 | Own caption, phones | Five lines at 390 px, longer than the chart's own header | Phone caption below; desktop caption stays | Should fix |
| C4 | Admin help, `market_chart_source` | "Use it only once your lawyer and TradingView have said yes" contradicts the README: presentations use it now. "From the files loaded on the server" is the system's view | Help text below | Should fix |
| C5 | Admin label "TradingView, recent prices" | "Recent" is vague; the owner needs to know this is the one with the legal question | "TradingView chart, recent prices (needs legal OK)" | Polish |
| C6 | Empty state | "This is a practice chart: the company and prices are invented" follows straight after a real company name, so it reads as if Reliance were invented | Text below | Should fix |
| C7 | Picker group label "End-of-day, at least 31 days old" | Fine in meaning, but "End-of-day" alone is jargon for a beginner | "Daily prices, at least 31 days old" | Polish |
| C8 | Caption "Drawn with TradingView Lightweight Charts" | Correct and required by the licence. A beginner may read it as TradingView supplying prices | Keep the link, word it "Chart software: TradingView Lightweight Charts." | Polish |

### Replacement text

**Admin, labels** (`CHART_CHOICES`)
- `off`: Practice chart only
- `tradingview`: TradingView chart, recent prices (needs legal OK)
- `own`: Our own chart, prices at least 31 days old

**Admin, help** (`market_chart_source`)
> Practice chart only: invented prices, nothing sent to anyone. Use this on the live site until your lawyer has answered. TradingView chart: recent prices shown by TradingView, which receives each visitor's IP address. Fine for presentations; on the live site only after your lawyer and TradingView agree. Our own chart: real daily prices at least 31 days old, from price files you have loaded. Nothing goes to TradingView. On the live site only once you have a data licence.

**Own caption, 768 px and up** (unchanged meaning, C8 applied)
> Daily prices to 14 Nov 2026, at least 31 days old. An example, not a recommendation. Source: BSE bhavcopy. Chart software: [TradingView Lightweight Charts].

**Own caption, below 768 px** (two lines at 390 px; same link)
> Prices to 14 Nov 2026, 31+ days old. Not a recommendation. Source: BSE. [Chart software]

Notes for the developer: the source in the phone caption uses a short name. Add an optional short label next to `source` in the bars response, falling back to the full one; if that is too much, drop "Source: …" on phones only, since the date already states the age. "[Chart software]" links to tradingview.com, as the licence asks. Before release, check the phone caption at 360 px on a screenshot: three lines at most.

**Empty state** (on screen and in the status announcement)
> No prices loaded yet for Reliance Industries. Choose another company. Below is a practice chart with an invented company and prices. An example, not a recommendation.

**Loading text**: keep "Loading the Reliance Industries chart" for `own`, "…chart from TradingView" for `tradingview`.

**Picker group label, own mode**: Daily prices, at least 31 days old

**Privacy, first paragraph of "The market chart on the Home page"** (needs legal review)
> The Home page can show a price chart of a real company, in one of two ways. Our own chart: the prices come from our server and nothing is sent to anyone else. The TradingView chart: your browser gets the chart directly from TradingView, a separate company. This starts when you open the Home page, before you choose a company. When the TradingView chart is on, TradingView receives:

Keep the list, the TradingView policy paragraph and "We do not receive or keep a record of the company you choose" (true in `own` too: the bars request is not logged with the visitor; backend to confirm). Change the cookies line to begin "The TradingView chart may set its own cookies…". Own mode sets none.

**Disclaimer, "The market chart"** (needs legal review)
> The Home page can show a price chart of a real company. It opens on the first company in an alphabetical list, and you can choose another. The list is not a recommendation. Prices are delayed, from TradingView, or at least 31 days old, from our own chart, and may be wrong. Do not use them to make a trading decision.

### Question only the owner can answer
- None new. The data licence for `own` (README, Open) is still the owner's choice.

## 9. Market data and chart companies in the admin, and the sample and real captions (branch market-chart-module, 42d8e8d, 18 December 2026)

Read against brief section 15 and `docs/modules/market-chart/README.md`. Words only; the developers make the changes.

### Verdict
The admin is close. Most help text is plain and says what to do. Four things must change before release: the sample caption names a real company but does not say the prices are not that company's; the Disclaimer says every own-chart price is "at least 35 days old", which is false in sample mode; the CSV upload errors still use developer words ("bars", "splits or raw", "choose replace"); and the fetch result shows error class names (for example "ConnectTimeout") to Rajesh.

### What works (keep)
- "Data provider", "Credit line", "Licence reference": plain names, each says where it is shown or that it is not shown.
- The licence tick label and its help ("Tick only when the licence says, in writing...") are exactly right.
- The API key help: kept secret, never shown again, empty keeps it, REMOVE deletes it.
- "Companies are never deleted" and the untick-to-hide rule, said both in the help and in the save message.
- Save messages name the result: "Saved. Our own chart shows sample prices." Keep this pattern.
- The ISIN error that explains the check digit and says where to copy it from.

### Blockers
**B1. Sample caption, Home, 768 px and up** (`market-desk.tsx`). The chart is titled with a real name such as Reliance Industries. "Sample prices, not real" can be read as "these are Reliance's prices, but sample". Say whose they are not, and keep the not-a-recommendation line the real caption has.
> Invented prices, not the real prices of this company. An example for learning to read a chart, not a recommendation. Chart software: [TradingView Lightweight Charts].

**Below 768 px** (two lines at 360 px; check on a screenshot):
> Invented prices, not this company's real ones. Not a recommendation. Chart software: [TradingView].

**Chart label for screen readers** (`own-chart.tsx`, `aria-label`):
> {company}, invented prices, not real

"Invented" is the word the admin choice, the README and the Disclaimer already use; "sample" alone reads like a free trial.

**B2. Disclaimer, "The market chart"** (`legal.ts`; needs legal review). Replace the paragraph:
> The Home page can show a price chart of a real company. It opens on the first company in an alphabetical list, and you can choose another. The list is not a recommendation. The chart shows either delayed prices from TradingView, real prices at least 35 days old from our own chart, or invented prices that are labelled as invented. Real prices may be wrong. Do not use any of them to make a trading decision. [Needs legal review.]

Also "Examples": change "The charts in the site's examples use invented names and synthetic prices." to "The practice charts use invented names and invented prices." (one word for one thing).

**B3. CSV upload errors** (`market_import.py`, shown after "Nothing was loaded."). Replace:
| Now | Replace with |
|---|---|
| `{symbol} is stored as {a}, not {b}. Choose replace to delete its bars and load these instead` | `The prices already stored for this company are "{label a}", and this file says "{label b}". To switch, tick "Replace this company's real prices" and upload again` (labels from `ADJUSTMENT_CHOICES`) |
| `{symbol} is stored from '{a}', not '{b}'. One company keeps one source: choose replace...` | `The prices already stored for this company came from "{a}", not "{b}". One company keeps one source. To switch, tick "Replace this company's real prices" and upload again` |
| `Unknown adjustment ...: use splits or raw` | `Choose how the prices are adjusted` (same as the form check) |
| `Name where the prices came from` | `Fill in where the prices came from` (same as the form check) |
| `{date} is a Saturday: exchanges are closed` | `{date} is a Saturday. Exchanges are closed then, so remove that line` |
| `{date} is in the future` | `{date} is in the future. Remove that line` |
| `{where}: needs 6 values` | `{where}: needs 6 values, separated by commas: date, open, high, low, close, volume` |
| `not a text file. Save it as CSV (UTF-8)` | `this is not a CSV file. In Excel, choose Save As, then "CSV UTF-8"` |
Dates in these messages: write them as "31 Jan 2025", not "2025-01-31".

**B4. Fetch result and errors** (`market_fetch.py`, shown as "Last fetch" on Market data).
| Now | Replace with |
|---|---|
| `Could not reach the provider (ConnectTimeout)` | `Could not reach the provider. Check the internet connection of the server, then use Fetch now again` (keep the class name in the log only) |
| `The provider answered with error {code}` | `The provider sent back an error ({code}). Try again in an hour; if it happens again, send this message to the provider's support` |
| `The provider did not answer within 20 seconds` | `The provider did not answer in time. Try Fetch now again later` |
| `The provider refused the API key, or the plan does not include this` | `The provider did not accept the API key, or your plan does not include these prices. Copy the key again from your provider account, or check your plan` |
| `{n} warnings to check (large moves or extra decimals).` | `{n} days to check: the price moved more than 40 % in a day (often a split), or has more decimals than usual. They are shown on the chart; check them against the company's announcements.` |
| `No active company matched, so nothing was fetched.` | `Nothing was fetched: no company is ticked "Show in the company list".` |

### Should fix
**S1. Fetch refusals** (`refusal()`). Each says what to do:
- "Fetching runs only in real data mode." -> "Set Prices to real prices and save, then fetch."
- "Fetching runs only once the licence is confirmed." -> "Tick the licence box and save, then fetch."
- "Choose Twelve Data or Massive as the provider to fetch prices." -> "Set Where prices come from to Twelve Data or Massive and save. With CSV files, upload prices on each company's page instead."
- "Save the provider's API key first." -> "Paste the API key and save, then fetch."

**S2. Market data, "Prices" help.** It refers to "the licence part below"; the section is called "The licence for real prices". And it asks him to know a setting on another page. Replace:
> Sample prices: invented, and the chart says so. Real prices: only after every box under "The licence for real prices" is filled in and ticked. This shows only when Home is set to "Our own chart" (Profile, Market chart on Home).

Error on `data_mode`: "Real prices need every box under "The licence for real prices" filled in and the licence ticked. Until then, choose sample prices."

**S3. Choices** (`DATA_MODE_CHOICES`): "Sample prices (invented, labelled as samples)" -> "Sample prices: invented, and labelled as invented". "Real prices (needs a data licence)" -> "Real prices: needs a data licence". `PROVIDER_CHOICES` "Massive, formerly Polygon (the site fetches US prices)" -> "Massive, formerly Polygon (the site fetches US prices only)".

**S4. Chart company help.**
- "ISIN" label -> "ISIN (the company's international code)".
- Symbol help: fix "Write & as _ , for example" to "Write & as _, for example BSE:M_M for M&M." and drop "in capitals" (the admin capitalises it).
- Duplicate error: "This could not be saved. Is this symbol already in the list for this market?" -> "Not saved: this symbol is already in the list for this market. Open that company instead."

**S5. Upload help on the company page.** "The prices are stored as real prices and show only when "Market data" is set to real prices." is fine. Change "Where the prices came from" help to: "The provider's name, for example BSE bhavcopy. Shown under the chart. Use the same words every time for this company." The adjustment help: "Exchange files are as traded. Most providers send prices adjusted for splits. Use the same choice every time for this company."

**S6. Upload result warnings header** -> "Loaded, but check these days against the company's announcements of splits and bonus issues:"; the warning "{date}: a price has 3 decimals" -> "{date}: a price has 3 decimals; usual is 2."

### Polish
- "Fetch prices from the provider" heading and "Fetch now" button agree; keep. Result page "Fetching has started" agrees too.
- "A fetch is running now. Open this page again in a few minutes" -> "A fetch is running. Reload this page in a few minutes to see the result."

### Privacy
Still fits both modes: in sample and real mode the prices come from our server and nothing goes to TradingView. One line needs a word: "When the chart is off, or your browser blocks it, the page shows a practice chart with invented prices." -> add "Our own chart can also show invented prices; it says so under the chart." (needs legal review). The data provider never receives visitor data (the server fetches); add, if the lawyer wants it: "When we fetch prices from a data provider, our server asks for them; no visitor details are sent." [Needs legal review.]

### Consistency check
The README and code say 35 days; section 8 of this file said 31. 35 is current; ignore 31 in section 8.

### Only the owner can answer
- None new. Which provider and licence he uses is still his choice.
