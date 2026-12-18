# Design, version 2

The single source of truth for how the site looks and behaves. It replaces version 1, which is in git history.

| Question | Answer is in |
|---|---|
| What words go here? | `docs/redesign/copy-v2.md` |
| How does it move? | `docs/redesign/v2-motion.md` |
| What data is there? | `docs/api.md`; placeholder text is in `apps/api/app/seed` |
| What exactly does it look like? | The prototypes below. If this file and a prototype differ, this file wins; tell ui-ux-engineer |

| Page | Prototype in `docs/redesign` | Screenshots |
|---|---|---|
| Home (approved by the owner) | `home-v2.html`, with `?market=india\|us`, `?chart=off`, `?loader=on\|off` | `v2-*.png` |
| About | `page-about.html` | `page-about-*.png` |
| Courses | `page-courses.html`, with `?market=`, `?level=`, `?hours=`, `?nomatch` | `page-courses*-*.png` |
| Course | `page-course.html` (both markets), `page-course-india.html`, `page-course-us.html` | `page-course*-*.png` |
| Contact | `page-contact.html`, with `?state=errors\|sending\|sent\|limited\|failed` | `page-contact*-*.png` |
| Legal, 404, error | `page-legal.html`, `page-404.html`, `page-error.html` | same names |

The prototypes were looked at and checked at 1440 and 390. The owner has approved Home only. Inner pages are the UI/UX engineer's proposal.

## 1. Idea

Rajesh trades two markets that sit on either side of the Indian day. **Day is turmeric and white. Night is ink.** The site is built from two things: those two grounds, and the trader's own drawings (candles, a stop-loss line, bars for length, a cover over days not yet seen).

Boldness is spent on flat ground to the window edges and very large type. Everything else stays quiet: no shadows on cards, no gradients, no glass except the header, no icons as decoration, no numbered labels above headings, no card grids.

## 2. The market rule

One rule: **ground shows which market the content is about. It is never decoration.**

| Where | Day or night comes from |
|---|---|
| Home, first screen | The visitor: India from 06:00 to 19:00 Indian time, US otherwise, then their choice. Nothing else on Home changes with it |
| About | Fixed. It starts as day and ends as night |
| Courses, head | The market filter. India: day. US: night. All: day on the left, night on the right |
| Courses, each course | That course's `market`, whatever the filter says |
| Course page, head and the panel beside the form | That course's `market` |
| Contact, legal, 404, error | Header is day |

- `both` is always day on the left and night on the right. On a phone, day above night.
- On inner pages never use the clock. Two visitors at different hours see the same page, so it can be static.
- The header and announcement follow the head: night only when the head is all night (a US course, or Courses filtered to US).
- Ground is never the only signal. "India", "US" or "India and US" is always written as well.
- Sections below the head use the fixed grounds in this file. They do not change with the market.

In code a panel gets `class="day"` or `data-market="us"`, and every colour inside comes from the role tokens. **A white control on a night page needs `class="day"` on its own container,** otherwise its selected state disappears. This was a real bug in the prototype.

## 3. Tokens

Put these in the one token file. Components use roles, not raw colours.

| Raw | Value | | Raw | Value |
|---|---|---|---|---|
| turmeric | `#F7B718` | | white | `#FFFFFF` |
| turmeric-press | `#E2A30A` | | mute | `#6A5A5F` |
| turmeric-ink | `#5C3416` | | line | `#E3DCDE` |
| turmeric-dim | `#8A5A16` | | edge | `#8B7B80` |
| ink | `#2A0F18` | | ink-soft | `#CFC0C4` |
| ink-deep | `#1C0910` | | ink-line | `#5B3A45` |
| ink-up | `#3F1F2A` | | night-line | `#42222D` |

| Role | Day | Night |
|---|---|---|
| `--sky` / `--sky-t` / `--sky-2`: coloured ground, text, second text | turmeric / ink / turmeric-ink | ink / white / ink-soft |
| `--off`: the quiet half of the Home headline | turmeric-dim | edge |
| `--gr` / `--gr-t` / `--gr-2`: chart or page ground, text, second text | white / ink / mute | ink-deep / white / ink-soft |
| `--gr-line` / `--gr-edge`: dividers, control borders | line / edge | night-line / edge |
| `--btn` / `--btn-h` / `--btn-t`: main button, hover, text | ink / ink-up / white | turmeric / turmeric-press / ink |
| `--bar`: announcement | ink | ink-deep |
| `--focus` | ink | turmeric |
| `--glass`: header | `rgb(247 183 24 / .9)` | `rgb(42 15 24 / .88)` |

