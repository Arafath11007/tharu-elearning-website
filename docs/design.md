# EduFex design

The source of truth for how the site looks and behaves. `docs/brief.md` wins wherever this file disagrees; its section 11 wins on visuals, and sections 7 and 10 still apply in full. Field names are those of `docs/api.md`. Copy in quotes is final unless marked as seed text.

**The Home page is already built as a static prototype: `docs/redesign/home.html`.** Open it beside this file. Where a Home measurement is missing here, use the prototype's. It is a drawing, not application code: rewrite it with the project's components, tokens and API data. The other pages are specified here and not prototyped.

## 1. Concept: the cover sheet

Rajesh teaches by covering the later days of a chart with a sheet of paper, asking for a plan, then pulling the sheet away. The site does the same thing.

- **The hero is that sheet.** A chart runs across the whole screen. Days 15 to 24 lie under a solid turmeric sheet. The visitor pulls it and sees a trade lose exactly the amount that was planned.
- **The headline stands where the price has not been.** On wide screens, "Know what you can lose before you place the order." sits directly under the stop-loss line, in the empty part of the chart. When the sheet moves, the price falls into the space beside it.
- **Nothing is hidden, only covered.** All 24 candles are in the page from the start. Without JavaScript the sheet is left out and the chart is complete.
- **Sizes are facts.** A course panel is as wide as its weeks. A bar is as tall as its minutes. A filled area is a planned loss. No line or shape is there for decoration.

| Page | What you remember | Comes from |
|---|---|---|
| Home | Pulling the sheet off a losing trade | The teaching method |
| About | "I have traded Indian and US stocks for 12 years", then his week with the live hours lit | `years_trading`, `credentials`, `schedule` |
| Courses | The weeks change as you change your hours | `total_minutes` |
| Course | The course as a wall of bars on ink, one per lesson | `modules[].lessons[]` |
| Contact | What happens after you press send | The process |
| 404 | The sheet covers the missing candle | The error itself |

### Why these colours and letters

Indian account books were long bound in deep red cloth, and turmeric marks the opening of a new one. The ink is that cloth, dark enough to read as black in text. The accent is turmeric. The greys are tinted towards the ink, not towards cream. No large Indian broker or course site was checked against this palette; the strategist's judgement is that it stands apart from the blue, green and purple common in finance.

**Anek Latin** comes from Ek Type in Mumbai and has sister designs for nine other Indian scripts, so a Hindi or Gujarati edition could keep the same voice. Slightly widened and bold, it is sturdy and a little unusual. **Schibsted Grotesk** was drawn for a news publisher and stays clear at 14 px with figures.

## 2. Tokens

Put these in `app/tokens.css` as the Tailwind `@theme`. No other file holds a colour.

| Token | Hex | Use |
|---|---|---|
| `n-0` | `#FFFFFF` | Panels, fields, text on ink |
| `n-50` | `#F6F4F3` | Chart paper, hero ground, page ground of Contact |
| `n-100` | `#ECE9E7` | Page ground, segment track |
| `n-200` | `#DDD8D6` | Hours panel, dividers, chart grid |
| `n-300` | `#C6BFBD` | Idle step line. Decorative only |
| `n-500` | `#857A7B` | Field and control borders, slider tracks, days after the exit, exercise bars |
| `n-700` | `#5D5053` | Secondary text |
| `ink` | `#2A0F18` | Text, filled candles, dark sections, secondary buttons |
| `ink-raised` | `#3F1F2A` | Hover of ink buttons, raised surface on ink |
| `ink-line` | `#5B3A45` | Dividers on ink. Decorative only |
| `ink-soft` | `#CFC0C4` | Secondary text on ink |
| `accent` | `#F5B61E` | See the rule below |
| `accent-press` | `#E0A106` | Hover and pressed accent button |
| `accent-wash` | `#FBE2A4` | Risk band in the chart, error summary |

**The accent has four jobs:** the cover sheet, the one main button of a view, a planned loss, and time that is live with Rajesh. It also fills a course panel under the pointer. It is never text on a light ground, never a link colour, and never the only sign of something.

**There is no red or green anywhere.** Rising candles are hollow, falling candles are filled. Errors use ink, an icon and bold text.

### Contrast

Calculated by script with the WCAG 2 formula, rounded down. Text needs 4.5; controls and meaningful graphics need 3.

| Pair | Ratio | Pair | Ratio |
|---|---|---|---|
| `ink` on `n-0` | 17.79 | `n-700` on `n-0` | 7.67 |
| `ink` on `n-50` | 16.23 | `n-700` on `n-50` | 6.99 |
| `ink` on `n-100` | 14.72 | `n-700` on `n-100` | 6.34 |
| `ink` on `n-200` | 12.60 | `n-700` on `n-200` | 5.43 |
| `ink` on `accent` | 9.82 | `n-500` on `n-0` | 4.14 |
| `ink` on `accent-press` | 7.85 | `n-500` on `n-50` | 3.77 |
| `ink` on `accent-wash` | 13.99 | `n-500` on `n-100` | 3.42 |
| `n-0` on `ink` | 17.79 | `n-500` on `n-200` | **2.93: do not use** |
| `n-0` on `ink-raised` | 14.57 | `ink-soft` on `ink` | 10.16 |
| `accent` on `ink` | 9.82 | `accent` on `n-0` | **1.81: never alone** |

`n-300` on `n-0` is 1.81 and `ink-line` on `ink` is 1.81, so both are decoration. An accent button on a light ground is identified by its ink label, not by its edge.

### Shape, depth and space

- **Only things that move cast a shadow.** That is the cover sheet: `-18px 0 40px -18px rgb(42 15 24 / .35)`. Panels are flat.
- **Radius:** 6 for buttons, fields and handles; 4 for panels; 3 for flags; 0 for the sheet, bands, bars and photo.
- **Spacing:** 4, 8, 12, 16, 24, 32, 40, 56, 80, 112, 128. Section padding: 80 below 64rem, 128 from 64rem (112 for the questions band).
- **Lines:** 1 dividers; 1.5 candles, axes and outlines; 3 stop line, step line and slider track; 3 focus ring.
- **Focus:** 3 px outline, offset 3, `ink` on light and on accent, `accent` on ink. Never removed.
- **Touch targets:** at least 44 × 44.

### Grid and breakpoints

All breakpoints are in `rem`, so enlarged text gets the narrower layout.

| From | Side margin | Layout |
|---|---|---|
| 0 | 20 (16 below 23rem) | One column |
| 48rem | 40 | One column, some pairs |
| 64rem | 40 | 12 columns, 16 gap |
| 75rem | 64 | Full hero and course shelf |
| 86rem | 64 | Wide sizing panel. Content stops at 82rem (1312) |

The hero, teacher section, lesson wall, week and footer run the full window width; their text stays on the content edges. Reading text stops at `65ch`.

## 3. Type

| File | Source | Settings | Size |
|---|---|---|---|
| `display.woff2` | Anek Latin | width 108, weight 700, static | 16.4 KB |
| `body.woff2` | Schibsted Grotesk | weight 400 to 700, variable | 35.3 KB |

**51.7 KB in total,** down from 64. Both contain ₹ and tabular figures (checked in the files), so the separate rupee font goes. The finished files are in `docs/redesign/assets`; copy them to `apps/web/fonts`. Update `build.sh` with these steps and add the two OFL licence texts:

- Sources: `ofl/aneklatin/AnekLatin[wdth,wght].ttf` and `ofl/schibstedgrotesk/SchibstedGrotesk[wght].ttf` in the Google Fonts repository.
- `varLib.instancer` with `wdth=108 wght=700`, and `wght=400:700`. Same character set and features as today's script.

| Style | Below 48rem | From 48rem | From 75rem | Font, tracking |
|---|---|---|---|---|
| Hero h1 | 44/1.0 | 64/1.0 | `clamp(3.75rem, min(5.3vw, 8.8svh), 5.125rem)` | display, -0.03em |
| Page h1, statement | 44/1.0 | 64/1.0 | 80/1.0 | display, -0.03em |
| Section h2 | 36/1.04 | 52/1.04 | 52/1.04 | display, -0.03em |
| Quote | 28/1.18 | 28/1.18 | 44/1.1 | display, -0.03em (-0.02em small) |
| Big figure | 56/1.0 | 56/1.0 | 72, then 84 from 86rem | display, -0.03em, tabular |
| Item h3 | 22/1.2 | 24/1.2 | 24/1.2 | display, -0.015em |
| Question | 20/1.3 | 20/1.3 | 20/1.3 | display, -0.01em |
| Lead | 18/1.6 | 18/1.6 | 18/1.6 | body 400 |
| Body | 16/1.65 | 16/1.65 | 16/1.65 | body 400 |
| UI | 16/1.5 | 16/1.5 | 16/1.5 | body 600 |
| Small | 14/1.5 | 14/1.5 | 14/1.5 | body 400 |

