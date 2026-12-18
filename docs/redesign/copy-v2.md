# Site copy, version 2

For the approved day and night design. Layout belongs to `docs/design.md`; this file owns the words. Sentence case, plain English. "I" appears only in text Rajesh would sign; the interface calls him Rajesh.

**Where text lives.** `DB` = in the database, edited in the admin. `UI` = fixed label in the web app. `DB:` rows give proposed seed text. Anything inside `{ }` is filled from data.

## 1. Page ideas

| Page | One idea | Visitor feels | Visitor does |
|---|---|---|---|
| Home | Two markets, one day | "He does this himself, and he starts with the risk" | Opens a course |
| About | **Two markets. One rule.** The page moves from day to night as you read. The rule never changes | "I know how he thinks, and he hides nothing" | Opens the courses, or asks |
| Courses | **Choose your market.** India is the day ground, US the night ground, all courses the two together | "I can tell which one is for me" | Opens one course |
| Course page | **The course has a time of day.** An Indian-market course is day, a US course is night, a course on both is split. Everything is open to read before asking | "I know what I get, and whether it suits me" | Asks about the course |
| Contact | **Write at any hour.** Markets open and close; the form does not | "This is safe, and nobody will push me" | Sends the message |
| 404 | **The gap between sessions.** Mumbai has closed, New York has not opened | "Wrong address. I know where to go" | Goes to the courses or Home |
| Error | The chart line stops part way | "It is not my fault, and I can retry" | Tries again |
| Legal | None. Plain white reading page | "I can read this" | Finds one answer |

Rules for all of them:

- Ground is never the only signal. The market is always written as well: "India", "US", "India and US".
- The idea is told once per page. Do not write "day", "night", "open" or "close" into buttons, labels or errors.
- The headline "Mumbai by day. New York by night." appears on Home only.
- Do not repeat the Home company chart elsewhere.

### Section order

**About:** 1 heading and his opening words. 2 Story. 3 Experience and certificates. 4 How he decides. 5 His week, where day turns to night. 6 Vision and mission. 7 Next step.

**Courses:** 1 heading. 2 Market and level. 3 Hours a week. 4 Course list. 5 Help choosing.

**Course page:** 1 name, description, price, ask. 2 Is this course for you (for, not for, before you start). 3 What you will learn to do. 4 All lessons. 5 How you study. 6 Questions about this course. 7 Form, beside the risk note. The change from today: "is it for you" moves above the lessons, because a beginner needs that answer first.

**Contact:** 1 heading. 2 What happens next. 3 Form. On a phone, the three steps stay above the form.

## 2. Home: message check

**Verdict.** The order is right: who he is, a rule he lives by, a test you can try, then courses. The practice trade is the best trust argument on the site, because he shows his method losing money. Keep the headline, the quote, the practice trade, the FAQ answers and the close.

Four weak points:

1. "Stop-loss" is never explained, and the main test depends on it.
2. "Four courses, 82 lessons, drawn to scale" describes our drawing. It does not help anyone choose.
3. With the market chart off, which is how the site launches, an evening visitor first sees a winning US trade.
4. "Experience and certificates" leads to empty slots.

### First screen

| Item | Now | Use | Where |
|---|---|---|---|
| Headline | Mumbai by day. New York by night. | Keep, final | DB, new field (section 9) |
| Introduction | I teach recorded courses on reading charts and controlling risk | **I'm Rajesh. I trade Indian and US stocks, and I teach mostly recorded courses on reading charts and planning your risk.** | DB `short_bio` |
| Buttons | See the courses / Read about Rajesh | Keep | UI |
| Header button on a phone | Ask | Keep the short word. Its accessible name is "Ask a question" | UI |
| Announcement | Every syllabus is open to read. See the courses | Keep. It is a fact, not a push | DB |

Why the introduction changes: two of the four courses include live sessions, and nobody can control risk, only plan for it.

### Market chart

