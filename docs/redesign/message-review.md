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