Chart labels are 13 on phones and 14 from 75rem; nothing else is below 14. Sizes are in `rem`. Sentence case. `text-wrap: balance` on headings, `pretty` on text. Tabular figures for prices, times, axes and minutes, not in running text. Amounts use `Intl.NumberFormat('en-IN')`: ₹2,00,000. One formatter writes durations: "45 min", "1 h", "2 h 15 min".

## 4. Shared parts

### Announcement bar

```
| Every syllabus is open to read. See the courses            x |  ink, 44 high
```

- From the profile's announcement: text, link label, link path. **Absent, with no space kept, when the text is blank.** Without a label and path, show the text alone.
- Text 14 (15 from 75rem), link weight 600 and underlined. It scrolls away; only the header sticks. It wraps to two lines when it must.
- Dismiss: 44 × 44 button, accessible name "Dismiss announcement". Store a hash of the text in `localStorage` (`edufex-bar`), so a new announcement shows again. A small inline script in `<head>` hides a dismissed bar before first paint, so nothing jumps. If storage fails, it closes for this visit. Move focus to the logo after dismissing. Hide the button without JavaScript.
- A `region` labelled "Announcement". Never animated, never a countdown.

### Header

```
1440 | [mark] EduFex                              Courses   About   [Ask a question] |  64 high
 390 | [mark] EduFex              Courses  About  [Ask] |
```

- Sticky, `top: 0`, 64 high. `rgb(236 233 231 / .9)` with `backdrop-filter: blur(14px) saturate(1.4)` and a 1 px `rgb(42 15 24 / .12)` lower line. **Solid `n-100`** when `backdrop-filter` is unsupported or `prefers-reduced-transparency` is on.
- **Mark:** a filled candle, its right half covered by a turmeric sheet. Paths are in the prototype. Wordmark: display 22. Use the mark for `icon.svg` too.
- "Ask a question" is the header's one button, filled `ink`, and goes to `/contact`. Contact has no second link. Below 48rem it reads "Ask", with the accessible name "Ask a question".
- Current page: `aria-current="page"` and a 3 px `ink` line under the link. On Contact the button gets `aria-current` and keeps its look.
- No menu button: everything fits at 320, where the mark is hidden and gaps shrink. Below 16rem (text doubled on a phone) the links wrap and the header stops sticking.
- `scroll-padding-top: 5rem` on `html`, so anchors and focused items are not under it. "Skip to content" comes first.

### Buttons, links and controls

| Part | Default | Hover | Pressed | Busy |
|---|---|---|---|---|
| Main button | `accent`, ink label, 48 high, 22 side padding | `accent-press` | Scale 0.97 | Label changes, `aria-disabled="true"` |
| Ink button | `ink`, `n-0` label | `ink-raised` | Scale 0.97 | Same |
| Line button | 1.5 `n-500` border | `ink` border, `n-0` fill | Scale 0.97 | Not used |
| Text link | `ink`, 1 px underline, offset .22em | 2 px underline | Same | Not used |
| Segments | `n-100` track, 4 padding, 44 high options | `n-200` option | Same | Not used |
| Selected segment | `ink` fill, `n-0` label | Same | Same | Not used |
| Range slider | 3 px `n-500` track, 22 × 32 `ink` handle in a 44 high area | Same | Handle scale 1.12 | Not used |
| Text field | `n-0`, 1.5 `n-500` border, 48 high, 14 padding | `ink` border | Same | `n-100` fill, `readonly` |

Focus always adds the ring. One accent button per view. No arrows on labels. Segments are native radio groups in a `<fieldset>` with a legend.

### Which shadcn parts to use

**None are installed.** The site needs an accordion, segments, sliders, a select and a checkbox. Native `<details>`, radios, ranges and `<select>` already do all of that, work without JavaScript and add no weight. There is no dialog, sheet, popover, tabs or toast in this design. If a later feature needs a dialog or a combobox, start from shadcn then. Keep the current `Segments`, `Disclosure`, `FaqList`, `EnquiryForm` and their logic, and restyle them.

### Footer

```
1440 | [mark] EduFex            Courses              Rajesh                       Legal      |
     | Learn to read the...     Market foundations   About                        Disclaimer |
     |                          (from the API)       Experience and certificates  Privacy    |
     |                                               Weekly timetable             Terms      |
     |                                               Ask a question               Refunds    |
     | Trading involves risk...                                                   © 2026     |
```

Ink, columns 5, 3, 3 and 2 parts from 64rem. Below that the brand and the disclaimer take full width and link groups sit two across (one below 16rem). Links are 44 high. The risk disclaimer is body size in `n-0`, not fine print. Contact email and phone join the "Rajesh" group when the API returns them. No newsletter and no social icons.

**Closing call to action.** Above the footer, in the same ink, on every page except Contact and course pages, which end in the form, and the legal pages:

- Left: h2 "Not sure where to start?", lead "Tell Rajesh what you already know and what confuses you. He replies by email.", main button "Ask Rajesh a question".
- Right: three large links that answer the question with existing filters. "I am starting from zero" / "Beginner courses" to `/courses?level=beginner`. "I can already read a chart" / "Intermediate courses" to `/courses?level=intermediate`. "I want to learn about US stocks" / "US market courses" to `/courses?market=us`. Display 24, 32 from 64rem, 1 px `ink-line` above each. Hover: the row moves 12 px right and its title turns `accent`.
- On the Courses page show only the left part.

## 5. Home

Order: hero, Rajesh, try it, courses, questions, close. Grounds alternate: chart paper, ink, stone, white, ink.

### Hero

```
1440 x 900
| bar 44                                                                          |
| header 64                                                                       |
| A losing trade: Tilvara Textiles        Entry ₹412  #=======================    |
| Illustrative example, not a...         |¦|¦|  ---- #  This one loses.           |
|     |¦| |¦| |¦|¦| |¦|¦| |¦|¦| |¦|  risk band |¦|  #  How much it loses was...   |
|                            ===== stop-loss =====  #  [Uncover days 15 to 24]    |
| Know what you                                    [<>]                           |
| can lose before you                               #  Entry       Stop-loss      |
| place the order.                                  #  ₹412        ₹402           |
| I'm Rajesh. I trade...                            #  Shares      Planned loss   |
| [See the courses] [Ask a question]                #  200         ₹2,000         |
|---------------------------------------------------------------------------------|
| [India|US]   Day 9 Stop-loss | Day 10 Entry | Day 15 Exit     note              |  100 high
```

```
390
| Know what you can lose before you...   h1, lead, two buttons
| A losing trade: Tilvara Textiles
| Illustrative example, not a recommendation
| chart, days 1 to 14 |# This one loses.
|                     |# [Uncover days 15 to 24]
|                    [<>]
| [   India   |   US   ]
| Day 9      Day 10    Day 15
| Stop-loss  Entry     Exit
| note, space kept for 4 lines
```

**Layout from 75rem**

- Height `max(47rem, min(100svh - 6.75rem, 54rem))`. The last 100 px is the control strip on `n-0`.
- The h1, lead and buttons come first in the HTML and are placed over the chart's lower left with absolute positioning: 32 above the strip, width of 13.5 slots plus the price gutter. The block ignores the pointer except for its buttons.
- The chart fills the stage. `edge = max(margin, (100vw - 82rem) / 2)`, price gutter 40, plot width = `100vw - 2 × edge - gutter`, slot = plot ÷ 24.
- The sheet starts at slot 14 and runs past the right window edge. Its text fills the 10 covered slots.

**Below 75rem** the text block is in normal flow above the chart. Figure 336 high, 416 from 48rem. The sheet starts under the chart's title. It carries a title and button only; from 48rem also its sentence. The four plan figures show from 75rem, because the note says the same.

**Chart geometry.** SVG with `viewBox="0 0 240 1000"`, `preserveAspectRatio="none"` and `vector-effect: non-scaling-stroke`; 10 units per day, body 5.4 wide, at least 3 high. Labels are HTML placed by percentage. Two SVGs, shown by breakpoint:

| | Wide, top to bottom price | Narrow | Price labels, wide | Narrow |
|---|---|---|---|---|
| India | 424 to 366 | 421 to 383 | 410 at left; 390, 380 at day 15 | 420, 410, 400, 390 |
| US | 188 to 122 | 182 to 160 | 170 at left; 160, 150 at day 15 | 180, 170 |

Both wide scales put the stop-loss at 38% of the height, so the headline fits under it in both examples. Grid lines below the stop start at day 14, never behind the headline. Any new example must keep every price before day 15 above its stop-loss.