**Contrast** (measured): ink on turmeric 9.95, ink on white 17.79, turmeric on ink-deep 10.71, turmeric-ink on turmeric 5.99, mute on white 6.48, ink-soft on ink 10.16, edge on white 4.00, edge on ink 4.44, turmeric-dim on turmeric 3.30. The last one is for text of 24 px bold or more and for graphics only.

**No green and no red anywhere in our own work.** Our candles are hollow when the close is up and filled when it is down. Only TradingView's own chart has green and red, because its colours cannot be set.

**One marigold mark per screen** now means: on white and on ink, turmeric marks only the thing to look at (the risk box, the stop-loss, a live session, the main button). Turmeric as ground does not count.

## 4. Type

| | Font | Use |
|---|---|---|
| Display | Anek Latin, width 90, weight 800, `assets/v2-display.woff2`, 15.8 KB | Headings, prices, large numbers, names |
| Body | `assets/body.woff2`, 400 to 700 | Everything else |

Two weights of Body: 400 and 600. Sentence case. Numbers use `tabular-nums`. Preload both files in production, and give each a size-adjusted fallback so the headline does not rewrap when the font arrives.

| Style | Size | Line | Tracking |
|---|---|---|---|
| Home h1 | `min(13vw, 3.6rem)`; from 64rem `min(8.9vw, 17svh, 8.25rem, (100vw - 32.5rem) / 6.95)`, so each sentence keeps to one line | .9 / .86 | -.035em |
| Inner h1, About | `clamp(3rem, 1.1rem + 7.4vw, 8rem)` | .88 | -.035em |
| Inner h1, Courses | as About; from 64rem `clamp(4.5rem, 7vw, 7.25rem)` | .88 | -.035em |
| Inner h1, course, contact | `clamp(3rem, 1.4rem + 5.6vw, 6.75rem)` | .88 | -.035em |
| h2 | `clamp(2.5rem, 1.2rem + 4.6vw, 5.25rem)` | .92 | -.03em |
| Quote | `clamp(2rem, 1.2rem + 3.1vw, 4rem)` | .98 | -.03em |
| h3 | 1.75rem | 1.05 | -.02em |
| Lead | 1.1875rem | 1.5 | 0 |
| Body | 1.0625rem | 1.6 | 0 |
| Small | .875rem | 1.5 | 0 |

Headings use `text-wrap: balance`, paragraphs `pretty`. Text runs at most 38em.

## 5. Space and shape

- Breakpoints: 48rem and 64rem. Gutter 1.25rem, 2.5rem from 48rem, 4rem from 75rem. Content at most 82rem wide; grounds and drawings run to the window edges.
- Section padding: 5rem, 8rem from 64rem.
- Two columns: 5 and 7 parts with a 6rem gap for "heading beside list". The head panels split at 58%.
- Corners: controls 6px, the practice trade window 14px, the dialog 12px. Grounds, bars, candles and panels are square.
- No shadows. Dividers are 1px; a divider that starts a section or a course is 1.5px ink.

## 6. Shared parts

**Announcement.** `--bar` ground, one line, close button 44 × 44. Hidden when `announcement` is null. Closing it is remembered in this browser.

**Header.** Sticky, 4rem, `--glass` with `blur(16px)`. Logo, Courses, About, "Ask a question" ("Ask" on phones, with the full accessible name). Current page has a 3px underline and `aria-current="page"`; on a course page "Courses" has the same underline with `aria-current="true"`; the button has only `aria-current`. With `prefers-reduced-transparency` the ground is solid. At text zoomed past 200% it stops being sticky.

**Buttons.** Main: `--btn`, 3rem high, 6px corners, weight 600. Second action: an underlined text link, 2.75rem high. One main button per group.

**Segmented control.** Radio buttons in a 1.5px `--gr-edge` frame, 2.75rem high. Selected: `--gr-t` ground, `--gr` text. Hover: underline.