| Item | Use |
|---|---|
| Market switch | India / US |
| Company button, screen reader | Company shown: {name}. Change |
| Chart control | **Move the chart**, then **Done**. "Explore" does not say what happens |
| Loading | **Loading the {company} chart from TradingView** |
| Note, India | End-of-day prices. An example, not a recommendation. Chart by TradingView. |
| Note, US | **Delayed about 15 minutes.** An example, not a recommendation. Chart by TradingView. |
| Privacy link, in the company list, and after the note from 48rem | **What TradingView receives**, to `/privacy#market-chart` |
| Announced on change | Showing {company}. {data age}. |
| Frame title | {company}, daily price chart by TradingView |
| List title and text | Choose a company / Large, well-known companies in alphabetical order. They are examples to explore, not Rajesh's picks. |
| Search | Search this list |
| Group headings | India, BSE: End-of-day prices / US, Nasdaq and NYSE: Delayed about 15 minutes |
| Search result, announced | {n} companies / 1 company / No match |
| No match | **No match among these {n} companies. Try part of a name, such as "bank".** |

Never write "live", "real time", "top", "popular", "trending" or "today's" near this chart.

**Check before launch:** `v2-us-1440.png` shows a separate "Overnight" price of 293.48 beside the "15 min delayed" badge. Confirm the age of that price. If it is fresher, hide it or remove the US list; otherwise our note is wrong.

### Practice chart on the first screen

| Item | Use |
|---|---|
| Chart switched off in the admin | **Practice chart. The company and prices are invented. An example, not a recommendation.** |
| Chart failed | **The market chart did not load. This is a practice chart: the company and prices are invented. An example, not a recommendation.** |
| Retry | Try the market chart again |
| Marks | **Buying price ₹412** and **Stop-loss ₹402**, not "Buy ₹412", which reads as an order to the visitor |
| Text equivalent | Practice chart with invented prices. A buying price and a stop-loss are marked. |

**Content change:** on the first screen's US example, remove "Planned exit $178" and the end marker. A trade that ends in a win must not be the first thing anyone sees. It stays in the practice trade below, where the result is explained. The text equivalent adds "and the day the trade ended" only for the India example.

### Who is teaching

| Item | Use | Where |
|---|---|---|
| Quote | Keep | DB, first paragraph of `story` |
| Byline | Rajesh, trader and teacher | Name from DB, rest UI |
| Trading for | {12 years}, after the owner confirms it | DB |
| Markets | Indian stocks and US stocks | DB |
| First rule | **Decide the loss first** instead of "Start with the loss", which can sound like advice to lose | DB, `approach[0].title` |
| Link 1 | Read Rajesh's story | UI |
| Link 2 | Experience and certificates. **Show it only when at least one real entry exists.** The same applies in the footer | UI |
| Photo labels | Placeholder photo / Photo of Rajesh goes here | UI |

### Practice trade

Heading: keep (DB `headline`).

Lead: **This is the first thing Rajesh teaches. A stop-loss is the price at which you sell if the share falls. Choose one, see how many shares it allows, then uncover what happened.**

Card title and label: "{Tilvara Textiles}, an invented company" / "Illustrative example, not a recommendation". Keep.

| Item | Use |
|---|---|
| Chart labels | **Buying price**, Stop-loss, Days {10} to 24 are covered |
| Slider | Your stop-loss |
| Slider, screen reader | ₹402, ₹10 below the buying price |
| Figures | **Number of shares** (not "Shares you can buy") / Planned loss |
| Chart tag | 200 shares, ₹2,000 at risk |
| Button | Uncover the next {15} days / Cover the days and try again |

Before uncovering:

- India: **The plan: buy at ₹412.** If the price falls to {₹402}, you sell and lose {₹10} a share. {200} shares keep that loss within ₹2,000, the limit in this example.
- US: **The plan: buy at $168.** If the price falls to {$163}, you sell and lose {$5} a share. {10} shares keep that loss within $50, the limit in this example. If it rises to $178, you also sell.

"Tomorrow" goes, because it sounds like a call. The US plan must name $178 now; today it appears only after the result.

After uncovering:

| Result | Use |
|---|---|
| India, stopped | **Sold at {₹402} on day {15}. {₹2,000} lost, as planned.** With no stop-loss, the same {200} shares held to day 24 would have lost {₹4,800}. |
| India, stop-loss at ₹388 | **Sold at ₹388 on day 22. ₹1,992 lost, as planned.** On day 24 the price was the same, so selling early made no difference here. You still knew the size of the loss before you began. |
| US, stopped | **Sold at {$166} on day {13}. {$50} lost, as planned.** A stop-loss {$2} below the buying price was too close here. An ordinary dip ended the trade. |
| US, planned exit | **Sold at $178 on day 20, the planned exit.** This plan worked. The next one may not, and one trade proves nothing. |

