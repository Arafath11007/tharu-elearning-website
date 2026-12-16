# EduFex design plan

For the owner to approve and developers to build from. `docs/brief.md` wins wherever this file disagrees. Sizes are CSS pixels. Copy in quotes is final unless marked as seed text.

## 1. Concept

**Sitting beside Rajesh while he marks up a chart.** Every page has a subject (the plot) and a place where he comments on it (the margin). The risk is marked before the reward, on the chart and in the copy.

How that becomes layout:

- **Plot and margin.** Wide pages use 9 columns for the subject and 3 on the right for notes or facts about it, where a chart keeps its price axis. On a phone, a note comes directly after the thing it explains. A margin with nothing useful to say stays empty.
- **Lengths are real.** A course bar is as long as the course in weeks. A session bar is as long as the session in hours. No line, tick or number is there for decoration.
- **The first example loses.** The hero opens on a losing trade and explains what kept the loss small. No course seller's template does that, and it is the quickest honest reason to trust a teacher.
- **Read square, press round.** Plotted things, tables and panels have square corners. Things you can press or type in have an 8 px radius.

Boldness goes into the chart replay. Everything else is quiet, left-aligned text on paper. Nothing is centred.

## 2. Tokens

### Colour

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F3F6F9` | Page background |
| `ink` | `#10263F` | Text, footer and closing section |
| `cobalt` | `#2352D9` | Links, main button, chart annotations, focus ring |
| `marigold` | `#F0A30A` | Highlighter stroke, class block in the trading day |
| `gain` | `#0F8065` | Rising candles only |
| `loss` | `#C2413B` | Falling candles only |
| `sheet` | `#FFFFFF` | Form fields, selected control text |
| `ink-muted` | `#4A5E75` | Secondary text |
| `rule` | `#CBD6E2` | Dividers (decorative) |
| `grid` | `#E2E9F0` | Graph paper and chart grid (decorative) |
| `control` | `#6B7F95` | Field and control borders, hatching |
| `cobalt-deep` | `#1A3FAD` | Hover and pressed state of cobalt |
| `cobalt-wash` | `#E3EAFB` | Hovered rows, preparation and review blocks |
| `marigold-wash` | `#FBE3B0` | Risk band, highlighter behind text |
| `ink-muted-inv` | `#B3C2D2` | Secondary text on ink |
| `link-inv` | `#A9BEFF` | Links and focus ring on ink |
| `rule-inv` | `#34506E` | Dividers on ink (decorative) |

Rules:

- Marigold is never text and never the only sign of something. One marigold mark per screen; section 4 names it for each page.
- Gain and loss never appear outside candles. Trade results are written in ink.
- **Errors use no new colour:** a 2 px ink border, a warning icon and bold ink text that says what to fix. The error summary has a `marigold-wash` background, like a teacher marking work, and is the one highlight on screen at that moment.

### Contrast

Calculated by script with the WCAG 2 formula, rounded down. Text needs 4.5, UI parts and graphics need 3.

| Foreground | Background | Ratio | Needs |
|---|---|---|---|
| `ink` | `paper` | 14.12 | 4.5 |
| `ink` | `sheet` | 15.31 | 4.5 |
| `ink` | `cobalt-wash` | 12.71 | 4.5 |
| `ink` | `marigold-wash` | 12.19 | 4.5 |
| `ink` | `marigold` | 7.25 | 4.5 |
| `ink-muted` | `paper` | 6.14 | 4.5 |
| `ink-muted` | `sheet` | 6.66 | 4.5 |
| `ink-muted` | `cobalt-wash` | 5.53 | 4.5 |
| `cobalt` | `paper` | 5.90 | 4.5 |
| `cobalt` | `sheet` | 6.40 | 4.5 |
| `cobalt` | `cobalt-wash` | 5.31 | 4.5 |
| `cobalt-deep` | `paper` | 8.20 | 4.5 |
| `sheet` | `cobalt` | 6.40 | 4.5 |
| `sheet` | `cobalt-deep` | 8.90 | 4.5 |
| `paper` | `ink` | 14.12 | 4.5 |
| `ink-muted-inv` | `ink` | 8.43 | 4.5 |
| `link-inv` | `ink` | 8.38 | 4.5 |
| `ink` | `link-inv` (button on ink) | 8.38 | 4.5 |
| `control` | `paper` | 3.80 | 3 |
| `control` | `sheet` | 4.12 | 3 |
| `cobalt` line | `marigold-wash` | 5.09 | 3 |
| `gain` | `paper` | 4.50 | 3 |
| `loss` | `paper` | 4.70 | 3 |
| `gain` | `marigold-wash` | 3.89 | 3 |
| `loss` | `marigold-wash` | 4.06 | 3 |
| `marigold` | `paper` | **1.94** | Fails, so always paired with ink text or an ink border |

`rule`, `grid` and `rule-inv` are decorative (1.35, 1.12 and 1.83). Nothing depends on seeing them.

### Space, shape and line

- **Spacing:** 4, 8, 12, 16, 24, 32, 48, 72, 96. One graph cell is 24.
- **Gap between sections:** 72 on phones, 96 from 768 up. Sections are separated by space and not by a rule, unless a wireframe shows one.
- **Radius:** 8 for buttons, fields and toggles; 0 for everything else. No shadows anywhere.
- **Lines:** 1 for rules and grid; 1.5 for annotations and wicks; 2 for error borders, the current nav item and selected states; 3 for the focus ring.
- **Focus:** 3 px solid `cobalt`, offset 3 px, on `:focus-visible`. On ink use `link-inv`. Never removed.
- **Touch targets:** at least 44 × 44.