**Marks**

- Candles: 1.5 `ink` outline, rising filled `n-50`, falling filled `ink`. Days after the exit use `n-500`, since the trade is over.
- Stop line 3 px solid, from its decision day to the exit. Entry line 1.5 dashed 5 4. Planned exit (US) 1.5 dotted 1.5 4. Risk band `accent-wash` between entry and stop. Exit: an 11 px ink square with an `n-50` border.
- Words on the lines, not numbered circles: "Stop-loss ₹402", "Entry ₹412", weight 600. On narrow charts they end at day 14, so the sheet never cuts them, and they have an `n-50` ground so grid lines do not cross the letters.

**The sheet and its handle**

- The sheet moves with `transform: translateX((day - 14) × slot)`. It starts at day 14 and ends at 24.
- The handle is the thumb of a native `<input type="range" min="14" max="24">`: 44 × 96 (80 on phones), `ink`, with an accent double chevron. Its left side is the sheet's edge, so it never covers a candle. The range spans the covered slots plus 44, with no visible track. `touch-action: pan-y` keeps page scrolling.
- Accessible name "Last day uncovered". `aria-valuetext`: "Day 15 of 24, closed at ₹401.00. Exit." Arrow keys, Home and End are native.
- "Uncover days 15 to 24" moves to day 24. At day 24 set it to `visibility: hidden` so it cannot take focus, and move focus to the range. Pulling left covers the chart again.
- Days 1 to 13 are no longer scrubbed: they hold no decision the visitor can make.

**The strip**

- India and US segments, legend "Example trade". Changing the example returns the sheet to day 14.
- Three step buttons with `aria-pressed`, in the order things happened. Each shows its note. "Exit" also uncovers up to the exit day if needed. The chosen step has an `ink` top line, the others `n-300`.
- Without a chosen step: the day 14 text, or the exit note once the exit is uncovered. The note is a polite live region only after a step press or an example change; while the handle moves, `aria-valuetext` speaks.

**Under the sheet, lower right, from 75rem:** the result, as plain text uncovered by the pull. Below 75rem the exit note says it.

| | India | US |
|---|---|---|
| Title | "A losing trade: Tilvara Textiles" | "A trade that reached its exit: Quilmere Tools" |
| Sheet | "This one loses." / "How much it loses was settled on day 9, before the order was placed." | "This one works." / "The stop-loss still came first. The exit was set on day 11, with the order." |
| Plan | Entry ₹412, Stop-loss ₹402, Shares 200, Planned loss ₹2,000 | Entry $168, Stop-loss $163, Shares 10, Planned loss $50 |
| Day 14 | "Day 14, closed at ₹406.50. The shares were bought at ₹412 and the stop-loss waits at ₹402." | "Day 14, closed at $171.00. The shares were bought at $168. The stop-loss waits at $163 and the planned exit at $178." |
| Stop-loss | "Price turned up near ₹404 twice, so a fall to ₹402 would mean the idea is wrong. The stop-loss goes there, before anything else." | "Price held at $164 three days in a row, so a fall to $163 would mean the idea is wrong. The stop-loss goes there, before anything else." |
| Entry | "200 shares at ₹412. Each share risks ₹10, so the planned loss is at most ₹2,000: 1% of a ₹2,00,000 example account." | "10 shares at $168. Each share risks $5, so the planned loss is at most $50: 1% of a $5,000 example account. The exit is set now too, at $178." |
| Exit | "Price fell to the stop-loss and the shares were sold at ₹402. The trade lost ₹2,000, the amount planned before the order." | "Sold at $178, the price set on day 11. The plan decided this, not a feeling about how far it might go." |
| Result | "₹2,000 lost. The amount planned." / "Held to day 24, the same shares would have lost ₹4,800. The stop-loss and the number of shares were both chosen before buying." | "Sold at $178, the price set on day 11." / "Same method as the losing trade. This one worked and the next may not. One trade proves nothing." |

Directly under the strip, on `n-0`, keep the existing `<details>` "Read this trade as text" with its notes, sums and 24-day table, and the small print: "Synthetic prices. Charges and tax are left out. In a fast market a stop-loss can fill at a worse price than planned, and the loss can be larger." Neither is in the prototype. Add both.

The prices, names and sums in `lib/chart.ts` do not change. Keep their unit tests. The US example never shows money made, a percentage or a multiple. These examples stay in code; they are a drawing with linked numbers.

### Rajesh

Ink, full width. Photo on the left to the window edge, 5 parts of 12; text 7 parts, centred vertically, min height 672. From 48rem to 64rem the split is 2 to 3. On phones the photo is square, above the text.

- A visually hidden h2 "Who is teaching". First paragraph of `story` as the quote. Then a `<dl>`: "Trading for" / "{years_trading} years", "Markets" / joined titles, "First rule" / first `approach` title. A row without data does not render. Hide the first row when years is 0.
- "Read Rajesh's story" to `/about`, "See his experience and certificates" to `/about#record`.

### Try the first thing he teaches

A bento with four panels that each hold something real. h2 as above; lead: "The loss you can accept decides how many shares you buy. Move either number and watch the other change."

```
| sizing, 7 columns, n-0                     | how a course works, 5, ink |
| week 1, 5 columns, n-0     | New York in India time, 7, n-200           |
```

16 gap, 40 padding (24 on phones), one column below 64rem.

**1. Sizing.** Interactive, and the same numbers as the hero.

- Sliders: "What you can lose", ₹1,000 to ₹2,500 in steps of 100, default 2,000. "Stop-loss distance", ₹6 to ₹20 in steps of 1, default 10. Shares = `floor(loss ÷ distance)`, never more than 416, so the position stays inside the example account.
- Big figure: "200 shares". Sentence: "If you can lose ₹2,000 and the stop-loss is ₹10 below your price, the plan allows 200 shares."
- Drawing, 288 high or more (208 on phones): width is shares (0 to 420), height is distance (0 to 20), so the accent area is the planned loss. A dashed 1.5 ink curve joins every size with the same loss, and an ink dot marks the current one. Label "Planned loss" inside, axis names outside. `aria-hidden`; the sentence is an `<output>` that announces politely, 500 ms after the last change. Give each slider an `aria-valuetext` such as "₹2,000".
- Small: "The filled area is the planned loss. Anywhere on the dashed line, the loss is the same. Invented price of ₹412. Charges are left out, and a fast market can fill a stop-loss at a worse price."
- Without JavaScript: the default example, without sliders.

**2. How a course works.** Ink. A small version of the covered chart, then `class_steps` as an `<ol>` with 1 px `ink-line` between. Hovering the panel slides the little sheet away over 400 ms; on touch screens it stays. It is decoration for the text, `aria-hidden` and not a control. The panel does not render when `class_steps` is empty, and the sizing panel then takes 12 columns.

**3. Week 1.** The first course in order and its first module: "Week 1 of {course}", module title, lessons with minutes and a 4 px bar scaled to the longest lesson. Link "Read the whole syllabus" to that course's `#syllabus`. Lessons are text, never links.

**4. New York in India time.** Heading from the date: "New York opens at {8 pm} in India today". On a day the US market is shut: "New York is closed today". Below: the date, "Times are IST.", and one 24-hour line from 6 am with both sessions, NSE and BSE in ink, NYSE and Nasdaq outlined. Below 48rem the sessions take two rows with their text beside them. Small: "Regular session hours, excluding exchange holidays. New York changes its clocks and India does not, so this moves by an hour twice a year." Use the functions in `lib/schedule.ts`. The server renders the hours; the browser corrects the date after load, with no jump in height.

### The course shelf

h2 "Four courses, in the order to take them" (number in words, from the count). Lead: "Each panel is as wide as the course is long. Each bar is a lesson, as tall as its minutes." Below 75rem only the second sentence shows.

- From 75rem: a flex row, `flex: {duration_weeks} 1 0`, 12 gap. Below: full-width panels. If a row would pass 20 weeks, or any panel would be under 200 wide, use the stacked form at every width.
- Panel: `n-0`, radius 4. Bars grouped by week, 208 high (112 stacked), one common scale: the longest lesson across all courses. Video and live are `ink`, exercise and reading `n-500`. The bars are `aria-hidden`.
- First course: filled flag "Start here". `all_levels`: outlined flag "Fits anywhere". Then title, "4 weeks, 4 h 51 min", level, delivery, and price at the bottom.
- The title link covers the panel. Hover: up 6 px and `accent` fill. Pressed: back down. Focus: ring around the panel.
- After: "All four, one after another, take 18 weeks at the suggested pace." and "Compare the courses".

### Questions