The ₹388 row is needed: there, the old sentence says the visitor "would have lost ₹1,992", the same as the loss above it. Use that row whenever the two amounts are equal. Never show money gained on the US trade.

Footnote, always visible: **Invented prices. Charges and tax are left out. The ₹2,000 limit is 1% of an example account of ₹2,00,000, not a rule for you. In a fast market the sale can happen at a worse price, and the loss can be larger.** US: "$50 limit", "$5,000".

### How a course works

Heading: keep. Steps are `DB`. Change one, because not every lesson is a chart exercise:

- Mark up the chart yourself: **In the chart exercises, the later days are hidden. Choose a stop-loss and work out the number of shares before you look.**

### Courses

| Item | Use |
|---|---|
| Heading | **{Four} courses, {82} lessons. See inside each one.** For one course: "One course, {19} lessons. See inside it." Counts are calculated, never typed |
| Lead | **Each bar is a lesson, and a taller bar is a longer lesson. Choose a course to see its lessons, its price and what to know first.** |
| Under each name | **{Beginner}, {4} weeks** first, then {4 h 51 min}. Level helps a beginner choose; minutes do not |
| Facts | Level / How you study / Before you start. Add **Suggested pace: {4} weeks, about {1 h 15 min} a week** |
| Price | {₹4,999} **for the full course** |
| Button | See the course. Screen reader: See the course: {title} |
| No courses | **No courses are open right now.** Ask Rajesh what he plans to teach next. Button: Ask a question |

Market foundations stays selected at night too. Do not preselect the US course by the clock; it needs earlier knowledge.

### Common questions

All `DB`. Put "Do I need any experience?" first, since it decides whether a beginner stays. Two edits:

- Are the courses live or recorded? **Mostly recorded. You study the lessons in your own time, and the number of weeks shown is a suggested pace. Some courses also include live sessions with Rajesh. Each course page says which.** (No course is fully live today.)
- Will I get stock tips or buy and sell calls? Add at the end: **The market chart on the Home page is there to explore. It is not a list of what Rajesh buys.** Add this only while that chart is on.

Held until the owner and lawyer answer: "Is Rajesh registered with SEBI?" It is the question a careful visitor will ask. Do not publish it unanswered.

### Market hours

| Item | Use |
|---|---|
| India | Mumbai opens at 9:15 am. / **Regular hours of NSE and BSE, the main Indian stock exchanges. All times here are Indian time.** |
| US | New York opens at {8 pm}. / **Regular hours of NYSE and Nasdaq, the main US stock exchanges. New York changes its clocks and India does not, so this moves by an hour twice a year.** |
| One line under both | **These are market hours, not class hours. Most lessons are recorded, so study when it suits you. Exchange holidays are not shown.** |
| Weekend | Both markets are closed today. These are the **usual** hours for Monday. |

The line under both matters: without it, the section suggests that a student must be free at 8 pm.

### Close and footer

Keep "Not sure where to start?", its lead, its button and the three paths. They lead to: beginner filter, intermediate filter, US filter. A path with no matching course is not shown.

Footer: tagline and risk note are `DB`, keep both. Links: "About", "Experience and certificates" (see the rule above), **"Rajesh's week"** instead of "Weekly timetable", "Ask a question". Never shorten or hide the risk note on a phone.

### Loader

No words, no percentage, hidden from screen readers. Candle heights stay mixed, with no climb from left to right, so it never looks like a rising market.

## 3. About

| Item | Copy | Where |
|---|---|---|
| Browser title | About Rajesh | UI |
| Description | Rajesh's story, experience and method, and when students can reach him live. | UI |
| Heading | **Two markets. One rule.** If blank: "About Rajesh" | DB, new optional field |
| Opening | Before I buy a share, I decide the price at which I will admit I was wrong... | DB, first paragraph of `story` |
| Byline | Rajesh, trader and teacher | Name from DB, rest UI |
| Story | Keep | DB |
| Links on the page | **His story / Experience and certificates / How he decides / His week** | UI |

No lead under the heading. The heading asks "which rule?" and his own words answer it at once.

**Experience and certificates**