**Question row.** Native `<details>`. Plus turns to minus. The first one is open.

**Footer.** Always ink. Logo, tagline, Courses, Rajesh, Legal, the full risk note, copyright. Group names are `h2` styled small, so the heading order is right on every page. "Experience and certificates" appears only when a real entry exists.

**Placeholders.** Photo: white label "Placeholder photo" on the picture. Hours: ink tag "Example hours". Records: dashed `edge` border with faint diagonal lines, the same lines as the cover in the practice trade, meaning "not shown yet".

**Photo.** Greyscale, multiplied onto turmeric, 4:5, `object-position: 50% 20%`. No photo: the turmeric plate alone with "Photo of Rajesh goes here".

**Focus.** 3px outline, 3px away, in `--focus`. Containers that receive focus from script have no outline.

**Targets.** At least 44 × 44, text links in running text excepted.

**shadcn.** None of its parts are used. The controls here are native (`radio`, `range`, `details`, `dialog`, `select`), already keyboard and screen reader ready, and need no library. The company list is the only complex part: a native `<dialog>` with one combobox and listbox, about 40 lines. Adding shadcn's command menu and dialog for it would bring Radix and a second set of tokens for one control. Reconsider if a second searchable list appears.

## 7. Home

Order: first screen, Rajesh, practice trade, how a course works, courses, questions, market hours, close, footer.

| Section | Ground | Idea |
|---|---|---|
| First screen | Market | The two-line headline; the line for the market shown is full strength, the other is `--off`. Chart below, to the window edge |
| Rajesh | White | His own words at 4rem, beside his picture |
| Practice trade | Ink | Set the stop-loss, see the size, uncover the result |
| How a course works | White | **One price line runs through all four steps** |
| Courses | Turmeric | Every lesson a bar, as tall as it is long |
| Questions | White | |
| Market hours | Day half and night half | When each market opens, on one 24-hour rail |
| Close | Ink | Three ways in, then "Ask" |

**The chart.** `market_chart_source` (off, tradingview, own) decides; see `docs/modules/market-chart/README.md`, and the server writes the right controls. Never swap them by script after the first paint; that cost 0.31 layout shift in the prototype.

| State | What shows |
|---|---|
| Off | Practice chart and its note. No company button. Nothing is requested from TradingView |
| Waiting | Three candle outlines drawn once, "Loading the {company} chart from TradingView" |
| Ready | The chart, 250 fade. It does not react until "Move the chart" or a tap, so the page scrolls over it |
| Moving | 3px turmeric line on top, button reads "Done". Leaving with a mouse ends it |
| Failed | Practice chart, reason, "Try the market chart again". Failed means no answer in 15 s, or an answer but no prices in the next 8 s (longer on a slow line, 30 s in all). Trying again moves focus to the company button |

- One iframe at a time, created after the `load` event and after the loader has gone. TradingView's attribution stays visible. Prices are never called live.
- Company list: dialog, 44 names in alphabetical order, search, arrow keys, Enter, Esc. Full height sheet on phones.
- Note: "End-of-day prices. An example, not a recommendation. Chart by TradingView." For the US it starts "Delayed about 15 minutes."
- Below 48rem the button shows "Move" and is named "Move the chart", and the note leaves out "What TradingView receives", which the company list also has. The note is then three lines and the chart starts at 536 px at 390. From 48 to 64rem the note has its own row.
- On the first screen the US practice chart shows a buying price and a stop-loss only, never a winning exit.

**Our own chart (`own`).** Same desk, same Move/Done, same fallback. It must look like the practice chart's sibling, not a trading terminal.

| State | What shows |
|---|---|
| Waiting | Three candle outlines, "Loading the {company} chart" (no "from TradingView") |
| Ready | Our candles, 250 fade (none with reduced motion). Move is enabled |
| Moving | As above: 3px turmeric line on top, "Done" |
| Empty (listed company, no prices) | Practice chart and "No prices loaded yet for {company}. This is a practice chart: …". Company button stays so another can be chosen. **Move is hidden, not disabled**, and the note takes its place |
| Failed | As for TradingView: practice chart, reason, "Try the market chart again" |