White band. h2 "Common questions" in 4 parts, native `<details>` in 8. First one open. Summary at least 56 high with a plus that becomes a minus. Hover underlines the question. The testimonial section goes before this band and renders nothing while the list is empty.

## 6. About

```
1440
| About Rajesh (h1 at item size)                              | photo, to the window   |
| I have traded Indian and US stocks for 12 years. (80)       | edge, 5 of 12, 4:5     |
| story, first paragraph as lead, rest as body                | |Placeholder photo|    |
| [Experience and certificates] [How he trades] [Timetable]   |                        |
|---------------------------------------------------------------------------------------|
| id=record, n-0.  Indian stocks | US stocks, two columns                               |
| real entries: claim, 5 ------------ leader ------------o proof sheet, 5                |
| + - - Not published yet: one dashed box for all empty slots - - +                      |
|---------------------------------------------------------------------------------------|
| How he trades, n-100.   h2 sticky, 4 parts | rules in 8: title 36, body, 1 px between  |
|---------------------------------------------------------------------------------------|
| id=timetable, ink, full width.  When you can reach Rajesh live                         |
| next live time, 80, on an accent sheet        Live sessions are for students...        |
| [Mon|Tue|Wed|Thu|Fri|Sat|Sun]   24-hour line, markets and Rajesh                       |
|---------------------------------------------------------------------------------------|
| Vision, quote size, 7 columns  |  Mission, lead, 5 columns          n-0                |
| closing call to action and footer                                                      |
```

390: photo first (square), h1, statement at 44, story, links. Everything else in one column in the same order. 768: photo and statement side by side, 2 to 3.

- Ground of the first block is `n-50`. The h1 "About Rajesh" uses item size; the statement below it is an h2 at page h1 size. If `years_trading` is 0 the statement is "Experience and certificates".
- The three links are line buttons that jump to their sections.
- "How he trades" comes from `approach`. From 64rem its heading sticks at 96 while the rules pass. It does not render when `approach` is empty.

### The record

Real entries come first. Each is a claim on the left; if there is proof, a 1.5 `ink` line with an 11 px dot joins it to a sheet on the right.

| State | When | Claim | Line and proof |
|---|---|---|---|
| Can be checked | `is_placeholder` false and there is a `document_url`, `verify_url` or `evidence_url` | `title`, ink. Kind, then years or dates. `body` | Solid 1.5 `ink` line ending in a dot on an `n-50` proof sheet, 24 padding: "You can check this" in bold, issuer and number, links |
| Credential without a file | Not a placeholder, no link, from `credentials` | Same | No line or box. Issuer and number, then the link "Ask Rajesh for a copy" to Contact |
| History without a file | Not a placeholder, no link, from `milestones` | Same, across cols 1-8 | Nothing |

Groups, in this order, each with an h3 and only when it has a real entry: Experience (`career`, `teaching`), Registrations (`registration`), Certificates and education (`certificate`, `education`, `membership`), Track record (`record`). When at least one entry can be checked, a line above the groups says "Where there is a paper behind an entry, you can open it here."

**Empty slots** share one box at the end, so they are stated once:

- 1.5 dashed `n-500` border, no fill, 24 padding (16 on phones), 48 above. h3 "Not published yet", then "Rajesh's history and papers will go here. Nothing in this box is a qualification."
- Beside it (below it on phones) a list with one item per placeholder kind: "Career history to be added", "Teaching history to be added", "Registration to be added", "Certificate to be added", "Education to be added", "Membership to be added", "Documents to be added". `n-700`, weight 600, 16/24, 1 px `n-200` above, 8 padding. Three columns from 75rem, two from 48rem, one below.
- Below the box, or below the last group when there is no box, small text: "Trading results are not shown. Past results say little about what you would make or lose."
- The box disappears when no placeholder is left. Replacing one placeholder moves it up to its group as a real entry, so the page gets richer from the first document.

**An empty slot can never pass for a credential:**

- The web app writes the slot's text from its `kind` and **ignores** every other field when `is_placeholder` is true. A half-filled admin entry cannot leak a name.
- Every item says "to be added" in its own words, so a crop of one line still shows it is empty.
- No seal, tick, medal, shield, star, logo or issuer name appears in any state, and no totals such as "5 certificates".

**Details**

- Links: `document_url` and `evidence_url`: "Open the document", with "(PDF)" when the path ends in `.pdf`. `verify_url`: "Check with the issuer". Each has the entry title added as hidden text, and external links use `rel="noopener"`.
- `issued_on` as "Issued 4 March 2021". `expires_on` as "Valid until ..."; once past, "Expired on ..." in bold ink. An expired entry stays visible.
- Years: "2014 to 2019", "Since 2019" when there is no end year, nothing when both are `null`.
- Rows are `<li>` in a `<ul>` per group, 1 px `n-200` above each, 24 padding. Lines are `aria-hidden`.
- Test fixtures need a real entry with and without links, an expired one, and a placeholder with `issuer` filled in to prove it stays hidden. Never put fixtures in the seed.

### The photo

- **Crop:** 4:5 as the base picture, square on phones, filling its column when wider, `object-fit: cover`, `object-position: 50% 20%`. Source at least 1000 × 1250, head and shoulders, eyes about a third from the top, plain background, calm expression. Nobody pointing, no screens, charts, money or suit-and-skyline picture.
- **Treatment:** one tone, so a stock picture and a later phone picture both belong. Container `n-200`; image `filter: grayscale(1) contrast(1.05)` and `mix-blend-mode: multiply`. Square corners, no border, no tilt. It may run to the window edge. The container uses `isolation: isolate`. Forced colours mode shows the plain image.
- **Caption while `photo_is_placeholder` is true:** "Placeholder photo", small ink text on a solid `n-0` strip (6 × 12 padding) at the bottom left **inside** the picture, so a crop or a screenshot keeps it. It appears everywhere the photo does.
- **Alt text while it is a placeholder** is fixed: "Placeholder portrait, not Rajesh". `photo_alt` is ignored until the flag is false, and is required in the admin then.
- **Never** use a placeholder in the social sharing image, the structured data for `Person`, or beside a testimonial. Do not write "Rajesh" in its file name or beside it as a name label.
- **No URL:** 4:5 box, `n-200` fill, 1 px `n-500` border, the two diagonals in `n-300`, and "Photo of Rajesh goes here" in small ink text. No silhouette.
- **Loading:** `next/image`, `sizes="(min-width: 64rem) 42vw, (min-width: 48rem) 40vw, 100vw"`, lazy on Home, eager on About. Credit and licence are in `docs/credits.md`.

## 7. Rajesh's week and the trading day

Ink, full width, `id="timetable"`. Two answers in one section: when a student can reach him, then what a chosen day looks like. `accent` means live with Rajesh, and nothing else in this section uses it.

### When you can reach Rajesh live

Live blocks are `schedule` entries of kind `live_class` or `live_questions`.

**Next live session**, worked out in `Asia/Kolkata` whatever the visitor's time zone:

1. Take live blocks where `is_placeholder` is false.
2. For each, list its sessions from yesterday to 7 days ahead. `weekdays` is the day it starts. If `end` is not later than `start`, it ends the next day.
3. Drop sessions that have ended. The one that starts first is the next live session. If `start` ≤ now < `end`, it is on now.

| State | Large line (page h1 size, ink, on an `accent` sheet, 40 padding, 24 on phones) | Line below |
|---|---|---|
| Later this week | "Thursday, 7:30 pm" | "17 December. {label}, until 8:30 pm IST" |
| Tomorrow | "Tomorrow, 7:30 pm" | Same, with the date |
| Today | "Today, 7:30 pm" | "{label}, until 8:30 pm IST" |
| On now | "On now, until 8:30 pm" | "{label}. Times are IST" |
| Only example blocks | No large line and no accent sheet. h3: "Live hours are not set yet" | "The week below shows example hours only. Ask a question and Rajesh replies by email." |
| No live blocks | No large line. "No live hours are listed." | "Ask a question and Rajesh replies by email." |

- Beside it (below it on phones): "Live sessions are for students on a course that includes them." then "Not a student yet? Ask a question", linking to Contact. No join button and no countdown.
- If real live blocks exist, one line lists them all: "Every week: Tuesday and Thursday 7:30 to 8:30 pm, Saturday 6 to 7 pm." Add a block's `note` after its time.
- The page is static, so the browser works out the large line after it loads, and again every minute and when the tab becomes visible. The server renders the weekly list and keeps the space for the large line, so nothing jumps. Without JavaScript the weekly list is enough.
- The result is not in a live region, since it changes by itself.

Checked by script against the example times, as if they were real: Wednesday 16 December 2026 at 3 pm gives Thursday 7:30 pm; Thursday 7:45 pm gives on now; Thursday 8:30 pm gives Saturday 6 pm; Saturday 7 pm gives Tuesday 7:30 pm. Keep these as unit tests, plus one visitor in another time zone and one block that crosses midnight.