- Heading: "I have traded Indian and US stocks for {12 years}." Number from `DB`. If blank: "Experience and certificates".
- Markets: two short texts, `DB`, keep.
- With documents: "Where there is a paper behind an entry, you can open it here." Links: Open the document (PDF) / Check with the issuer / Ask Rajesh for a copy. Label: You can check this.
- Empty box: **Not published yet.** Rajesh's history and papers will go here. Nothing in this box is a qualification. Items: Career history / Teaching history / Registration / Certificate / Education / Documents, each "to be added".
- Note: "Trading results are not shown. Past results say little about what you would make or lose." Keep.

**How he decides**

Heading **How he decides** replaces "How he trades", so it reads as thinking and not as calls. The four points are `DB`; only the first title changes, to "Decide the loss first".

**His week**

| State | Copy |
|---|---|
| Real live hours set | Heading: When you can reach Rajesh live. Next live session: {Tuesday, 7:30 pm}. Every week: {list}. |
| Only example hours | Heading: **Rajesh's week**. "Live hours are not set yet. The week below shows example hours only. Ask a question and Rajesh replies by email." The "Example hours" label stays on the drawing |
| Hours but none live | Heading: Rajesh's week. "No live hours are listed. Ask a question and Rajesh replies by email." |
| No hours | Heading: Market hours in India time. "Rajesh's own hours are not published yet. Ask a question and he replies by email." |
| Beside it | Live sessions are for students on a course that includes them. Not a student yet? Ask a question |
| Day with nothing | No hours listed for {Sunday} / Indian and US markets are closed on {Sunday} |
| Footnote | Regular session hours, Monday to Friday. Exchange holidays and special sessions are not shown. All times are Indian time (IST). |
| Expander | Read the whole week as text |

Session and activity names are `DB`. The New York clock sentence stays as it is.

**Vision, mission:** headings UI, text `DB`, no change.

**Next step (new):** today the page ends without one. Heading: **Learn the rule on a chart.** Text: "Every course lists its lessons and price, so you can read before you ask." Button: See the courses. Link: Ask a question.

## 4. Courses

| Item | Copy |
|---|---|
| Browser title | Courses |
| Heading | **Start with what you know** |
| Lead and description | **Every course shows its lessons, its price and what to know before you start. If you have never placed an order, choose Beginner.** |
| Market | All / India / US |
| Level | All / Beginner / Intermediate |
| Note when a filter is on | **Courses for both markets or all levels are included.** |
| Count | {3} courses |
| Clear | Clear filters |
| Pace heading | How many hours a week do you have? |
| Pace choices | Suggested / {2} hours and so on |
| Pace note | Weeks count lesson time only. Practice on your own charts takes longer. |
| Live courses | Live sessions keep their own times |
| Fact labels | How you study / Level and market / Before you start |
| Announced after filtering | {2} courses |

Course name, summary, prerequisites, price, length and lessons are `DB`.

- **No match:** "No course fits both choices." Text: "Try another level, or ask Rajesh where to start." Button: Clear filters. Link: Ask a question.
- **No courses:** "No courses are open right now." Text: "Ask Rajesh what he plans to teach next." Button: Ask a question.
- **End of page (new):** Heading: **Still not sure?** Text: "Tell Rajesh what you already know. He can suggest where to start, or tell you that a course is not for you." Button: Ask Rajesh a question. Risk note below it.
- **Loading:** none. The page is static and filters work at once.

Do not mark a course "popular", "best value" or "recommended", and do not cross out a price.

## 5. Course page

| Item | Copy | Where |
|---|---|---|
| Back link | All courses | UI |
| Title, description | No change | DB |
| Price | {₹4,999} for the full course | DB + UI |
| Button | Ask about this course | UI |
| Under the button | You pay nothing on this site. | UI |
| Facts | Suggested pace: {4 weeks, about 1 h 15 min a week} / How you study / Level / Market | DB values |
| Section 2 | **Is this course for you?** Groups: It suits you if / **It does not suit you if** / Before you start | Lists DB |
| Section 3 | **What you will learn to do** replaces "What you will be able to do", which promises a result | List DB |
| Section 4 | {19} lessons, {4 h 51 min}. Text: "Each bar is one lesson, and its height is its length. Choose a week to read its lessons." | Counts calculated |
| Week controls | Open all weeks / Close all weeks | UI |
| Lesson kinds | Video / Reading / Exercise / Live. For live: "Rajesh confirms the date by email" | Kind DB |
| Caution | Check first: {note} | DB |
| Section 5 | How you study | Text DB |
| Section 6 | Questions about this course | DB |
| Section 7 | Ask about this course | UI |
| Risk note | Beside the price and again beside the form, always visible | DB |