### Grid

| Width | Side margin | Columns | Gutter |
|---|---|---|---|
| 360 to 767 | 16 | 4 | 16 |
| 768 to 1023 | 24 | 8 | 24 |
| 1024 to 1439 | 48 | 12 | 24 |
| 1440 and up | Auto, content 1248 | 12 (82 each) | 24 |

At 1440 the content is 52 graph cells wide: the 9-column plot is 930 and the 3-column margin is 294. Reading text stops at `65ch`.

The graph paper appears only behind the Home hero and the 404 drawing: two 1 px CSS gradients every 24 px in `grid`, starting at the content's left edge.

## 3. Type

**Bricolage Grotesque** (variable, weight and optical size) for headings, prices and wordmark. **Instrument Sans** (variable weight, roman only) for everything else. No italics, no third font for "handwriting".

| Style | Below 768: size/line | 768 and up | Font, weight | Tracking |
|---|---|---|---|---|
| Display (Home h1) | 36/40 | 56/60 | Bricolage 700 | -0.02em |
| Page title (other h1) | 32/36 | 44/48 | Bricolage 700 | -0.015em |
| Section (h2) | 26/32 | 32/40 | Bricolage 600 | -0.01em |
| Item (h3) | 20/26 | 22/28 | Bricolage 600 | 0 |
| Price | 20/26 | 22/28 | Bricolage 600, tabular | 0 |
| Lead | 18/28 | 20/32 | Instrument 400 | 0 |
| Body | 16/26 | 17/28 | Instrument 400 | 0 |
| Note (Rajesh's comments) | 16/24 | 16/24 | Instrument 500, `cobalt` | 0 |
| UI (buttons, labels, nav) | 16/24 | 16/24 | Instrument 600 | 0 |
| Small (captions, axis, legal line) | 14/20 | 14/20 | Instrument 400 | 0 |

- Nothing is smaller than 14. Sizes are set in `rem`. Everything is sentence case.
- `font-optical-sizing: auto`; `text-wrap: balance` on headings.
- **Tabular figures** (`font-variant-numeric: tabular-nums`): prices, durations, chart axis, day readout, position table, clock times, phone field. Not in running text. Both fonts contain the feature (checked in the files).
- **The rupee sign needs care.** I checked the Google font files: Instrument Sans has no ₹, and Bricolage keeps it in its `latin-ext` file. So every formatted amount goes through one `Money` component set entirely in Bricolage, and Bricolage loads `latin` and `latin-ext`. Format with `Intl.NumberFormat('en-IN')`: ₹4,999 and ₹2,00,000.
- Font download is about 139 KB. Preload only the two `latin` files.

## 4. Pages

Text in `[ ]` is a control. `(1)` is a chart marker. Home focal mark: the risk band in the chart.

### Home, 375

```
+-------------------------------------+
| EduFex      Courses  About  Contact |  56 high
+-------------------------------------+
| . . . . graph paper . . . . . . . . |
| Know what you can                   |  display, 3 lines
| lose before you                     |
| place the order.                    |
| I'm Rajesh. I trade Indian and US   |  lead
| stocks and teach small live online  |
| classes...                          |
| [See the courses]  Ask a question   |
|                                     |
| [ India example | US example ]      |  toggle, full width
| A losing trade: Tilvara Textiles    |  h2
| Illustrative example, not a         |  small
| recommendation                      |
| Day 15            Closed at ₹401.00 |
| |  |¦|               (3)      | 420 |
| |¦ ¦|  |¦|¦   (2)¦|¦          | 410 |  plot 240 high
| |¦      (1)######¦#|          | 400 |  ### = risk band
| |                  |¦|        | 390 |
| |                       |¦|   | 380 |
| Day 1                  Day 24       |
| ------------O---------------------- |  slider
| [1 Stop-loss] [2 Entry] [3 Exit]    |
| (3) Exit, day 15                    |  one note at a time
| The stop-loss sold at ₹402...       |
| v Read this trade as text           |
+-------------------------------------+
| Who is teaching                     |
| [photo placeholder 4:5, 240 wide]   |
| First paragraph of his story        |
| Read Rajesh's story                 |
|                                     |
| Four courses, in the order to       |
| take them                           |
| wk 1 +- Market foundations          |
|      |  summary                     |  52 px per week
|      |  Beginner, 4 weeks   ₹4,999  |
| wk 5 +- Reading price action        |
|      |  ...                         |
| wk11 +: Risk and position sizing    |  dashed = fits anywhere
| wk14 +- US stocks from India        |
| Compare the courses                 |
|                                     |
| How a class works                   |
| [chart stopped at day 10]           |
| 1 ...  2 ...  3 ...                 |
|                                     |
| Common questions                    |
| + question                          |
| + question                          |
+=====================================+
| Not sure where to start?            |  ink
| [Ask Rajesh a question]             |
| footer                              |
+-------------------------------------+
```

### Home, 1440

```
|<-------------------------- 1248 ------------------------------->|
 EduFex                                    Courses  About  Contact     72 high
 . . . . . . . . . . . . graph paper . . . . . . . . . . . . . . .
 Know what you can lose                          I'm Rajesh. I trade
 before you place the order.                     Indian and US stocks...
 (cols 1-8)                                      (cols 9-12)
                                                 [See the courses] Ask a question

 A losing trade: Tilvara Textiles      [ India example | US example ]
 Illustrative example, not a recommendation      Day 24  Closed at ₹388.00
 +------------------------ 930 ---------------+---- 294 --------+
 |  |¦|       (2)¦|                       420 | (1) Stop-loss   |
 | |¦ ¦|  |¦|¦    ¦|¦  (3)                410 |     note        |
 |        (1)########¦|---leader--------------+-(2) Entry       |
 |                   ¦|¦                  400 |     note        |
 |                      |¦|¦              390 | (3) Exit        |
 |                           ¦|           380 |     note        |
 | Day 1                        Day 24        |                 |
 | ---------------------------------O         |                 |
 +--------------------------------------------+-----------------+
 What limited the loss: ...                (body, max 65ch)
 v Read this trade as text

 [photo 4:5]   Who is teaching                                        photo cols 1-4
 (330 x 412)   First paragraph of his story, 65ch                     text cols 6-11
               Read Rajesh's story

 Four courses, in the order to take them
 (cols 1-4)                    (cols 5-12, 18 week axis)
                               1    4 5       10 11  13 14    18
 Market foundations            [=====]
 Beginner            ₹4,999
 Reading price action                 [=========]
 Intermediate        ₹9,999
 Risk and position sizing                        [- - -]   Fits anywhere in the path
 All levels          ₹5,999
 US stocks from India                                  [========]
 Intermediate       ₹11,999
 All four, one after another, take 18 weeks.   Compare the courses

 How a class works
 [chart stopped at day 10, cols 1-7]     1 step title, body           cols 9-12
  the rest of the plot is blank          2 ...
  "What would you do next?"              3 ...

 Common questions (cols 1-4)             + question                   cols 5-12
                                         + question
 ============================ ink to the end of the page =============
 Not sure where to start?                              [Ask Rajesh a question]
 footer
```

The learning path counts weeks and total from the API. `sort_order` sets the order. A course with `all_levels` gets the dashed bar and the line "Fits anywhere in the path". Rows link to the course. The bars have no gain, loss or marigold, and they step down the page, so they cannot be mistaken for a rising price.

### About, 375

```
| About Rajesh                (h1)    |
| headline (lead)                     |
| [photo placeholder, full width 4:5] |
| Story, paragraphs                   |
| How he trades                       |
|  approach title                     |  3 px cobalt line at left,
|  | body                             |  no boxes
| Markets he covers                   |
|  Indian stocks: body                |
|  US stocks: body                    |
| Rajesh's trading day                |
| [Winter hours | Summer hours]       |
| vertical 24 hour timeline (sec. 7)  |
| Vision                              |
| one sentence at h2 size             |
| Mission                             |
| one sentence, lead size             |
```

### About, 1440

```
 About Rajesh                                        [photo 4:5]
 headline (lead)                                     cols 9-12, starts
 Story in one 65ch column, cols 1-7                  level with the h1
 ...

 How he trades
      title, cols 1-4        body, cols 5-10         one row per point,
 ------------------------------------------------    1 px rule between
      title                  body

 Markets he covers    Indian stocks (cols 1-6)  |  US stocks (cols 7-12)

 Rajesh's trading day                          [Winter hours | Summer hours]
 horizontal 24 hour timeline, full 1248 (section 7)

 Vision sentence, h2 size, cols 1-9
 Mission, lead size, cols 4-10
```

Focal mark: the class block. "Vision" and "Mission" are real h2 headings.

### Courses, 375

```
| Courses                             |
| Market                              |
| [All] [India] [US]                  |
| Level                               |
| [All] [Beginner] [Intermediate]     |
| 4 courses                           |
| ----------------------------------- |
| Market foundations                  |
| summary                             |
| Price         ₹4,999                |
| Length        4 weeks, 18 lessons   |
| Level         Beginner              |
| Market        India                 |
| Format        ...                   |
| Before you start   ...              |
| View course                         |
| ----------------------------------- |
| next course                         |
```

### Courses, 1440

```
 Courses
 Market [All][India][US]     Level [All][Beginner][Intermediate]     4 courses

 Course                Market   Level     Length     Format    Before     Price
                                                               you start
 ------------------------------------------------------------------------------
 Market foundations    India    Beginner  4 weeks    ...       ...       ₹4,999
 summary                                  18 lessons
 ------------------------------------------------------------------------------
 ...
 Risk disclaimer
```

- A real `<table>` from 1024 up, with a hidden caption and `scope` on headers. Below 1024, a list of entries with `<dl>` pairs, two entries per row from 768. One React data source; CSS shows one and `display: none` hides the other from everyone.
- Columns at 1248: 330, 96, 130, 120, 210, 230, 132. Price is right-aligned. The course name is the link and covers the row with `::after`. Row hover is `cobalt-wash`.
- Focal mark: none. This page is for comparing.

### Course detail, 375

```
| All courses                         |
| Market foundations          (h1)    |
| description (lead)                  |
| ₹4,999 for the full course          |
| Length   4 weeks, 18 lessons        |
| Level    Beginner                   |
| Market   India                      |
| Format   ...                        |
| [Ask about this course]             |  jumps to the form
| Who it is for                       |
| ##Who it is not for##               |  highlighter stroke
| What you will be able to do         |
| Syllabus          Open all weeks    |
| - Week 1  title        5 lessons    |  first week open
|     lesson title          45 min    |
|     summary                         |
|     ! note to verify                |
| + Week 2  title        4 lessons    |
| How it runs (format details)        |
| Before you start (prerequisites)    |
| Questions about this course         |
| Ask about this course               |
| [form]                              |
| Risk disclaimer                     |
```

### Course detail, 1440

```
 All courses
 Market foundations                                   ₹4,999
 description, cols 1-8                                for the full course
                                                      Length, Level, Market, Format
 Who it is for          ##Who it is not for##         [Ask about this course]
 cols 1-4               cols 5-8                      cols 10-12, sticky at top: 24
                                                      until the form starts
 What you will be able to do     cols 1-8
 Syllabus                        cols 1-8
 How it runs                     cols 1-8
 Questions about this course     cols 1-8
 --------------------------------------------------------------------------------
 Ask about this course  cols 1-4      [form]  cols 6-11
 Risk disclaimer
```

Focal mark: the highlighter on "Who it is not for". Telling people when not to buy is the point worth marking.

### Contact

```
375                                     1440
| Ask Rajesh a question       |         Ask Rajesh a question        [form]
| what happens next           |         what happens next            cols 6-11
| [form]                      |         cols 1-4
```

Contact email and phone show under "what happens next" only when the API returns them. Focal mark: none until an error summary or the sent message appears.

### Other pages and shared parts

- **Legal pages:** one 65ch column, h1, date, then h2 sections. At the top, a 2 px ink box: "Draft text. Needs legal review before this site goes live." It stays until a lawyer approves the text.
- **404:** graph paper with eight candles, the fifth missing. The gap has a marigold outline (decorative, hidden from screen readers), which is this page's focal mark. h1, one sentence, two links.
- **Header:** wordmark "EduFex" in Bricolage 700, 22 px, ink, linking Home. Three links. Current page: `aria-current="page"` and a 2 px cobalt underline. Not sticky. First focusable item is "Skip to content".
- **Mobile navigation:** no menu button. Three short links fit beside the wordmark at 360 px (8 px side padding, 44 px high; measured from the fonts at 299 of 328 px). If text is enlarged, the links wrap to a second row. Nobody has to find a hidden menu.
- **Footer:** ink. Risk disclaimer first, at body size, max 65ch. Then links: Courses, About, Contact, Disclaimer, Privacy, Terms, Refunds (two columns on phones, one row on desktop), then "© {year} EduFex". No social icons without real accounts. On Home the closing question and the footer form one ink area.

## 5. Components

| Component | Default | Hover | Pressed | Disabled or busy |
|---|---|---|---|---|
| Main button | `cobalt`, `sheet` text, 48 high, 20 side padding | `cobalt-deep` | `cobalt-deep`, scale 0.98 | Keeps its colour, label changes, `aria-disabled="true"` |
| Main button on ink | `link-inv`, `ink` text | `paper` background | Scale 0.98 | Not used |
| Text link | `cobalt`, 1 px underline, offset 3 | `cobalt-deep`, 2 px underline | Same | Not used |
| Toggle and filter option | `sheet`, 1 px `control` border, ink text, 44 high | `cobalt-wash` | Same | Not used |
| Selected option | `ink` fill, `sheet` text, weight 600 | Same | Same | Not used |
| Text field | `sheet`, 1 px `control` border, 48 high, 12 padding | Border `ink` | Same | `paper` fill while sending, `readonly` |

All use the shared focus ring. There is one filled main button per screen, and no arrows on labels.

**Toggle and filters** are native radio groups in a `<fieldset>` with a visible legend, styled as joined segments (8 px radius on the outer corners only). Arrow keys work because they are radios.

### Course filter

- Matching rules come from `docs/api.md`: India and US include courses for both, Beginner and Intermediate include "All levels".
- Changes apply at once, update the URL with `replaceState`, and are announced by a polite live region: "2 courses".
- When a filter is on, "Clear filters" appears next to the count.
- **Empty result** replaces the list: "No course matches both choices." then "Try a different level, or ask Rajesh what he would suggest." with [Clear filters] and "Ask a question". Focus stays on the filter.
- With the four seeded courses, every combination returns at least one course. Test the empty state with a fixture.
- **No published courses** (an API failure stops the build instead, see `docs/api.md`)**:** "No courses are open right now." with "Ask a question".

### Syllabus

- Each week is a button inside an h3, with `aria-expanded` and `aria-controls`. Title at left, lesson count at right, plus/minus drawn as SVG.
- Week 1 starts open. Several weeks can be open. "Open all weeks" becomes "Close all weeks" when all are open.
- Lessons are indented 24 with a 1 px `rule` at left. Title, then duration in tabular figures at the right, then summary.
- A lesson `note` shows below in `ink-muted` with an information icon and the words "Check first:".
- Without JavaScript every week is open.

FAQ uses native `<details>` with the same look, all closed.

### Enquiry form

| Field | Label | Help text | Error |
|---|---|---|---|
| `name` | Your name | None | "Enter your name, at least 2 characters." |
| `email` | Email | "Rajesh replies here." | "Enter an email address like name@example.com." |
| `phone` | Phone (optional) | "Include the country code if you are outside India." | "Enter 7 to 15 digits." |
| `course_slug` | Course | Native select, first option "I'm not sure yet" | "Choose a course from the list." |
| `message` | Your question (optional) | "Up to 2,000 characters." Count shows after 1,800 | "Shorten this to 2,000 characters." |
| `consent` | "I agree that EduFex may store these details to answer my enquiry." Link: "Read the privacy policy" (outside the label) | Unticked by default, 24 px box | "Tick the box so EduFex can keep your details and reply." |

Labels sit above fields. 24 between fields. Use `autocomplete` (`name`, `email`, `tel`) and the right `type`. The course comes preselected on a course page and can be changed. The honeypot `website` sits off-screen with `aria-hidden="true"`, `tabindex="-1"` and `autocomplete="off"`.

| State | What happens |
|---|---|
| Invalid on send | Summary at the top of the form on `marigold-wash`, 2 px ink border, takes focus: "Fix 2 things to send your enquiry", each a link to its field. Fields get a 2 px ink border, an icon and bold text below, `aria-invalid` and `aria-describedby`. Check on send, then re-check a wrong field as it changes. API `fields` map to the same places. |
| Sending | Button reads "Sending enquiry". Fields are read-only and a second press does nothing. No spinner. |
| Sent | The form is replaced by a heading that takes focus: "Enquiry sent", with the text from section 9 and a 72 px marigold stroke under the heading. |
| Rate limited (429) | Same box as the summary: "Too many enquiries came from your network. Wait {n} minutes, then send again. Your answers are still here." Minutes come from `Retry-After`, rounded up; without the header say "a few minutes". |
| Offline, 500 or 10 s timeout | "Your enquiry was not sent. Check your connection and try again. Your answers are still here." If a contact email exists, add "Or write to {email}." The button returns to "Send enquiry". |
| Course list failed to load | The select shows only "I'm not sure yet" and the form still works. |

The API must send `Access-Control-Expose-Headers: Retry-After`, or the browser cannot read that header.

### Photo placeholder and testimonials

- **Photo:** 4:5 box, `cobalt-wash` fill, 1 px `control` border, the two diagonals in `rule`, and "Photo of Rajesh goes here" in small ink text. No silhouette.
- **Testimonial:** quote at lead size, name and course in small text, one per row at 65ch. No stars, avatars or carousel. Renders nothing while the list is empty.

## 6. Chart replay

### Examples

| | India (shown first) | US |
|---|---|---|
| Result | **The losing trade** | Reached its planned exit |
| Invented name, symbol | Tilvara Textiles, `TILVARA` | Quilmere Tools, `QUILMR` |
| Example account | ₹2,00,000 | $5,000 |
| Risk limit, 1% | ₹2,000 | $50 |
| Stop-loss decided | Day 9, after the close: ₹402 | Day 10, after the close: $163 |
| Entry | Day 10 open: ₹412 | Day 11 open: $168 |
| Risk per share | 412 − 402 = ₹10 | 168 − 163 = $5 |
| Shares | 2,000 ÷ 10 = 200 | 50 ÷ 5 = 10 |
| Position | 200 × 412 = ₹82,400 | 10 × 168 = $1,680 |
| Exit | Day 15, stop-loss at ₹402 | Day 20, planned exit at $178 |
| Loss | 200 × 10 = ₹2,000, equal to the plan | None |
| Axis | 380 to 420, step 10 | 160 to 180, step 5 |

**What limited the loss:** the stop-loss set the price to get out, and the share count was worked out from it, so reaching the stop cost exactly the planned 1%. Holding to day 24 (₹388) would have cost 200 × 24 = ₹4,800.

Searches found no listed company with either name. `QUILMR` has six letters, longer than NYSE and Nasdaq tickers use. Check both again before launch.

### Data

`[open, high, low, close]`, days 1 to 24.

```ts
const india = [
  [409,411,406.5,407.5],[407.5,409,404.5,405],[405,407,403.5,406.5],[406.5,411,406,410],
  [410,413.5,409,412.5],[412.5,413,408,408.5],[408.5,409.5,404,405.5],[405.5,409.5,405,409],
  [409,412,408,411.5],[412,415.5,411,414.5],[414.5,417.5,413.5,416.5],[416.5,417,411.5,412],
  [412,414,409,410],[410,411.5,405.5,406.5],[406,406.5,400.5,401],[401,403.5,398.5,399],
  [399,402.5,397.5,401.5],[401.5,402,396,396.5],[396.5,398,392.5,393.5],[393.5,397,392.5,396],
  [396,396.5,390,390.5],[390.5,391.5,386,387],[387,391,386.5,390],[390,391,387,388],
]
const us = [
  [178,179,175.5,176],[176,177,173.5,174],[174,175.5,172.5,175],[175,175.5,170.5,171],
  [171,172,167.5,168],[168,169,164.5,165],[165,167.5,164,167],[167,167.5,164,164.5],
  [164.5,166.5,164,166],[166,168,165.5,167.5],[168,170,167,169.5],[169.5,170,166.5,167],
  [167,168.5,165,168],[168,171.5,167.5,171],[171,173,170,172.5],[172.5,173,169.5,170],
  [170,173.5,169.5,173],[173,176,172.5,175.5],[175.5,176.5,173.5,174],[174,178.5,173.5,177.5],
  [177.5,179.5,176.5,179],[179,179.5,176,176.5],[176.5,178,174,174.5],[174.5,176.5,173.5,176],
]
```

Checked by script: 24 candles each; high and low contain open and close; all inside the axis; entry equals that day's open; no low touches the stop before the exit day; the stop and planned exit prices fall inside their exit candles; share counts are whole; the India loss equals the 1% limit. The developer should keep these as unit tests.

### Geometry

| | Wide (figure 560 and up) | Narrow (below 560) |
|---|---|---|
| `viewBox` | 930 × 424 | 328 × 280 |
| Plot | 864 × 384, top 16 | 276 × 240, top 16 |
| Price axis, right | 66 | 52 |
| Time axis, bottom | 24 | 24 |
| Slot per candle | 36 | 11.5 |
| Body width | 22 | 7 |
| Marker radius | 11 | 9 |

- `x = slot × (day − 0.5)`. `y = 16 + (max − price) ÷ (max − min) × plot height`. Render both SVGs and pick one with a container query, so there is no layout shift and no JavaScript needed.
- Lines use `vector-effect: non-scaling-stroke`. Axis labels and prices are HTML placed by percentage, so they stay 14 px at any scale.
- The figure has a solid `paper` background over the graph paper. At 1440 its four price steps are 96 px each and line up with the page grid.
- **Candles:** rising are hollow (`paper` fill, 1.5 `gain` outline), falling are solid `loss`. Shape carries the meaning without colour. A body is at least 2 high.
- **Annotations, 1.5 `cobalt`:** stop line solid, from the decision day to the exit day. Entry line dashed 6 4, from entry to exit. US planned exit line dashed 2 4, from entry to exit.
- **Risk band:** `marigold-wash`, from stop to entry price and from entry day to exit day, drawn behind the candles. Label "Risk: ₹10 a share" or "Risk: $5 a share", wide version only.
- **Markers:** `cobalt` circles with `sheet` numbers 1, 2, 3, which are the real order of events. Stop marker sits on the stop line. Entry and exit markers sit above that day's high by 18 wide, 14 narrow.
- **Notes:** at 1440, three fixed slots in the margin, with an elbow leader line from the active marker to its note. From 768 to 1439, three columns under the chart and no leader. Below 768, one note at a time, minimum height 152, so nothing jumps.

### Notes and copy

| | India | US |
|---|---|---|
| Title | "A losing trade: Tilvara Textiles" | "A trade that reached its exit: Quilmere Tools" |
| Before day 9 or 10 | "No order yet. First, find where the idea would be wrong." | Same |
| 1 Stop-loss | "This comes first. Price turned up near ₹404 twice, so a fall to ₹402 would mean the idea is wrong. The stop-loss goes there." | "This comes first. Price held at $164 three days in a row, so a fall to $163 would mean the idea is wrong. The stop-loss goes there." |
| 2 Entry | "200 shares at ₹412. Each share risks ₹10, so the planned loss is at most ₹2,000: 1% of a ₹2,00,000 example account." | "10 shares at $168. Each share risks $5, so the planned loss is at most $50: 1% of a $5,000 example account. The exit is also set now, at $178." |
| 3 Exit | "Price fell to the stop-loss and the shares were sold at ₹402. The trade lost ₹2,000, the amount planned before the order." | "Sold at $178, the price set on day 11. The plan decided this, not a feeling about how far it might go." |
| After the chart | "What limited the loss: the stop-loss and the number of shares, both chosen before buying. Held to day 24, the same shares would have lost ₹4,800." | "Same method as the losing trade: stop-loss first, then size. This one worked and the next may not. One trade proves nothing." |
| Small print, both | "Synthetic prices. Charges and tax are left out. In a fast market a stop-loss can fill at a worse price than planned, and the loss can be larger." | Same |

The US example never shows the money made, a percentage or a multiple of risk. It has no green text, no result total and no celebration. The notes are written neutrally, without "I bought", so nobody reads a made-up trade as Rajesh's own record.

### Behaviour

- **Start:** on load the chart finishes on day 24 with all notes showing. Candles after the chosen day are hidden, as they were on that day.
- **Slider:** a native `<input type="range" min="1" max="24" step="1">` under the plot. Visible label: "Drag to replay the chart day by day". Track 2 px `control`, thumb 28 px `cobalt` circle in a 44 px hit area. With plot width W and slot S, place it at `left: S/2 − 14px` and `width: W − S + 28px`, so the thumb sits under its candle.
- **Mouse and touch on the plot:** press or drag sets the day. Hovering does nothing. Use pointer capture after 6 px of sideways movement and `touch-action: pan-y`, so vertical scrolling still works over the chart.
- **Keyboard:** Left and Down go back a day; Right and Up go forward. Home and End go to day 1 and 24. Page Down and Page Up go to the previous and next note. Tab reaches the toggle, slider, three note buttons and the text version, in that order.
- **Note buttons** ("Stop-loss", "Entry", "Exit") jump to days 9, 10, 15 or 10, 11, 20. The one for the latest note reached has `aria-current="step"`.
- **Toggle:** switches the example and goes to day 24. The load animation does not run again.
- **Touching anything during the load animation** finishes it at once.

### Accessibility and narrow screens

- `<figure>` labelled by the title. Both SVGs are `aria-hidden="true"`.
- Slider: `aria-label="Day in the example"`, `aria-valuetext="Day 10 of 24, closed at ₹414.50. Entry."` The event name appears only on its day.
- A polite live region reads a note after a note button is pressed. It stays silent while the slider moves, since `aria-valuetext` already speaks.
- **Text version:** `<details>` titled "Read this trade as text", shown to everyone: all three notes, the closing line, the position sums, and a table of 24 days. It works without JavaScript. The table scrolls inside its own labelled, focusable box if needed.
- **At 360:** figure 328 wide. Toggle options share the full width. Note buttons are three equal columns of 104 with 8 gaps, 44 high, 14 px text. The risk band label is hidden because the entry note says the same. Single candles are never tap targets, so their 11.5 px width does not matter.

## 7. Trading day

A 24-hour line that **starts at 6 am and ends at 6 am the next day**, IST. The US session then stays in one piece, with a dashed "Midnight, next day" line crossing it.

| Lane | Block | IST | Style |
|---|---|---|---|
| Markets | NSE and BSE | 9:15 am to 3:30 pm | `ink` fill, `paper` text |
| Markets | NYSE and Nasdaq, New York winter time | 8:00 pm to 2:30 am | 2 px `ink` border, `control` diagonal hatching |
| Markets | NYSE and Nasdaq, New York summer time | 7:00 pm to 1:30 am | Same |
| Rajesh | Preparation, Indian market | 8:15 to 9:15 am | `cobalt-wash`, 1.5 `cobalt` border |
| Rajesh | Review and notes | 3:45 to 4:30 pm | Same |
| Rajesh | Class | 5:00 to 6:15 pm | `marigold`, 1.5 `ink` border (focal mark) |
| Rajesh | Preparation, US market | 6:30 to 7:00 pm | Same as other preparation |

Rajesh's own hours are placeholder seed data in `profile.trading_day`, to be replaced with real ones. Exchange hours are calculated in the web code. The block shows when the US market is open, not that Rajesh trades until 2:30 am.

**Daylight saving**

- Convert 09:30 and 16:00 `America/New_York` to `Asia/Kolkata` for a given date. Never hard-code an offset. Checked by script: 16 Dec 2026 gives 8:00 pm to 2:30 am; 15 Jul 2026 gives 7:00 pm to 1:30 am; the next changes are 14 Mar and 7 Nov 2027.
- A toggle offers "Winter hours in New York" and "Summer hours in New York". The current one is the default, worked out on the server and checked again in the browser.
- Line below: "New York is on winter time now. From 14 March 2027 the US session starts and ends an hour earlier in India." The date is calculated. In summer: "...an hour later in India."
- Sentence for both seasons: "US hours move because New York changes its clocks and India does not."

**Layout**

- **1024 and up:** horizontal, 52 px per hour at 1248. Hour labels every 3 hours ("6 am", "9 am"). Markets lane 56 high, Rajesh lane 56 high, 24 apart. Names and times sit inside blocks when they fit, otherwise below with a 1 px leader line; the two evening blocks go to two different label rows.
- **Below 1024:** vertical, 36 px per hour (864 total), 6 am at the top. Hour labels 44 wide, then three 32 px lanes (India, US, Rajesh), then labels in the remaining space as two 14/18 lines (name, time), level with the block's start. The gap between the review and class starts is 45 px, so labels do not collide. At 360, about 140 px remain for labels.
- **Key:** lane names are text. No colour-only legend.

**Text version:** the drawing is `aria-hidden`. A visible `<ol>` titled "The day in order" follows it, listing each block with its times, e.g. "8:00 pm to 2:30 am the next day: NYSE and Nasdaq regular session (New York winter time)". It updates with the toggle.

**Caption:** "Regular session hours, Monday to Friday, excluding exchange holidays and special sessions. All times are IST. The US session that starts on Friday ends on Saturday morning in India."

Both exchanges changed around their regular sessions this month: India's closing auction moved to after 3:30 pm on 7 December 2026 and US overnight trading began on 6 December 2026. Press and broker sources show the regular hours in the brief still hold. Confirm on the NSE, BSE, NYSE and Nasdaq sites before launch.

## 8. Motion

Default easing `cubic-bezier(0.2, 0, 0, 1)`. Only transform, opacity and SVG stroke move. No scroll-triggered animation, so **GSAP is not needed**.

| What | Trigger | Property | Time | Reduced motion |
|---|---|---|---|---|
| Candles draw in | Home load, once | `scaleY` 0 to 1 from the body's middle, and opacity | 240 each, 30 apart (930 total) | Complete at once |
| Stop, entry and exit lines | After candles, at 930 | `stroke-dashoffset`; dashed lines are revealed by a solid mask | 300 | Complete at once |
| Risk band, markers, notes | At 1,230 | Opacity | 250, together | Complete at once |
| Candle shown or hidden by scrubbing | Slider or drag | None, immediate | 0 | Same |
| Note appears | Its day is reached | Opacity | 200 | Immediate |
| Leader line | Active note changes | `stroke-dashoffset` | 250 | Immediate |
| Example switch | Toggle | Opacity, out then in | 120 + 200 | Immediate |
| Syllabus week, FAQ | Press | Space opens at once; content opacity; icon bar rotates 90° | 200 | Immediate |
| Course filter | Choice | Remaining rows slide to place (`translateY`), new rows fade | 250 | Immediate |
| US session moves | Season toggle | `translateX(±52px)`, or `translateY(±36px)` in the vertical layout | 400 | Immediate |
| Enquiry sent | API success | Message opacity; marigold stroke draws left to right | 200, then 350 | Complete at once |
| Button press | Pointer down | `scale(0.98)` | 100 | None |
| Hover colours | Hover | None, immediate | 0 | Same |

- The load sequence ends at 1.48 s and is the only motion a visitor does not cause. It uses CSS, so it does not wait for JavaScript. The headline, text and buttons are visible from the first paint and never animate.
- Button press is the one time under 200 ms besides the first half of the example switch: longer would feel slow.
- Reduced motion shows the same finished chart, with every control working.
- Use Motion for the filter, season and form changes, loaded only where used.

## 9. Copy

Headings and controls live in the web app. Anything marked *seed* goes into the database through the API.

**Home**
- h1 (*seed*, `profile.headline`): "Know what you can lose before you place the order."
- Lead (*seed*, `profile.short_bio`): "I'm Rajesh. I trade Indian and US stocks, and I teach small live online classes on reading charts and controlling risk."
- Buttons: "See the courses", "Ask a question"
- "Who is teaching" / link "Read Rajesh's story"
- "{Four} courses, in the order to take them" / "All {four}, one after another, take {18} weeks." / "Compare the courses"
- "How a class works" / on the stopped chart: "What would you do next?" / caption: "Classes use historical charts with the rest hidden. You plan the trade first, then see what happened."
- Class steps (*seed*): "Mark up the chart": "Everyone gets the same historical chart with the later days hidden." "Say where you would be wrong": "You choose a stop-loss and work out the number of shares before anything else." "Uncover the rest": "The group goes through what happened, and Rajesh comments on the plan rather than the result."
- "Common questions"
- "Not sure where to start?" / "Tell Rajesh what you already know and what confuses you." / "Ask Rajesh a question"

**About:** "About Rajesh", "How he trades", "Markets he covers", "Rajesh's trading day", "Vision", "Mission". Vision and mission are the brief's sentences (*seed*).
- Story opening (*seed*, placeholder): "I have traded for 12 years. I now spend more time deciding what I can lose than what I might make, and that is where my teaching starts."

**Courses:** "Courses" / "Compare what each course covers, how long it takes and what it costs."

**Course page:** "Who it is for", "Who it is not for", "What you will be able to do", "Syllabus", "How it runs", "Before you start", "Questions about this course", "Ask about this course". Under the price: "for the full course".

**Contact:** "Ask Rajesh a question" / "Rajesh replies by email with batch dates and answers. You do not pay anything on this site." / button "Send enquiry"

**Sent:** "Enquiry sent" / "Rajesh will reply to the email address you gave. If you do not see it, check your spam folder." / "Back to courses"

**404:** "This page is missing" / "The address may be wrong, or the page may have moved." / "See the courses", "Go to the home page"

**Unexpected page error:** "This page did not load" / "Your connection may have dropped. Try again in a moment." / button "Try again"

**Risk disclaimer** (*seed*, `site.short_disclaimer`, draft, needs legal review): "Trading involves risk, and you can lose money. EduFex teaches how markets and risk work. It does not give investment advice, tips, or buy or sell recommendations, and it promises no returns. Examples are for learning only."

**Words to avoid:** profit, returns (except in the disclaimer), success rate, proven, master, secret, live trading, limited seats. Say "live online class", never "live market".

## 10. Critique pass

What in the first plan could have belonged to any trading course site, and what changed:

| First plan | Problem | Now |
|---|---|---|
| Headline left, chart right | The standard product hero; the chart became an illustration | Headline runs above, the chart takes the full width with its notes in the margin |
| Winning trade first, losing one behind the toggle | Reads as a sales pitch and hides the honest part | The losing trade is the default |
| Course path as a rising line | Implies a rising price | Bars on a week axis, stepping down, with true lengths |
| Four course cards | The card row the brief bans, and hard to compare | A path on Home, a real table on Courses |
| Handwriting font, then italics, for notes | Costume, plus about 32 KB | Notes are known by cobalt, number and leader line |
| How a class works as a timeline | Third ruler on the site, so the idea became a pattern | The chart from the hero, stopped at day 10: the lesson itself |
| Grid paper on every page | Wallpaper | Home hero and 404 only |
| Play button, live "now" line on the trading day, sticky bar on phones | Extra parts that answered no need | Removed |
| Menu button on phones | Hides three links | Links always visible |
| Red field errors | Breaks the rule on loss red, and links mistakes with losing money | Ink border, icon, and one highlighted summary |
| "I bought 200 shares..." | Presents invented trades as his record | Neutral wording |
| Timeline from midnight to midnight | Cut the US session into two pieces | Starts at 6 am |

Two things still sit close to a common look, and I kept them on purpose. The sticky price panel on course pages is ordinary, but it is the fastest way to find the price. Thin rules and square corners can look like a newspaper; the wide chart, large left-aligned type and rounded controls keep it away from that. Check both in the Phase 4 screenshots.