### Choosing a day

- Seven radios, Monday to Sunday, legend "Show hours for". Labels "Mon" to "Sun" with the full name as accessible text. Equal shares of the width, at least 44 each; at 320 they wrap to two rows.
- The default is today in IST, corrected in the browser. Each choice stands for the **next date** with that weekday, today included. That date decides New York's clock, so daylight saving is right without a second control. The date shows beside the title: "Wednesday 16 December".
- A day with a real live block has a 6 px solid `accent` square under its name, plus hidden text "live session". An example block gets an outlined square and "example live session". The segment track here is `ink-raised` with `n-0` labels; the selected day is `n-0` with an ink label, and its square turns `ink`.

### The drawing

A 24-hour line that **starts at 6 am and ends at 6 am the next day**, IST. The US session then stays in one piece, with a dashed "Midnight, next day" line crossing it.

| Lane | Block | When | Style |
|---|---|---|---|
| Markets | NSE and BSE | Monday to Friday, 9:15 am to 3:30 pm | `n-0` fill, ink text |
| Markets | NYSE and Nasdaq | Monday to Friday, New York 9:30 to 16:00 converted to IST | 1.5 `n-0` border, `ink-soft` diagonal hatching, label on a solid `ink` ground |
| Rajesh | `preparation`, `trading`, `review` | `schedule` | `ink-raised` fill, 1.5 `ink-soft` border, `n-0` text |
| Rajesh | `live_class`, `live_questions` | `schedule` | Solid `accent`, ink text |
| Rajesh | Any kind with `is_placeholder` | `schedule` | No fill, 1.5 **dashed** `ink-soft` border, `ink-soft` text, never solid |

- A block belongs to the day whose 6 am to 6 am window contains its start. A Tuesday block at 1 am is drawn at the end of Monday's line and labelled "1:00 am, Tuesday". A block that runs past 6 am is cut at the edge, and its label keeps the full time.
- The `trading` lane block shows when he is busy at his own desk. Its label is never "live trading", and visitors cannot watch it.
- **Example hours:** while a shown day has a placeholder block, "Example hours" stands in bold `n-0` at the start of Rajesh's lane, and each of those labels begins "Example:". Both are text inside the drawing, so a screenshot keeps them. Real and example blocks may appear together; only the example ones are marked.

**Days without something**

| Case | Shown |
|---|---|
| Saturday, Sunday | Market lane is an empty outline with "Indian and US markets are closed on Saturday" |
| Friday | The US block runs on past midnight: "ends 2:30 am, Saturday" |
| No blocks on that day | Rajesh's lane keeps its height, with "No hours listed for Sunday" |
| `schedule` is empty | The h2 becomes "Market hours in India time". The live part, Rajesh's lane and "Example hours" do not render. One line: "Rajesh's own hours are not published yet. Ask a question and he replies by email." The anchor stays. |

**Daylight saving**

- Convert 09:30 and 16:00 `America/New_York` to `Asia/Kolkata` for the chosen date. Never hard-code an offset. Checked by script: 16 Dec 2026 gives 8:00 pm to 2:30 am; 16 Jul 2027 gives 7:00 pm to 1:30 am; the next changes are 14 Mar and 7 Nov 2027.
- Line below: "New York is on winter time. From 14 March 2027 the US session starts and ends an hour earlier in India, because New York changes its clocks and India does not." The date is calculated. In summer: "New York is on summer time. From {date} ... an hour later in India, ...".

**Layout**

- **From 64rem:** horizontal, full content width (54.7 px per hour at 1312). Hour labels every 3 hours ("6 am", "9 am"). Markets lane 56 high, Rajesh lane 56 high, 24 apart. Market names and times sit inside their blocks. Rajesh's labels sit under his lane, starting level with the block: name in weight 600, time below. Each label takes the first of three rows where it does not touch an earlier one, with a 1 px `ink-soft` leader up to its block.
- **Below 64rem:** vertical, 36 px per hour (864 total), 6 am at the top. Hour labels 44 wide, then three 32 px lanes (India, US, Rajesh), then labels in the remaining space as two 14/18 lines (name, time). At 360, about 140 px remain. A label that would overlap the one above moves down to 4 px below it, with a leader back to its block.
- **Nothing to draw** (markets closed and no blocks): below 64rem the timeline is replaced by its two sentences, not 864 px of empty lanes.
- Lane names are text. There is no colour-only legend.

**Text version:** the drawing is `aria-hidden`. An `<ol>` titled "{Wednesday} in order" lists each block with its times for screen readers only, since the drawing's labels already say the same to everyone else. The choice is announced politely as "Showing Wednesday". Below it, `<details>` "Read the whole week as text" lists all seven days for everyone and works without JavaScript.

**Caption:** "Regular session hours, Monday to Friday, excluding exchange holidays and special sessions. All times are IST."

Both exchanges changed around their regular sessions this month: India's closing auction moved to after 3:30 pm on 7 December 2026 and US overnight trading began on 6 December 2026. Press and broker sources show the regular hours in the brief still hold. Confirm on the NSE, BSE, NYSE and Nasdaq sites before launch.

## 8. Courses

```
1440
| Courses (h1, 80)                          Market [All|India|US]              | n-50
| Compare what each course covers...        Level  [All|Beginner|Intermediate] |
|                                           4 courses   Clear filters          |
|------------------------------------------------------------------------------|
| How many hours a week do you have?   [Suggested| 1 | 2 | 3 | 5 ]             | n-100, sticky
|+----------------------------------------------------------------------------+|
|| [Start here]                         | 4 weeks  (84)                       ||
|| Market foundations (36)              | [##][##][##][##][  ][  ][  ][  ]... || n-0 panel
|| summary                              | 4 h 51 min in 19 lessons            ||
|| ₹4,999        See the course         | How you study | Level | Before...   ||
|+----------------------------------------------------------------------------+|
| next panel, 16 below                                                         |
```

```
390
| Courses, lead, filters, count
| How many hours a week do you have?
| [Suggested|1|2|3|5]
| panel: flag, title, summary, 4 weeks (56), track, small line,
|        facts as label and value rows, price, "See the course"
```

- Each course is one full-width panel, `n-0`, radius 4, 40 padding (24 on phones), split 5 to 7 from 64rem, stacked below. Title 36 display (24 on phones), price 28 display. It reads as four objects to choose between, not table rows.
- Facts are a `<dl>`: "How you study", "Level and market", "Before you start"; three columns from 64rem.
- The title link covers the panel, and "See the course" is its visible cue (`aria-hidden`, weight 600, underlined). Hover: up 4 px and the cells stay put; the cue underline goes to 2 px. The panel does **not** turn accent here, because its contents need to stay comparable. Focus rings the panel.
- "Start here" marks the first course in order and "Fits anywhere" an `all_levels` course. Both stay when filters are on.
- The main button on this page is in the closing block. Filters and pace never use accent.

### Time to finish

The Courses page answers "how long would this take me?" This is the page's one idea, so it has the h2, the largest control and the largest figures.

- Legend, which is also the h2: "How many hours a week do you have?" Choices "Suggested" (default), "1", "2", "3", "5"; accessible names "Suggested pace", "1 hour" and so on. Stored in the URL as `pace=2`. 64 high with display 24 from 48rem, 52 high and display 18 on phones, where "Suggested" is 1.9 times as wide as each number.
- It sits directly above the list. While the list is on screen it sticks under the header (top 64), so the answers change in view. It does not stick below 48rem, where screen height matters more.
- Weeks = `duration_weeks` at the suggested pace, otherwise `ceil(total_minutes ÷ 60 ÷ hours)`, at least 1.
- One solid `ink` cell per week on an `n-100` track that is `W` cells long, with a 3 px gap. The scale is the same for every course and every choice: `W` is the longest course at 1 hour a week. Each cell is 1 ÷ `W` of the track, which fills its column. With the seeded courses `W` is 11.
- Cells are 24 high (16 on phones). The answer stands above the track at the big figure size: "5 weeks". Below the track in small text: "4 h 51 min in 19 lessons".
- `delivery: live` ignores the choice and shows `duration_weeks` with "Set dates". `recorded_with_live` follows the choice and adds "Live sessions keep their own times".
- Changes are announced politely: "At 2 hours a week: Market foundations 3 weeks, ..." for the courses shown.
- Note under the list: "Weeks count lesson time only. Practice on your own charts takes longer."

### Course filter