- **Syllabus not ready:** "The lesson list is being prepared. Ask Rajesh for the outline."
- **Unpublished course:** the 404 page.
- No change to course descriptions, lists, lessons or cautions. They hold up well: plain, and honest about who should not join.
- The Home bars and this page must show the same totals.

## 6. Contact and the form

| Item | Copy |
|---|---|
| Browser title, heading | Ask Rajesh a question |
| Lead | **Write at any hour. Tell Rajesh what you already know and what confuses you. He replies by email.** |
| Description | Tell Rajesh what you already know and what confuses you. He replies by email. |
| Step 1 | You send this form. It is not an order, and you pay nothing here. |
| Step 2 | Rajesh reads it and replies by email. He answers your question and explains how to join, how to pay and how you get the lessons. |
| Step 3 | You decide. If the course does not suit you, do nothing. |
| Other ways | Email and phone from `DB`, shown only when set |

On the course page the heading is "Ask about this course" and the same steps follow. Do not promise a reply time until the owner sets one.

**Fields**

| Field | Label | Help | Error |
|---|---|---|---|
| Name | Your name | none | Enter your name, at least 2 characters. |
| Email | Email | Rajesh replies here. | Enter an email address like name@example.com. |
| Phone | Phone (optional) | **You can leave this blank. Include the country code if you are outside India.** | **Enter 7 to 15 digits, or leave this blank.** |
| Course | Course, first choice "I'm not sure yet" | none | Choose a course from the list. |
| Message | Your question (optional) | **Say what you already know and what confuses you. Please do not send your PAN, bank or account details. Rajesh cannot tell you what to buy or sell.** | Shorten this to 2,000 characters. Counter: {1,850} of 2,000 characters |
| Consent | I agree that EduFex may store these details and use them to answer my message. *(needs legal review)* | Link: Read the privacy policy | Tick the box so EduFex can keep your details and reply. |

Help stays visible; never put it in a placeholder.

**States.** One word from start to end: "message". The button, the result and the errors now match.

| State | Copy |
|---|---|
| Button | **Send message** |
| Sending | **Sending message** |
| Sent | **Message sent.** Rajesh will reply to the email address you gave. If you do not see his reply, check your spam folder. Link: Back to courses |
| Fields wrong | **Fix {2} things to send your message**, then links to each field |
| Too many | **Too many messages came from your network.** Wait {10 minutes}, then send again. Your answers are still here. |
| Failed | **Your message was not sent.** Check your connection and try again. Your answers are still here. If `DB` has an address: "Or write to {email}." |
| No JavaScript | Sending this form needs JavaScript. Turn it on in your browser, then load the page again. |

Home and course buttons keep "Ask", because they open a page and do not send anything. Browser tests that look for "Send enquiry" or "Enquiry sent" need the new words.

## 7. Error pages and legal pages

**404.** Browser title and heading: **This page is missing.** Text: "The address may be wrong, or the page may have moved." Button: See the courses. Link: Go to the home page. Caption on the drawing: **"Mumbai has closed and New York has not opened. Neither regular session is running."** The caption explains the drawing; the page works without it. Draw the gap from the same New York calculation as Home, not as fixed hours.

**Error.** Browser title and heading: **This page did not load.** Text: "The problem may be your connection or this site. Try again in a moment." Button: Try again. Link: Go to the home page. If it fails again, the words stay the same.

**Legal pages.** Headings: Disclaimer, Privacy, Terms, Refunds. First box on each: "Draft text. Needs legal review before this site goes live." Blanks in brackets stay visible.

The disclaimer also needs this once the market chart can be on *(needs legal review)*:

> **The market chart**
> The Home page can show a price chart supplied by TradingView. It opens on the first company in an alphabetical list, and you can choose another. The list is not a recommendation. Prices are delayed and may be wrong. Do not use them to make a trading decision.