- Candles: up hollow (ground fill, ink outline), down filled ink, 1px ink wicks. Never red or green.
- Grid: horizontal lines only, in `--rule`. No vertical lines; the practice chart has none and the time labels are enough.
- Price labels: whole numbers when the visible range is over 20 (`maximumFractionDigits: 0` for the axis, two decimals in the crosshair label). No currency sign on the axis, as on the practice chart; the currency is in the chart's name for screen readers ("Asian Paints, daily prices in rupees to 24 April 2026").
- Volume: one single-colour histogram in `--gr-2` at 35% opacity, bottom 18% of the plot, as on the practice chart. Not coloured by up or down.
- Plot starts at the page margin like the practice chart (the `.plot` offset already does this from 48rem); below 48rem it may run to the window edge.
- Caption from 48rem: "End-of-day prices to {date}, at least 31 days old. An example, not a recommendation. Source: {source}. Drawn with TradingView Lightweight Charts."
- Caption below 48rem: "Daily prices to {d Mon yyyy}, at least 31 days old. Not a recommendation. Source: {source}. Chart: TradingView." with "TradingView" linked to tradingview.com (the library's attribution). Three lines at 390, four at 320, so the chart starts near 536 at 390 as with TradingView. `strategist` to confirm the wording.

**First screen with the chart off.** This is how the site launches, so it is the main version, not an error.

| | 1440 × 900 | 390 × 844 |
|---|---|---|
| Announcement, header | 2.75rem, 4rem | Same |
| Sky | Headline left, introduction and both actions right, aligned at the bottom | Headline, introduction, actions |
| Control row | India and US switch left, note right | Switch left, note beside it on three lines |
| Chart | 68 candles, axis at the right gutter, volume below, at least 24rem high, fills the window | Last 36 candles, at least 19rem |

The switch changes ground, headline emphasis and practice chart. Marks: "Buying price ₹412" dashed, "Stop-loss ₹402" 3px, and for India a turmeric square where it was reached. The US buying price label sits under its line, right-aligned inside the plot, because that line ends near the axis (on phones it moves 2.25rem to the right). The India label follows its line; below 64rem it stands above, starting 2rem before the line ends (3rem below 22rem).

**Practice trade.** Shares = the smaller of `floor(limit / (entry − stop))` and `floor(account / entry)`. The box is as tall as the distance and as wide as the number of shares. Under it, "{n} shares, {amount} at risk" is one line, except from 64 to 90rem, where it is two lines, 6.5rem wide, so it never runs under the price tags. Every result text is in `copy-v2.md`, including the row for a stop-loss that made no difference. The chart is `aria-hidden`; the slider, the figures and the result text carry everything.

**How a course works.** This replaces the four equal columns.

- From 64rem: one line of 84 invented candles crosses the window, 24rem high. Step 1 sits under finished days. Step 2 sits under the turmeric cover, with the stop-loss line running into it. Step 3 sits where the cover ends and the price has touched the stop-loss. Step 4 sits under a circled day with a question mark. Each step hangs from the line by a 1.5px leader, at the height the price leaves free.
- Left edge of each step: 0, 31, 57.1 and 79.8%. Widths: 23.8, 23.8, 20.2 and 20.2%. The cover ends at 79% of the drawing so it never runs under text.
- Below 64rem: each step has its own 10rem slice of the same line above it, fitted to that slice's price range.
- The drawing shows four steps. With another number in `class_steps`, use the phone layout at every width and draw a plain slice for the extra ones.

**Courses on Home.** Width of a course's bars follows its weeks. Selected course in ink, others in turmeric-dim. Market foundations is selected for everyone.

## 8. About: two markets, one rule

| # | Section | Ground | Notes |
|---|---|---|---|
| 1 | h1 on two lines | Turmeric | `about_heading`, fallback "About Rajesh" on one line |
| 2 | The rule, drawn | White half, ink-deep half | Below |
| 3 | His words and story | White | Photo left, sticky. First paragraph as the quote, the rest as body. Links to the parts of the page |
| 4 | "I have traded ... for 12 years." | White | Markets left, records right |
| 5 | How he decides | Turmeric | Four rows: rule at up to 3.5rem, explanation beside it. Not cards and not numbered |
| 6 | Rajesh's week | Turmeric until 6 pm, ink after | Below |
| 7 | Vision, mission | Ink | Vision large, mission as text |
| 8 | Next step | Ink | One button, one link |

**The rule, drawn.** 24rem high, 17rem below 64rem. India on the left, US on the right, different prices. One 3px line crosses both at the same height (72%): ink by day, turmeric by night. Each chart ends at the candle that touches it, with a square mark. Both end in a loss on purpose. The line is labelled "Where I will admit I was wrong". The drawing is `aria-hidden`; the quote below says the same.

**Records**

| Data | Shows |
|---|---|
| Only placeholders | "Not published yet" box with six lines, each "to be added" |
| Some real entries | Real entries as rows: title, issuer, years, then "Open the document (PDF)" or "Check with the issuer". Missing kinds stay in the box |
| All real | No box |

**Rajesh's week.** 6 am to 3 am, one row a day, 2.5rem high. The ground itself changes from day to night at 6 pm. Market sessions are a darker band behind Monday to Friday.

| Kind | By day | By night |
|---|---|---|
| Trading | Solid ink | Solid white |
| Preparation, review | 1.5px outline | 1.5px outline |
| Live class, live questions | Solid turmeric with a 4px ink frame | Solid turmeric |

- Words inside blocks from 48rem. Below that, the key and "Read the whole week as text" carry them.
- New York's band is calculated for the current week from `America/New_York`.
- The text version lists every block by day and is always in the page. All five states (real, example, none live, none at all, empty day) have words in `copy-v2.md`.
- If a block starts between 3 am and 6 am, move the start of the axis to that hour.

## 9. Courses: choose your market

- **Head:** two panels, h1 left, lead right, following the market filter. The ground changes by the opacity of a night layer, 300.
- **Filter bar:** white, 1.5px ink line below. Market, Level, "How many hours a week do you have?", count, "Clear filters". Not sticky. Without JavaScript it is not shown and all courses are.
- The choice is in the address (`?market=us&level=beginner&hours=2`), written with `replaceState`.
- **Each course is a band across the window,** two panels: name, summary, price and button on the left; time and facts on the right.

| Filter or course | Left | Right |
|---|---|---|
| India | Turmeric | White |
| India and US | Turmeric | Ink-deep |
| US | Ink | Ink-deep |

**Time drawing.** Eleven slots, one a week, 8rem high, the full height is 4 hours. Suggested pace shows each week's real minutes. With a number of hours chosen, the weeks become `ceil(total / hours)` blocks of that height and the last one is what is left. The area stays the same: fewer hours, more weeks. Blocks change by `scaleY`, 250. A course longer than 11 weeks at the chosen pace ends with "and {n} more weeks".

| State | Shows |
|---|---|
| Filter on | "Courses for both markets or all levels are included." |
| Hours chosen | "Weeks count lesson time only. Practice on your own charts takes longer." Courses with live sessions say they keep their own times |
| No match | "No course fits both choices." with Clear filters. Not reachable with today's four courses |
| No courses | "No courses are open right now." No filter bar |

End of page: "Still not sure?" on white, then the risk note.

## 10. Course page: it has a time of day

| # | Section | Ground |
|---|---|---|
| 1 | Name and description / price, button, facts, risk note | The course's market, two panels as in section 9 |
| 2 | Is this course for you? | White; "It does not suit you if" is an ink panel of equal size |
| 3 | What you will learn to do | White, heading left, list in Display right |
| 4 | All lessons | Ink |
| 5 | How you study | Turmeric |
| 6 | Questions about this course | White |
| 7 | Ask about this course: steps and risk note / form | Market left, white right |

**Lessons.** One bar per lesson, 20rem high, 12.5rem below 64rem. Axis steps: 10 minutes if the longest lesson is 40 or less, 15 up to 75, otherwise 30; the top is the longest lesson rounded up to a step.

| Kind | Bar |
|---|---|
| Video | Solid white |
| Exercise | 1.5px white outline |
| Reading | Outline filled with lines of text |
| Live | Turmeric, with a dot above |

- The text says "Open a week below to read its lessons." Week links stand under their bars, at least 44 high. When a week would be narrower than 44 px they become plain numbers. Hover or focus lights that week and replaces "Busiest week" with the week's totals. Pressing one opens that week below and moves focus to it.
- Weeks are `<details>`, all closed, with "Open all weeks". Kind is written in words on each lesson. Nothing looks like a player.
- A lesson `note` shows as "Check first: ...".
- No lessons yet: no chart, and "The lesson list is being prepared. Ask Rajesh for the outline."
- The drawing is `aria-hidden`; the weeks are its text.
- "Ask about this course" goes to `#ask` on the same page with the course selected. Unpublished course: 404.

## 11. Contact and the form

Head on turmeric. Below it a thin 24-hour band: day half, night half, Mumbai's and New York's sessions, and under both **one white strip, "This form", that never stops.** New York's position is calculated. The band is `aria-hidden`. Its hour labels and bars are both placed from the window edge ("6 am" at 0.75rem), never from the page margin.

Then two panels: "What happens next" with three large numbered steps (a real order) on turmeric, the form on white. On a phone the steps come first. Email and phone from the API follow the steps when they exist.

**Form.** One column, at most 38rem. Label, help, field, error, in that order. Fields 3rem high, 1.5px `edge` border, 6px corners. Help is never a placeholder. `autocomplete` on name, email and phone. Honeypot `website` off-screen, `aria-hidden`, `tabindex="-1"`.

| State | Behaviour |
|---|---|
| Error | Box on top takes focus: "Fix 2 things to send your message", each a link to its field. Field: 2.5px ink border, icon and bold text, `aria-invalid`, `aria-describedby`. First check on send, then as the visitor types |
| Sending | "Sending message", `aria-disabled`, fields read-only, second press ignored |
| Sent | Turmeric box takes focus and replaces the form |
| 429 | Same box as errors, minutes from `Retry-After` rounded up. Answers stay |
| Offline, 500, 10 s | Same box. Answers stay. Adds "Or write to {email}." when there is one |
| Course list failed | Only "I'm not sure yet". The form still works |
| No JavaScript | A box says the form needs it |

Errors never rely on colour. There is no red.

## 12. Legal, 404, error

**Legal.** White, no drawing, no loader. h1 left and sticky from 64rem, text right at 65ch. First a 2px ink box: "Draft text. Needs legal review before this site goes live." Blanks in brackets stay visible. Anchors on every heading, including `#market-chart` on Privacy.

**404: the gap between sessions.** From 64rem three columns at window height: turmeric (29%) with Mumbai's last candles and "3:30 pm", white with the message, ink (24%) with New York's opening time, calculated. On a phone, three rows: 7rem, message, 7rem. Works without JavaScript with "8 pm". Returns status 404.

**Error.** White. A price line starts at the left edge and stops part way, drawn once in 900. Message, "Try again", home link. It may not depend on the API or on any data.

## 13. Every state, in short

- **Reduced motion:** everything finished at once. **No JavaScript:** all content readable; filters, sliders and the company button are absent.
- **Empty section:** does not render; its neighbours keep their grounds. Testimonials do not render until real ones exist.
- **API down while building:** the build fails. **Later:** the last good page stays up.
- **Long text:** names wrap, nothing is cut, except a company name in the chart's button.
- **200% text:** one column, smaller headings, no sideways scroll down to 320.
- **1920 and up:** content stops at 82rem, grounds and drawings continue.
- **Print:** no covers, no loader.

## 14. Motion

In `docs/redesign/v2-motion.md`. Nothing moves that is not listed there or above. The loader belongs to Home, About, Courses, a course and Contact.

## 15. Link preview and icon

1200 × 630 PNG: left half turmeric with ink candles, right half ink with white candles, the Home headline across the top, logo bottom right. No photo, price or result. Under 300 KB. Theme colour `#F7B718` by day, `#2A0F18` by night.

## 16. Do not

- Add a third accent, a gradient, a glow or a card shadow.
- Use a rising line, green candles or a winning trade as decoration.
- Put a real company anywhere but the Home chart.
- Fade sections up on scroll.
- Number things that have no order.
- Repeat the Home headline or chart on another page.

## 17. Known weak points

- TradingView's chart keeps its own colours, logo and badge. On a phone about 310 px of it is on the first screen.
- The stand-in photo is lively. A calm portrait of Rajesh will suit both pages better.
- Two turmeric sections meet on About (how he decides, his week). A 1.5px ink line separates them.
- On a course page the panel beside the form is taller than its text at 1440.
- The Courses page is long on a phone: about 1,000 px a course.