- Matching rules come from `docs/api.md`: India and US include courses for both, Beginner and Intermediate include "All levels".
- Changes apply at once, update the URL with `replaceState`, and are announced by a polite live region: "2 courses". On load, unknown URL values are ignored.
- When a filter is on, "Clear filters" appears next to the count. It leaves the pace alone.
- **Empty result** replaces the list: "No course matches both choices." then "Try a different level, or ask Rajesh what he would suggest." with [Clear filters] and "Ask a question". Focus stays on the filter.
- With the four seeded courses, every combination returns at least one course. Test the empty state with a fixture.
- **No published courses** (an API failure stops the build instead, see `docs/api.md`)**:** "No courses are open right now." with "Ask a question".

## 9. Course page

```
1440
| All courses                                                          | n-50
| Reading price action (80)                | ₹9,999 (44)              |
| description, first paragraph as lead     | for the full course      |
|                                          | [Ask about this course]  |
|                                          | You pay nothing on this site.
|                                          | pace, study, level, market
|                                          | risk disclaimer, small   |  panel n-0, 4 columns
|----------------------------------------------------------------------|
| 27 lessons, 10 h 33 min                              Open all weeks  | ink, full width
| lesson wall, 320 high                                                |
| [Week 1 ][Week 2    ][Week 3 ][Week 4    ][Week 5 ][Week 6    ]      |
| Video  Exercise  Live                Busiest week: week 6, 2 h 46 min |
|----------------------------------------------------------------------|
| id=syllabus. Week list, full width                                   | n-0
|----------------------------------------------------------------------|
| What you will be able to do (4)  | outcomes, 8, display 24, dividers | n-100
| Who it is for  | Who it is not for   two equal panels, n-0 and ink    |
| How you study  | Before you start                                    |
| Questions about this course                                          | n-0
|----------------------------------------------------------------------|
| Ask about this course, steps (5) | form (7)                          | n-50
```

390: title, description, price panel, lesson wall with numbers only under the bars, weeks, then one column in the same order. 768: price panel beside the description, 3 to 5.

- **The lesson wall is this page's centrepiece,** as the chart is on Home. White bars on ink; live sessions are the only accent in it.
- "Who it is not for" gets the ink panel and equal size, because saying who should not buy is the strongest reason to trust the page.
- The price panel is not sticky. On phones a second "Ask about this course" line button follows the week list, so the action is never more than a few screens away.
- `short_disclaimer` sits once in the price panel, beside the price and button. The footer has its own.
- If `description` has several paragraphs, only the first is in lead size.

### The lesson wall

A course seen the way a trader sees volume: one bar per lesson, as tall as it is long. Four courses give four different shapes.

| | From 64rem | Below 48rem (in between it fills its width) |
|---|---|---|
| Plot | Content width − 66, 320 high | Content width − 52, 200 high |
| Minutes axis, right | 66 | 52 |
| Space between weeks | 8, with a 1 px `ink-line` line at each week's start | 4, same line |
| Bar | 60% of its slot, at most 32 wide | 60%, at least 3 |

- Slot = (plot width − spaces) ÷ lessons. All four seeded courses fit at every width.
- Axis: steps of 10 minutes when the longest lesson is 40 or less, 15 when it is 75 or less, otherwise 30. The top is the longest lesson rounded up to a step, so the tallest bar always fills most of the plot. An `ink-line` line and an `ink-soft` label at each step. The four seeded courses top out at 40, 75, 60 and 40.

| `kind` | Bar | Word |
|---|---|---|
| `video` | Solid `n-0` | Video |
| `exercise` | 1.5 `n-0` outline, `ink` inside | Exercise |
| `reading` | 1.5 `n-0` outline, 1.5 `n-0` lines every 5.5, like lines of text | Reading |
| `live` | Solid `accent` | Live |

- The key lists only the kinds present. Video and live differ in colour, so a live bar also has a small dot above it, and the syllabus names every kind in words.
- **Week buttons** stand under their bars, same width, labelled "Week 3" (wide) or "3" (phone). Name: "Week 3, 5 lessons, 2 h 3 min". Hover or focus gives that week an `ink-raised` band and replaces the line under the key with "Week 3: {title}, 5 lessons, 2 h 3 min". Otherwise that line reads "Busiest week: week 4, 2 h 23 min."
- Pressing one opens that week in the syllabus, scrolls to it and moves focus to its heading button. Scrolling is smooth, or instant with reduced motion.
- If a week button would be narrower than 44, show week numbers as plain labels instead. Without JavaScript the buttons are links to `#week-3`.
- The drawing is `aria-hidden`; the syllabus is its text equivalent. Single bars are not targets. A course with no lessons shows no chart, and the syllabus says "The syllabus is being prepared. Ask for the outline."

### Syllabus

- Each week is a button inside an h3, with `aria-expanded` and `aria-controls`. "Week 1" and the title at left, "5 lessons, 1 h 44 min" at right (below the title on phones), plus/minus drawn as SVG.
- The list follows the lesson chart directly and has no visible h2; the chart's heading covers both. `aria-label="Syllabus"` on the list.
- All weeks start closed, so the chart and the whole outline fit on one desktop screen. Several weeks can be open. "Open all weeks" becomes "Close all weeks" when all are open.
- Lessons are indented 24 with a 1 px `n-200` at left. Title in weight 600, then the kind's small bar (8 × 16) with "Video, 24 min" in small text, then summary. Titles are not links and nothing looks like a player.
- Live lessons read "Live, 60 min" and add "Rajesh confirms the date by email".
- A lesson `note` shows below in `n-700` with an information icon and the words "Check first:".
- Without JavaScript every week is open.

FAQ uses native `<details>` with the same look, all closed.

### Course facts

| Label | Value |
|---|---|
| Suggested pace | "{duration_weeks} weeks, about {h} a week", from `total_minutes ÷ duration_weeks`, rounded to 15 minutes |
| Lessons | "{lesson_count} lessons, {total} in all" |
| How you study | `recorded`: "Recorded, at your own pace". `live`: "Live online, at set times". `recorded_with_live`: "Recorded, with live sessions" |
| Level | Beginner, Intermediate, All levels |
| Market | India, US, India and US |

"Suggested pace" is a suggestion, so never write "course length", "ends" or "deadline". `format` and `format_details` appear under "How you study" in the page body.

### Enquiry form

Asking is the only action on the site, so the page says what it leads to before the form: the three steps in section 12.

| Field | Label | Help text | Error |
|---|---|---|---|
| `name` | Your name | None | "Enter your name, at least 2 characters." |
| `email` | Email | "Rajesh replies here." | "Enter an email address like name@example.com." |
| `phone` | Phone (optional) | "Include the country code if you are outside India." | "Enter 7 to 15 digits." |
| `course_slug` | Course | Native select, first option "I'm not sure yet" | "Choose a course from the list." |
| `message` | Your question (optional) | "Up to 2,000 characters." Count shows after 1,800 | "Shorten this to 2,000 characters." |
| `consent` | "I agree that EduFex may store these details to answer my enquiry." Link: "Read the privacy policy" (outside the label) | Unticked by default, 24 px box | "Tick the box so EduFex can keep your details and reply." |

Labels sit above fields. 24 between fields. Use `autocomplete` (`name`, `email`, `tel`) and the right `type`. Pasting is always allowed. The course comes preselected on a course page and can be changed. The honeypot `website` sits off-screen with `aria-hidden="true"`, `tabindex="-1"` and `autocomplete="off"`.

| State | What happens |
|---|---|
| Invalid on send | Summary at the top of the form on `accent-wash`, 2 px ink border, takes focus: "Fix 2 things to send your enquiry", each a link to its field. Fields get a 2 px ink border, an icon and bold text below, `aria-invalid` and `aria-describedby`. Check on send, then re-check a wrong field as it changes. API `fields` map to the same places. |
| Sending | Button reads "Sending enquiry". Fields are read-only and a second press does nothing. No spinner. |
| Sent | The form is replaced by a heading that takes focus: "Enquiry sent", with the text from section 12, on an `accent` sheet with 40 padding. |
| Rate limited (429) | Same box as the summary: "Too many enquiries came from your network. Wait {n} minutes, then send again. Your answers are still here." Minutes come from `Retry-After`, rounded up; without the header say "a few minutes". |
| Offline, 500 or 10 s timeout | "Your enquiry was not sent. Check your connection and try again. Your answers are still here." If a contact email exists, add "Or write to {email}." The button returns to "Send enquiry". |
| Course list failed to load | The select shows only "I'm not sure yet" and the form still works. |

**Form look.** On an `n-0` panel, radius 4, 40 padding (24 on phones). Two columns for email and phone from 64rem. "Send enquiry" is the main button, full width on phones.

## 10. Contact, legal, errors and loading