## 8. Privacy wording for TradingView (needs legal review)

Draft for a lawyer. Not legal advice. Add it after "Your network address", with the anchor `market-chart`. It is true with the chart on or off.

> ### The market chart on the Home page
>
> The Home page can show a price chart from TradingView, a separate company. When the chart is on, your browser gets it directly from TradingView. This starts when you open the Home page, before you choose a company.
>
> TradingView then receives:
>
> - your IP address
> - the address of the page you are on
> - the company shown on the chart, including any you choose
> - details that browsers send with every request, such as your browser type
>
> TradingView decides how it uses these details. Its [privacy policy](https://www.tradingview.com/privacy-policy/) explains this. Your details may be handled outside India. [Countries, and TradingView's role under Indian law: lawyer to confirm.]
>
> We do not receive or keep a record of the company you choose. We do not send TradingView anything you write in the enquiry form.
>
> When the chart is off, or your browser blocks it, the page shows a practice chart with invented prices.

Replace the cookies section:

> ### Cookies and storage in your browser
>
> This site sets no advertising or tracking cookies. It may remember in your browser that you closed the announcement or have seen the opening animation. That note stays on your device.
>
> TradingView's chart may set its own cookies or store data in your browser. [List what it stores, after testing the live site. Lawyer to say whether consent is needed first.]

For the team:

- The site sends only its domain to other sites (`strict-origin-when-cross-origin`). Today that is the whole Home address without choices. The wording above covers either case.
- `LegalPage` supports only internal links, so the link to TradingView's policy needs a small change. Check the address on the day.
- If the lawyer wants consent first, start with the practice chart and a button, **"Show the market chart"**, with "This connects your browser to TradingView." The first screen already works that way, so nothing is redesigned.
- Update "What we collect" only if the form changes. The new wording there can keep "enquiry".

## 9. Database changes to request

| Field | Change |
|---|---|
| New `hero_headline`, text | "Mumbai by day." and "New York by night." on two lines. First line is the Indian market, second the US |
| `headline` | No change. It now leads the practice trade; rename its admin label to "Practice trade heading" |
| New `about_heading`, text, optional | "Two markets. One rule." |
| `short_bio` | New text, section 2 |
| `approach[0].title` | "Decide the loss first" |
| `class_steps[1].body` | New text, section 2 |
| FAQ `recorded-or-live` | New answer; move `need-experience` to first |

Already in the seed: the announcement and `market_chart_enabled`, off by default. The new privacy, disclaimer and form texts stay in the web app with the other fixed texts.

## 10. Compliance pass

| Check | Result |
|---|---|
| Recommendation | "Buy ₹412", "You plan to buy... tomorrow" and "Shares you can buy" reworded. Company list is alphabetical, opens on its first name and says it is not his picks |
| Profit promise | Winning US trade removed from the first screen. It shows no money gained. "Able to do" became "learn to do" |
| Urgency | None: no seats left, offers, countdowns or "join now". Market hours say they are not class hours |
| Live prices | Data age stated beside the chart. US overnight price still to check |
| Invented proof | None. Links to credentials hide until real ones exist |
| Risk note | Footer on every page; beside the price and the form on course pages |
| Placeholders | Photo, hours and empty slots keep visible labels, including in screenshots |

Risks that words cannot remove:

1. **Charts of real companies on a teacher's site.** "Not a recommendation" does not settle the SEBI question. Keep the chart off until the lawyer answers.
2. **The real chart sits above a lesson on buying.** Keep Rajesh's section between them, and never use a real company in the practice trade.
3. **"New York by night" implies that he trades US stocks at night.** True only if the owner confirms it.

## 11. Only the owner can answer

1. Does Rajesh trade both markets now, with US trades in the Indian evening, and is 12 years right for **both**? The page says "I have traded Indian and US stocks for 12 years."
2. Is he registered with SEBI in any role? The lawyer must approve the words.
3. Does he accept every sentence written as "I", especially the opening quote and the four rules?
4. How soon does he reply, and will he ever phone a person who leaves a number? If never, remove the phone field.
5. Will he tell someone that a course is not for them? The Courses page now says so.
6. Are live hours, live sessions and prices real? All are placeholders.
7. Are "Tilvara Textiles" and "Quilmere Tools" free of any real company with that name?