**Contact.** From 64rem two halves to the window edges: ink on the left (5 of 12) with h1 "Ask Rajesh a question" and the three steps; `n-50` on the right (7) with the form panel. 390: the ink part first, then the form. The steps are an `<ol>` with display 24 numerals, because they are a true sequence. `contact_email` and `contact_phone` follow when present. No closing call to action: the footer comes next, separated by the light half and a 1 px `ink-line`.

**Legal pages.** Text from `docs/legal-copy.md`. `n-50`. From 64rem the h1 (52) sticks in the left 4 columns and the text runs in a 65ch column on the right. First comes a 2 px ink box: "Draft text. Needs legal review before this site goes live." It stays until a lawyer approves the text.

**404.** The hero again, at rest: candles across the top, and the accent sheet covering only the fifth of eight slots, with no candle drawn beneath. h1 "This page is missing", "The address may be wrong, or the page may have moved.", main button "See the courses" and line button "Go to the home page". The sheet does not move.

**Unexpected page error.** Same layout without the chart: "This page did not load", "Your connection may have dropped. Try again in a moment.", button "Try again".

**Loading.** Pages are static, so there are no skeletons or spinners. The only waiting state is the form. Images keep their space with `width` and `height` and an `n-200` ground.

**Empty content.** A section whose list is empty does not render, and the one above keeps its ground. No published courses: "No courses are open right now." with "Ask a question".

**Link preview.** 1200 × 630 PNG: chart paper, the covered India chart with the headline below the stop line, the accent sheet on the right 40%, the logo bottom right on the sheet. No photo, result or price labels. Under 300 KB. Alt: the headline. Theme colour `#2A0F18`.

## 11. Motion

Ease `cubic-bezier(.2, 0, 0, 1)`. Only transform, opacity and SVG stroke move. Everything is visible without JavaScript and without scrolling.

| What | Trigger | Moves | Time | Reduced motion |
|---|---|---|---|---|
| Hero candles 1 to 14 draw in | Load, once | `scaleY` from the body's middle | 260 each, 28 apart | Complete at once |
| Stop, entry, risk band, labels | After the candles | Opacity | 250, starting at 480 to 560 | Complete at once |
| The sheet | Handle or button | `translateX` | 300; 80 while dragging | Jumps |
| Note text | Step or day | None, immediate | 0 | Same |
| Example switch | Segments | Opacity of the chart | 120 out, 200 in | Immediate |
| Sizing area and dot | Sliders | `scale`, `translate` | 200 | Immediate |
| Little sheet in "How a course works" | Panel hover | `translateX` | 400 | None |
| Lesson bars on the shelf and lesson wall | Scrolling into view | `scaleY` from 30% of full height to full | Tied to scroll, entry 20% to 100% | Full at once |
| Course panel | Hover | `translateY(-6px)`, colour | 200 | Colour only |
| Closing links | Hover | `translateX(12px)` | 200 | None |
| Buttons | Press | `scale(.97)` | 150 | None |
| Plus to minus, opened text | Press | Rotate 90°, opacity | 200 | Immediate |
| Week cells | Pace | Opacity, 20 apart | 200 each, 360 at most | Immediate |
| Filtered panels | Filter | `translateY` to new place, opacity | 250 | Immediate |
| Enquiry sent | Success | Opacity | 200 | Immediate |

- **The headline, lead and buttons never animate.** They are the largest paint; a staggered text reveal would delay them on a slow phone. The candles are the staggered reveal.
- **Scroll entrances are for drawings only.** Use CSS `animation-timeline: view()` inside `@supports` and `prefers-reduced-motion: no-preference`. Bars start at 30% height, never at zero, so a screenshot, print or failed animation still shows them. Text and panels do not fade up.
- Colour changes on hover may transition over 150 to 200 ms. They are the one exception to the property rule.
- The Motion library stays only for the filter and form. Nothing new needs it.

## 12. Copy

Headings and controls live in the web app. Text from the API is in section 13. Hero, sizing and closing copy is in sections 4 and 5.

**Changed or new**

| Where | Now |
|---|---|
| Header | "Ask a question" ("Ask" on phones) replaces the Contact link |
| Home, examples | "India", "US" under the legend "Example trade" |
| Home, sizing | All of section 5, "Try the first thing he teaches" |
| Home, facts | "Trading for", "Markets", "First rule" |
| Course shelf | "Start here", "Fits anywhere", and the new lead |
| Footer | Group names "Courses", "Rajesh", "Legal" |
| Closing | Three links that lead to filtered courses |

**Unchanged**

**About:** "About Rajesh", "On this page", "I have traded Indian and US stocks for {12} years.", "Experience", "Registrations", "Certificates and education", "Track record", "Not published yet", "How he trades", "When you can reach Rajesh live", "Next live session", "Rajesh's week", "Vision", "Mission".

**Courses:** "Courses" / "Compare what each course covers, how long it takes and what it costs." / "How many hours a week do you have?"

**Course page:** "Each bar is one lesson. Its height is how long it takes." / "Who it is for", "Who it is not for", "What you will be able to do", "Syllabus", "How you study", "Before you start", "Questions about this course", "Ask about this course". Under the price: "for the full course". Under the button: "You pay nothing on this site."

**What happens after you send an enquiry** (Contact and every course page):

1. "You send this form. It is not an order and you pay nothing here."
2. "Rajesh reads it and replies by email. He answers your question and explains how to join, how to pay and how you get the lessons."
3. "You decide. If the course does not suit you, do nothing."

**Contact:** "Ask Rajesh a question" / button "Send enquiry"

**Sent:** "Enquiry sent" / "Rajesh will reply to the email address you gave. If you do not see it, check your spam folder." / "Back to courses"

**Words to avoid:** profit, returns (except in the disclaimer and legal pages), success rate, proven, master, secret, live trading, limited seats, batch, enrol now, buy now, lifetime access. Say "live class" or "live questions", never "live market". Do not promise a reply time until the owner sets one.

## 13. Seed copy

For backend-developer to load. Keys are the API field names. All of it is placeholder text until Rajesh approves it, since it speaks in his voice. Course text and syllabuses are written separately. Nothing here repeats `years_trading`.

### Announcement

`announcement` on the profile, `null` when its text is blank. Rules are in `docs/api.md`.

| Field | Seed text |
|---|---|
| `text` | Every syllabus is open to read. |
| `link_label` | See the courses |
| `link_path` | `/courses` |

It is a fact a visitor can check, with no date and no urgency. Later announcements follow the same rule: no countdowns, "last chance" or limited seats. Keep the text under 60 characters so it fits one line on a phone.

### `profile`

```json
{
  "slug": "rajesh",
  "name": "Rajesh",
  "headline": "Know what you can lose before you place the order.",
  "short_bio": "I'm Rajesh. I trade Indian and US stocks, and I teach recorded courses on reading charts and controlling risk.",
  "story": "Before I buy a share, I decide the price at which I will admit I was wrong. Everything else I do comes after that decision, and it is the first thing I teach.\n\nMost beginners start with the entry: which stock, and when. I ask them to start at the other end. How much can you lose on this idea without it hurting? Where on the chart would the idea stop making sense? Those two answers tell you how many shares to buy, and sometimes they tell you not to buy at all.\n\nI record my lessons on historical charts, so we can stop on any day, make a plan and then see what happened. You can go back over a lesson as often as you need. Some of the examples lose money. I keep them in, because a loss that stays small is the skill I want you to learn.",
  "vision": "Every new trader in India understands the risk before placing the order.",
  "mission": "To teach market reading and risk discipline through patient, practical lessons on historical charts, with no tips and no promises.",
  "years_trading": 12,
  "photo_url": null,
  "photo_alt": null,
  "photo_is_placeholder": true,
  "approach": [
    {
      "title": "Start with the loss",
      "body": "I choose the stop-loss first. If I cannot say where the idea is wrong, there is no trade."
    },
    {
      "title": "Let the risk set the size",
      "body": "The number of shares comes from the amount I am ready to lose, not from how sure I feel."
    },
    {
      "title": "Wait for the close",
      "body": "Prices jump around during the day. I make decisions from finished candles, when there is time to think."
    },
    {
      "title": "Judge the plan, not the result",
      "body": "A good plan can lose and a careless one can win. I write down the reason for each trade and check it later."
    }
  ],
  "markets": [
    {
      "market": "india",
      "title": "Indian stocks",
      "body": "Shares listed on the NSE and BSE. The session runs in Indian daytime and prices are in rupees, so most beginners start here."
    },
    {
      "market": "us",
      "title": "US stocks",
      "body": "Shares listed on the NYSE and Nasdaq. The session runs through the Indian evening and night. Currency, tax and rules for sending money abroad add risks of their own."
    }
  ],
  "class_steps": [
    {
      "title": "Study the lesson",
      "body": "Short recorded lessons explain one idea at a time on a historical chart. Study when it suits you and repeat what you need."
    },
    {
      "title": "Mark up the chart yourself",
      "body": "You get a chart with the later days hidden. Choose a stop-loss and work out the number of shares before anything else."
    },
    {
      "title": "Uncover the rest",
      "body": "See what happened next, then compare your plan with Rajesh's notes. He comments on the plan, not the result."
    },
    {
      "title": "Bring your questions",
      "body": "Some courses include live sessions with Rajesh. The course page tells you which ones do."
    }
  ],
  "schedule": [
    {
      "slug": "prep-india",
      "kind": "preparation",
      "label": "Preparation, Indian market",
      "weekdays": [1, 2, 3, 4, 5],
      "start": "08:15",
      "end": "09:15",
      "note": null,
      "is_placeholder": true
    },
    {
      "slug": "trading-india",
      "kind": "trading",
      "label": "Own trading, Indian market",
      "weekdays": [1, 2, 3, 4, 5],
      "start": "09:15",
      "end": "11:30",
      "note": null,
      "is_placeholder": true
    },
    {
      "slug": "review-india",
      "kind": "review",
      "label": "Review and notes",
      "weekdays": [1, 2, 3, 4, 5],
      "start": "15:45",
      "end": "16:30",
      "note": null,
      "is_placeholder": true
    },
    {
      "slug": "prep-us",
      "kind": "preparation",
      "label": "Preparation, US market",
      "weekdays": [1, 3, 5],
      "start": "18:00",
      "end": "18:45",
      "note": null,
      "is_placeholder": true
    },
    {
      "slug": "live-class",
      "kind": "live_class",
      "label": "Live class",
      "weekdays": [2, 4],
      "start": "19:30",
      "end": "20:30",
      "note": "For students on a course that includes live sessions.",
      "is_placeholder": true
    },
    {
      "slug": "trading-us",
      "kind": "trading",
      "label": "Own trading, US market",
      "weekdays": [1, 3, 5],
      "start": "20:00",
      "end": "21:30",
      "note": null,
      "is_placeholder": true
    },
    {
      "slug": "live-questions",
      "kind": "live_questions",
      "label": "Live questions",
      "weekdays": [6],
      "start": "18:00",
      "end": "19:00",
      "note": "For students on a course that includes live sessions.",
      "is_placeholder": true
    }
  ],
  "milestones": [
    {
      "slug": "career-placeholder",
      "kind": "career",
      "title": "Career history to be added",
      "body": "This is an empty slot, not a qualification.",
      "start_year": null,
      "end_year": null,
      "evidence_url": null,
      "is_placeholder": true
    },
    {
      "slug": "teaching-placeholder",
      "kind": "teaching",
      "title": "Teaching history to be added",
      "body": "This is an empty slot, not a qualification.",
      "start_year": null,
      "end_year": null,
      "evidence_url": null,
      "is_placeholder": true
    },
    {
      "slug": "record-placeholder",
      "kind": "record",
      "title": "Documents to be added",
      "body": "This is an empty slot, not a qualification.",
      "start_year": null,
      "end_year": null,
      "evidence_url": null,
      "is_placeholder": true
    }
  ],
  "credentials": [
    {
      "slug": "registration-placeholder",
      "kind": "registration",
      "title": "Registration to be added",
      "issuer": null,
      "identifier": null,
      "issued_on": null,
      "expires_on": null,
      "document_url": null,
      "verify_url": null,
      "is_placeholder": true
    },
    {
      "slug": "certificate-placeholder",
      "kind": "certificate",
      "title": "Certificate to be added",
      "issuer": null,
      "identifier": null,
      "issued_on": null,
      "expires_on": null,
      "document_url": null,
      "verify_url": null,
      "is_placeholder": true
    },
    {
      "slug": "education-placeholder",
      "kind": "education",
      "title": "Education to be added",
      "issuer": null,
      "identifier": null,
      "issued_on": null,
      "expires_on": null,
      "document_url": null,
      "verify_url": null,
      "is_placeholder": true
    }
  ],
  "testimonials": [],
  "site": {
    "site_name": "EduFex",
    "tagline": "Learn to read the chart and plan the risk",
    "contact_email": null,
    "contact_phone": null,
    "short_disclaimer": "Trading involves risk, and you can lose money. EduFex teaches how markets and risk work. It does not give investment advice, tips, or buy or sell recommendations, and it promises no returns. Examples are for learning only."
  }
}
```

### `faqs` (general, `course_id` null)

```json
[
  {
    "slug": "recorded-or-live",
    "question": "Are the courses live or recorded?",
    "answer": "Mostly recorded. You study the lessons in your own time, and the number of weeks shown is a suggested pace. Some courses include live sessions or are fully live. Each course page says which."
  },
  {
    "slug": "need-experience",
    "question": "Do I need any experience?",
    "answer": "No. Market foundations starts from the beginning. The other courses list what you should know under \"Before you start\". If you are not sure, ask Rajesh before you choose."
  },
  {
    "slug": "stock-tips",
    "question": "Will I get stock tips or buy and sell calls?",
    "answer": "No. The courses teach you to read a chart, plan a trade and limit a loss. The examples use historical or invented prices and are not recommendations."
  },
  {
    "slug": "need-trading-account",
    "question": "Do I need a trading account or money in the market to start?",
    "answer": "No. You can do the exercises on paper or in a spreadsheet. Wait until you can explain your risk on a trade before you use real money."
  },
  {
    "slug": "join-and-pay",
    "question": "How do I join a course, and how do I pay?",
    "answer": "Send an enquiry from the course page. Rajesh replies by email, answers your questions and explains how to join, how to pay and how you get the lessons. Nothing is charged on this site, and an enquiry does not commit you to a course."
  },
  {
    "slug": "will-i-make-money",
    "question": "Will I make money after a course?",
    "answer": "Nobody can promise that. Many people who trade lose money. A course can help you understand the risk and plan for it, but every trade can still lose."
  }
]
```

### Notes on the seed

- `photo_url` stays `null` until backend-developer adds the sourced picture. `photo_alt` stays `null` while the photo is a placeholder.
- The schedule is an example for people with day jobs: live hours on weekday evenings and on Saturday evening. Checked by script: no two blocks overlap on any day.
- Placeholder titles match the fixed wording in section 6. The web app shows its own text for them anyway.
- `testimonials` is empty and stays empty until real ones exist.
- The vision is the brief's sentence. The mission is the brief's, with the "to" form kept.

## 14. Critique

### What was wrong before

The hero was a headline with a chart parked below it. Five colours competed. Everything under the hero was text on one flat blue-grey sheet. Courses read like a spreadsheet. The headline never touched the chart that proved it. Nothing responded to the pointer except the chart. The most persuasive thing on the site, the sizing sum, was hidden inside "Read this trade as text".

### What was considered and dropped

| Idea | Why not |
|---|---|
| Headline left, chart in a card right | The standard product hero. The chart becomes an illustration |
| Headline printed on the sheet itself | Pulling the sheet would carry the headline and both buttons off the screen |
| Pink paper, after India's financial dailies | Well rooted, but close to the cream and clay look to avoid, and to one newspaper |
| Bottle green ink with orange, graphite with pink, aubergine with yellow | Compared in a type and colour specimen. Green suggests "gain", orange sits near the clay accents to avoid, pink is hard to keep restrained, and aubergine drifts towards the purple default |
| Glass panels and floating cards | The header is the one glass part, because the owner asked for it |
| Fade-up on every section | The commonest template tell. Only the bars enter, because growing shows what they measure |
| Giant wordmark in the footer | Decoration |
| Numbered circles on the chart | Words on the lines say more |

### What changed while looking at the prototype

1. The lower half of the sheet was empty. The plan now stands there, written before the result is uncovered.
2. The handle straddled the sheet's edge and hid the last candle. It now sits on the sheet.
3. Price labels ran into the title, then into a candle and the result text. Labels are now only where the chart is empty.
4. The US chart ran through its own title. Its price range changed so both stop-loss lines sit at the same height.
5. At 1920 the headline broke into four lines and met the stop line. Its width now follows the chart's slots.
6. On phones the session names were cut off. Each market has its own row with its text beside it.
7. Exercise bars at `n-300` were 1.81 against white. They are now `n-500`, 4.14.
8. Bars that grew from nothing disappeared in a full-page capture. They now start at 30%.

### Still worth watching

- Yellow on near-black red is bold, and the sheet covers 40% of the first screen. That is the one loud thing; keep everything else quiet. Do not add accent elsewhere to balance it.
- The stand-in photo is large and lively. A calmer portrait of Rajesh will suit the section better.
- About, Courses, course and Contact have not been prototyped. Review their first screenshots before polishing.
