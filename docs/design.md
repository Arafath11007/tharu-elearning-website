# EduFex design plan

For developers to build from. `docs/brief.md` wins wherever this file disagrees, and its section 10 wins over the rest of the brief. Sizes are CSS pixels. Copy in quotes is final unless marked as seed text. Field names are those of `docs/api.md`.

## 1. Concept

**Sitting beside Rajesh while he marks up a chart.** Every page has a subject (the plot) and a place where he comments on it (the margin). The risk is marked before the reward, on the chart and in the copy.

How that becomes layout:

- **Every page draws its own content.** Home replays a trade. About opens with his experience in his own words and draws a line from each paper to its proof. Courses shows how many weeks a course takes in the time you have. A course page charts its own lessons. Take the content away and the drawing has nothing to show.
- **Plot and margin.** Wide pages use 9 columns for the subject and 3 on the right for notes or facts about it, where a chart keeps its price axis. On a phone, a note comes directly after the thing it explains. A margin with nothing useful to say stays empty.
- **Lengths are real.** A course is as wide as its weeks, a lesson bar as tall as its minutes, a session as long as its hours. No line, tick or number is there for decoration.
- **The first example loses.** The hero opens on a losing trade and explains what kept the loss small.
- **The teacher speaks first.** Facts about Rajesh are said plainly, in his own voice. Papers can be opened. What is missing is marked once, clearly, and never six times.
- **Read square, press round.** Plotted things, tables and panels have square corners. Things you can press or type in have an 8 px radius.

| Page | What you remember | Comes from | Marigold mark |
|---|---|---|---|
| Home | A losing trade you can replay | The teaching method | Risk band in the chart |
| About | "I have traded Indian and US stocks for 12 years" set very large, his papers with lines to their proof, then the next live time | `years_trading`, `credentials`, `milestones`, `schedule` | Highlighter on the next live time, when one exists |
| Courses | "How many hours a week do you have?" Every course is drawn at your answer, with the weeks in large type | `total_minutes` | None |
| Course | The course drawn as a chart, one bar per lesson | `modules[].lessons[]` | Highlighter on "Who it is not for" |
| Contact | What happens after you press send | The process | Error summary or sent message only |
| 404 | A chart with a candle missing | The error itself | Outline of the gap |

Everything else is quiet, left-aligned text on paper. Nothing is centred.

## 2. Tokens

### Colour

| Token | Hex | Use |
|---|---|---|
| `paper` | `#F3F6F9` | Page background |
| `ink` | `#10263F` | Text, video bars, footer and closing section |
| `cobalt` | `#2352D9` | Links, main button, annotations, live sessions, focus ring |
| `marigold` | `#F0A30A` | Highlighter stroke |
| `gain` | `#0F8065` | Rising candles only |
| `loss` | `#C2413B` | Falling candles only |
| `sheet` | `#FFFFFF` | Form fields, proof boxes, text on cobalt |
| `ink-muted` | `#4A5E75` | Secondary text, titles of empty slots |
| `rule` | `#CBD6E2` | Dividers (decorative) |
| `grid` | `#E2E9F0` | Graph paper and chart grid (decorative) |
| `control` | `#6B7F95` | Field and control borders, hatching, empty-slot borders |
| `cobalt-deep` | `#1A3FAD` | Hover and pressed state of cobalt |
| `cobalt-wash` | `#E3EAFB` | Hovered rows and weeks, Rajesh's working hours, photo tint |
| `marigold-wash` | `#FBE3B0` | Risk band, error summary |
| `ink-muted-inv` | `#B3C2D2` | Secondary text on ink |
| `link-inv` | `#A9BEFF` | Links and focus ring on ink |
| `rule-inv` | `#34506E` | Dividers on ink (decorative) |

Rules:

- **Solid cobalt means Rajesh himself:** his notes on a chart, and the times he is there live. Links and buttons are the only other use.
- Marigold is never text and never the only sign of something. One marigold mark per screen, named in section 1. If its content is missing, there is no mark.
- Gain and loss never appear outside candles. Trade results are written in ink.
- **Errors use no new colour:** a 2 px ink border, a warning icon and bold ink text that says what to fix. The error summary has a `marigold-wash` background, like a teacher marking work.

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
| `control` | `cobalt-wash` | 3.42 | 3 |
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

`cobalt` on `marigold` is 3.03 and is not used: the highlighter only sits behind ink text. `rule`, `grid` and `rule-inv` are decorative (1.35, 1.12 and 1.83). Nothing depends on seeing them.

### Space, shape and line

- **Spacing:** 4, 8, 12, 16, 24, 32, 48, 72, 96, 144. One graph cell is 24.
- **Gap between sections:** 72 on phones, 96 from 768, 144 before a page's main drawing from 1024. Sections are separated by space, not by a rule, unless a wireframe shows one.
- **Radius:** 8 for buttons, fields and toggles; 0 for everything else. No shadows anywhere.
- **Lines:** 1 for rules and grid; 1.5 for annotations, wicks, bar outlines and leaders; 2 for error borders, the current nav item and selected states; 3 for the focus ring.
- **Leader line:** the one connecting device. 1.5 `cobalt`, solid, ends in an 11 px dot that touches what it points to. It is used for chart notes, the photo caption and proof. A dashed or unfinished leader has a meaning; see the record in section 5.
- **Focus:** 3 px solid `cobalt`, offset 3 px, on `:focus-visible`. On ink use `link-inv`. On a solid cobalt block the 3 px gap keeps it visible. Never removed.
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

**Bricolage Grotesque** in two fixed cuts and **Instrument Sans**. The display cut is condensed and heavy, so a short sentence can fill eight columns like a headline on a wall, and a time of day can be as loud as a title. The text cut is open and normal width. No italics and no "handwriting" font.

| Name | Source | Settings | Size |
|---|---|---|---|
| `display` | Bricolage Grotesque | opsz 96, width 82, weight 700, static | 18.0 KB |
| `heading` | Bricolage Grotesque | opsz 24, width 100, weight 600, static | 18.4 KB |
| `body` | Instrument Sans | width 100, weight 400 to 700, variable | 27.2 KB |

Build the files once from the Google Fonts sources with `fontTools` (`instancer`, then `subset`), and load them with `next/font/local`. Keep U+0020 to 007E, U+00A0 to 00FF, ‘ ’ “ ” – … − and ₹, and the features `kern liga tnum mark ccmp locl calt`. The total is 64 KB; the variable files from `next/font/google` are 139 KB, or about 216 KB with the width axis. Keep the script and the OFL licence text beside the files. Preload all three.

| Style | Below 768: size/line | 768 to 1023 | 1024 and up | Font | Tracking |
|---|---|---|---|---|---|
| Display (Home h1, next live time) | 46/44 | 72/68 | 88/84 | `display` | -0.01em |
| Page title (other h1) | 40/40 | 64/62 | 72/70 | `display` | -0.01em |
| Section (h2) | 34/36 | 48/48 | 48/48 | `display` | -0.005em |
| Item (h3), price | 20/26 | 22/28 | 22/28 | `heading` | 0 |
| Opening (first paragraph of the story, course description) | 20/30 | 24/36 | 24/36 | `body` 400 | 0 |
| Lead | 18/28 | 20/32 | 20/32 | `body` 400 | 0 |
| Body | 16/26 | 17/28 | 17/28 | `body` 400 | 0 |
| Note (on the chart) | 16/24 | 16/24 | 16/24 | `body` 500, `cobalt` | 0 |
| UI (buttons, labels, nav) | 16/24 | 16/24 | 16/24 | `body` 600 | 0 |
| Small (captions, axis, legal line) | 14/20 | 14/20 | 14/20 | `body` 400 | 0 |

- Nothing is smaller than 14. Sizes are in `rem`. Everything is sentence case. `text-wrap: balance` on headings.
- **Fit, measured with the real files:** the second half of the Home headline is 819 wide at 88 before tracking, so it fits the 8-column width (824) on one line. "Wednesday, 7:30 pm" is 327 at 46, so the next live time uses **44** below 768. Longer course titles wrap; never shrink them to fit.
- **Tabular figures** (`tabular-nums`): prices, durations, axes, day readout, position table, clock times, phone field. Not in running text. All three cuts contain them (checked).
- **The rupee sign:** Instrument Sans has none; both Bricolage cuts do. Every formatted amount goes through one `Money` component set in `heading`. Format with `Intl.NumberFormat('en-IN')`: ₹4,999 and ₹2,00,000. For ₹ typed into seed or admin text, add a fourth `@font-face` for the body family that points to the `heading` file with `unicode-range: U+20B9`.
- **Durations** come from one formatter: 45 → "45 min", 60 → "1 h", 135 → "2 h 15 min".

## 4. Pages

Text in `[ ]` is a control. `(1)` is a chart marker.

### Home, 375

```
| EduFex      Courses  About  Contact |  56 high
+-------------------------------------+
| . . . . graph paper . . . . . . . . |
| Know what you can                   |  display 46/44, 3 lines
| lose before you place               |
| the order.                          |
| I'm Rajesh. I trade Indian and US   |  lead (short_bio)
| stocks, and I teach recorded...     |
| [See the courses]  Ask a question   |
|                                     |
| [ India example | US example ]      |
| A losing trade: Tilvara Textiles    |  h2
| Illustrative example, not a         |
| recommendation                      |
| Drag across the chart to replay it  |
| Day 15            Closed at ₹401.00 |
| |  |¦|               (3)      | 420 |
| |¦ ¦|  |¦|¦   (2)¦|¦          | 410 |  plot 240 high
| |¦      (1)######¦#|          | 400 |  ### = risk band
| |                  |¦|        | 390 |
| |                       |¦|   | 380 |
| Day 1                  Day 24       |
| Day in the example                  |  slider label
| ------------O---------------------- |
| [1 Stop-loss] [2 Entry] [3 Exit]    |
| (3) Exit, day 15                    |  one note at a time
| v Read this trade as text           |
|                                     |
| Who is teaching             (h2)    |
| [photo 4:5, 240 wide]               |
| first paragraph of story            |
| Experience   12 years of trading    |  facts, see below
| Markets      Indian stocks, US...   |
| First rule   Start with the loss    |
| Teaches      four course links      |
| Read Rajesh's story                 |
| See his experience and certificates |
|                                     |
| Four courses, in the order to       |
| take them                           |
| Each bar is one week...             |
| |=====   |  Market foundations      |  48 px per week; the bar's
| |======= |  4 weeks, 9 h            |  length is the study time
| |======  |  Beginner                |  that week, up to 76 px
| |=====   |  ₹4,999                  |
| |--------+--------------------------|
| |====    |  Reading price action    |
| |  ...6  |  ...                     |
| :[    ]  |  Risk and position sizing|  outlined, dashed line:
| :[    ]  |  Fits anywhere           |  fits anywhere
| |  ...5  |  US stocks from India    |
| Compare the courses                 |
|                                     |
| How a course works                  |
| [chart stopped at day 10]           |
| class_steps, one under another      |
|                                     |
| Common questions                    |
| + question                          |
+=====================================+
| Not sure where to start?            |  ink
| [Ask Rajesh a question]             |
| footer                              |
```

### Home, 1440

```
|<-------------------------- 1248 ------------------------------->|
 EduFex                                    Courses  About  Contact     72 high
 . . . . . . . . . . . . graph paper . . . . . . . . . . . . . . .
 Know what you can lose                          I'm Rajesh. I trade
 before you place the order.                     Indian and US stocks...
 (88/84, cols 1-8, two lines)                    (cols 9-12, last line level
                                                 with the headline's)
                                                 [See the courses] Ask a question
 A losing trade: Tilvara Textiles      [ India example | US example ]
 Illustrative example, not a recommendation      Day 24  Closed at ₹388.00
 Drag across the chart to replay it, day by day   (weight 600, ink)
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
 (408 x 510)   First paragraph of his story, 65ch                     text cols 6-12
               -----------------------------------------------
               Experience    12 years of trading                      label 144 wide,
               -----------------------------------------------        value in `heading`
               Markets       Indian stocks, US stocks                 22/28, 12 above and
               -----------------------------------------------        below, 1 px rules
               First rule    Start with the loss
               -----------------------------------------------
               Teaches       four course titles, links, 17/28
               Read Rajesh's story    See his experience and certificates

 Four courses, in the order to take them
 Each bar is one week at the suggested pace. Its height is the study time that week.

 |  ##       |     ## ##     |  [][]   |    ##       3 h
 |##########  |  ############ | [][][]  | ##########  2 h         160 high
 |########### |############### |[][][]  |############ 1 h
 +-----------+----------------+- - - - -+-------------
 |Market     |Reading price   |Risk and  |US stocks
 |foundations|action          |position  |from India
 |4 weeks,9 h|6 weeks, 12 h   |sizing    |5 weeks, 10 h
 |Beginner   |Intermediate    |Fits      |Intermediate
 |₹4,999     |₹9,999          |anywhere  |₹11,999
   277 wide      416              208        347
 All four, one after another, take 18 weeks at the suggested pace.   Compare the courses

 How a course works
 [chart stopped at day 10, cols 1-7]     step title, body             cols 9-12
  the rest of the plot is blank          step title, body
  "What would you do next?"              ...

 Common questions (cols 1-4)             + question                   cols 5-12
 ============================ ink to the end of the page =============
 Not sure where to start?                              [Ask Rajesh a question]
 footer
```

**Who is teaching** is a `<dl>` filled from the API: `years_trading`, `markets[].title`, `approach[0].title` and the course titles. A row with no data does not render. Values are 20/26 on phones, with the label above the value.

768: the headline takes the full width, the lead goes below it, notes sit under the chart in three columns. From 768 to 1023 the path uses the phone layout with bars up to 300 long and the text starting at 332; from 1024 it uses the wide one.

**The learning path.** Column width is the course's length, so no two need match and nobody has to be told which course is longest. At 1248 one week is 69.3 wide.

- `grid-template-columns: {duration_weeks}fr ...`, in `sort_order`. One bar per week, 12 px apart, solid `ink`; height is the sum of that module's `duration_minutes`. The scale runs from 0 to the next full hour above the busiest week, 160 px tall, with a `rule` line and a small label ("2 h") at each hour on the right edge.
- 1.5 ink baseline, 1.5 ink line at each course's left edge running down past its text. Text is 12 px in from that line.
- A course with `all_levels` has outlined bars, a dashed baseline and "Fits anywhere".
- The title is the link and covers its column with `::after`. Hover: column `cobalt-wash`.
- Bars are `aria-hidden`; the text beside them carries the facts. The list is an `<ol>`.
- If a course has more modules than `duration_weeks`, use the larger number. If a row would pass 20 weeks, start a new row at the same scale. If any column would be under 160 wide, use the phone layout at every width.
- Bars are always the same colour and stand on one baseline, so they cannot be read as a price.
- The page needs each course's modules, so the server requests `/courses/{slug}` for each course at build time.

### About, 375

```
| About Rajesh                (h1)    |
| [photo, full width 4:5]             |
| |Placeholder photo|                 |  caption inside the image
| Opening paragraph, 20/30            |
| rest of the story                   |
| On this page: Experience and        |
| certificates, How he trades,        |
| Weekly timetable                    |
|                                     |
| I have traded               (h2)    |  46/44, id="record"
| Indian and US                       |
| stocks for 12 years.                |
| Indian stocks               (h3)    |
|   body                              |
| US stocks                   (h3)    |
|   body                              |
|                                     |
| {group}                     (h3)    |  only groups with a real entry
| {title}                             |
| Certificate, issued {date}          |
|  |                                  |  solid leader, 24 high
| +-o-------------------------------+ |
| | You can check this              | |
| | Open the document (PDF)         | |
| +---------------------------------+ |
|                                     |
| +- - - - - - - - - - - - - - - - -+ |
| | Not published yet       (h3)    | |  one box for all empty slots
| | Rajesh's history and papers...  | |
| | Career history to be added      | |  41 high each
| | Teaching history to be added    | |
| | Registration to be added ...    | |
| +- - - - - - - - - - - - - - - - -+ |
| Trading results are not shown...    |  small
|                                     |
| How he trades               (h2)    |
| When you can reach Rajesh live      |  id="timetable"
| Next live session                   |
| ##Thursday, 7:30 pm##               |  44/44, highlighter
| Rajesh's week               (h3)    |
| [Mon][Tue][Wed][Thu][Fri][Sat][Sun] |
| vertical 24 hour timeline (sec. 7)  |
| v Read the week as text             |
| Vision / Mission                    |
```

### About, 1440

```
 About Rajesh (72/70)
 [photo 4:5]      Opening paragraph, 24/36, cols 5-11
 cols 1-4         rest of the story, 65ch, cols 5-10
 408 x 510        On this page: Experience and certificates, How he trades, Weekly timetable
 |Placeholder photo|

 I have traded Indian and                                                 id="record"
 US stocks for 12 years.                     h2 in `display` 88/84, max 1036 wide

 Indian stocks, cols 1-6                     US stocks, cols 7-12         48 above

 {group}             <- h3, only when it has a real entry. 48 above, 8 below
 -----------------------------------------------------------------------------------
 {title}                         ------------------o  +---------------------------+
 Certificate, issued {date}                           | You can check this        |
                                                      | {issuer}, no. {identifier}|
                                                      | Open the document (PDF)   |
                                                      | Check with the issuer     |
                                                      +---------------------------+
 claim: cols 1-5                 leader: cols 6-7     proof: cols 8-12

 +- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -+
 | Not published yet        Career history     Teaching history   Registration     |
 | Rajesh's history...      to be added        to be added        to be added      |
 |                          Certificate        Education          Documents        |
 |                          to be added        to be added        to be added      |
 +- - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -+
 Trading results are not shown. Past results say little about what you would make or lose.

 How he trades (h2 at item size)
 {title} at 48/48, cols 1-6                  {body}, cols 8-12, level with the title's
 {title}                                     first line. 48 between points, no rules.

 When you can reach Rajesh live                                           id="timetable"
 Next live session
 ##Thursday, 7:30 pm##  (88/84)                       Live sessions are for students...
 Live class, until 8:30 pm IST                        Not a student yet? Ask a question
 Rajesh's week      [Mon][Tue][Wed][Thu][Fri][Sat][Sun]
 horizontal 24 hour timeline, full 1248 (section 7)

 Vision   (h2 at item size) sentence at 48/52 `display`, cols 1-10
 Mission  (h2 at item size) lead size, cols 5-11
```

768: photo cols 1-3 beside the opening; proof rows use cols 1-4 for the claim and 5-8 for the proof with a 24 px leader between; the empty box lists its slots in two columns; the timeline is vertical.

**Why About and not a separate page.** His story, his experience and his papers answer one question: should I learn from him? The anchors `/about#record` and `/about#timetable` can be linked from anywhere, and the record can move to its own page later without a redesign.

`markets` has no heading of its own: the two markets explain the sentence above them. "How he trades", "Vision" and "Mission" are real h2 headings. If `approach` is empty, its section does not render.

### Courses, 375

```
| Courses                     (h1)    |
| Compare what each course covers...  |
| Market  [All] [India] [US]          |
| Level   [All][Beginner][Intermediate]
| 4 courses                           |
|                                     |
| How many hours a week do            |  h2, 34/36
| you have?                           |
| [Suggested][ 1 ][ 2 ][ 3 ][ 5 ]     |  48 high, directly above the list
| =================================== |  1.5 ink
| Market foundations          (h3)    |
| summary                             |
| #### #### #### ####                 |  one cell = one week, 28 high
| 4 weeks                             |  `display` 34/36
| 4 h 51 min in 19 lessons            |
| ₹4,999                              |
| How you study                       |
| Recorded, at your own pace          |
| Level, market                       |
| Beginner, India                     |
| Before you start                    |
| None. You need a phone...           |
| =================================== |
```

### Courses, 1440

```
 Courses (72/70)                                    Market [All][India][US]
 Compare what each course covers...                 Level  [All][Beginner][Intermediate]
 cols 1-5                                           cols 7-12
                                                    4 courses   Clear filters   (16 below)

 How many hours a           [Suggested][ 1 ][ 2 ][ 3 ][ 5 ]
 week do you have? (48/48)  56 high, `heading` 22/28, 24 side padding
 ==================================================================================== 1.5 ink
 Market foundations         [##][##][##][##]  4 weeks                          ₹4,999
 summary                    40 high           48/48 `display`
                            4 h 51 min in 19 lessons
                            How you study    Level, market    Before you start
                            Recorded, at     Beginner,        None. You need a phone or
                            your own pace    India            computer and a notebook.
 ====================================================================================
 Reading price action       [##][##][##][##][##][##]  6 weeks                  ₹9,999
 ...
 ====================================================================================
 Weeks count lesson time only. Practice on your own charts takes longer.
```

- One `<ul>` of courses at every width, laid out with grid; the separate table and phone list go. Each course is an `<li>` with an h3 link and a `<dl>`.
- **1344 and up** (full 1248 content): columns 396, 1fr, 120, gap 24. The name and summary span both rows of the right side, so a long summary adds no gap. Facts sit under the weeks in three columns, 168, 144 and the rest, 16 above. They line up from course to course, so they can still be compared. 24 above and 32 below each course. Price at the right, top, in `heading`.
- **768 to 1343:** name, summary and price on top (price right), then weeks and facts at full width, facts in three columns. The three-column layout does not fit here: at 1024 it leaves 364 px for 440 px of week cells.
- The name is the link and covers the course with `::after`. Hover is `cobalt-wash`.
- The risk disclaimer is in the footer only. The brief asks for a second one on course pages, not here.

### Course detail, 375

```
| All courses                         |
| Reading price action        (h1)    |
| description                         |
| ₹9,999 for the full course          |
| [Ask about this course]             |  jumps to the form
| You pay nothing on this site.       |
|                                     |
| 27 lessons, 10 h 33 min     (h2)    |
| Each bar is one lesson...           |
| lesson chart, 200 high              |
| [1 ][2 ][3 ][4 ][5 ][6 ]            |
| ▮ Video ▯ Exercise ▤ Reading ▮ Live |
| Open all weeks                      |
| + Week 1  title                     |  the syllabus joins the chart,
|   4 lessons, 1 h 13 min             |  no heading between them
| + Week 2 ...                        |
|                                     |
| Facts, then the risk disclaimer     |  small
|                                     |
| What you will be able to do         |
| outcomes in `heading` 20/26, rules  |
|                                     |
| Who it is for                       |
| ##Who it is not for##               |
|                                     |
| How you study                       |
| Before you start                    |
| Questions about this course         |
| Ask about this course               |
| what happens next, then [form]      |
```

### Course detail, 1440

```
 All courses
 Reading price action (72/70, cols 1-9)               | ₹9,999
 description, 24/36, cols 1-8                         | for the full course
                                                      | [Ask about this course]
 27 lessons, 10 h 33 min (h2)                         | You pay nothing on this site.
 lesson chart, 864 x 240                              | Suggested pace, How you study,
 [Week 1][Week 2 ][Week 3 ][Week 4 ][Week 5 ][Week 6] | Level, Market
 key, busiest week               Open all weeks       | -----------------------------
 -----------------------------------------------      | Risk disclaimer, small,
 + Week 1  title          4 lessons, 1 h 13 min       | `ink-muted`
 + Week 2  title          5 lessons, 2 h 8 min        | (cols 10-12, sticky, top 24,
 ...                                                  |  until the form starts)

 What you will be able to do     cols 1-9, two columns of `heading` 22/28,
 ---------------------   ---------------------   1 px rule above each, 16 and 24 padding
 outcome                 outcome

 Who it is for, cols 1-4     ##Who it is not for##, cols 5-8
 How you study, cols 1-5     Before you start, cols 6-9      (h2 each, side by side)
 Questions about this course     cols 1-9
 --------------------------------------------------------------------------------
 Ask about this course  cols 1-4                      [form]  cols 6-11
 what happens next
```

Each part looks like what it is: a chart with its outline, a set of statements, two lists side by side, then questions. Only "Who it is for" and "How you study" use dash lists.

768: facts run as a 4-column row under the syllabus with the disclaimer below, and the button is not sticky. "How you study" and "Before you start" sit side by side from 768.

**Risk disclaimer:** `short_disclaimer` once on the page, in the price panel, so it stays beside the price and the button while the visitor reads. The footer has its own. It is not repeated after the form.

### Contact

```
375                                     1440
| Ask Rajesh a question       |         Ask Rajesh a question        [form]
| (1) You send this form.     |         (1) ...                      cols 6-11
| (2) Rajesh replies by email |         (2) ...
| (3) You decide.             |         (3) ...   cols 1-4
| [form]                      |
```

The steps are an `<ol>` with the chart's marker circles (22 px, `cobalt`, `sheet` number). This is a true sequence. The same list heads the form on course pages. `contact_email` and `contact_phone` show under it only when the API returns them.

### Other pages and shared parts

- **Legal pages:** text from `docs/legal-copy.md`. One 65ch column, h1, then h2 sections. At the top, a 2 px ink box: "Draft text. Needs legal review before this site goes live." It stays until a lawyer approves the text.
- **404:** graph paper with eight candles, the fifth missing. The gap has a marigold outline (decorative, hidden from screen readers). h1, one sentence, two links.
- **Header:** wordmark "EduFex" in `display`, 24 px, ink, linking Home. Three links. Current page: `aria-current="page"` and a 2 px cobalt underline. Not sticky. First focusable item is "Skip to content".
- **Mobile navigation:** no menu button. Three short links fit beside the wordmark at 360 (wordmark 58, links 166 plus 48 of padding, in 328). If text is enlarged, the links wrap to a second row, and a third when the text is doubled.
- **Footer:** ink. Wordmark and `tagline`, risk disclaimer at body size, max 65ch. Then links: Courses, About, Contact, Disclaimer, Privacy, Terms, Refunds (two columns on phones, one row on desktop), then "© {year} EduFex". No social icons without real accounts. On Home the closing question and the footer form one ink area.
- **Link preview:** one static 1200 × 630 PNG for every page (`opengraph-image`), since most links will be shared on WhatsApp. Graph paper, the Home headline in `display` 88/84 at 64 from the left and top, the India chart's 24 candles with its risk band across the lower half, "EduFex" at the bottom left. No photo, no price labels, no result. Keep it under 300 KB. Alt: the headline.
- **No fake controls.** Nothing on the site looks like a play button, a buy or enrol button, a login or a chat. A lesson is text, never a link. "Pause", "watch" and similar words appear only in sentences about studying, never as controls.

## 5. Components

| Component | Default | Hover | Pressed | Disabled or busy |
|---|---|---|---|---|
| Main button | `cobalt`, `sheet` text, 48 high, 20 side padding | `cobalt-deep` | `cobalt-deep`, scale 0.98 | Keeps its colour, label changes, `aria-disabled="true"` |
| Main button on ink | `link-inv`, `ink` text | `paper` background | Scale 0.98 | Not used |
| Text link | `cobalt`, 1 px underline, offset 3 | `cobalt-deep`, 2 px underline | Same | Not used |
| Toggle, filter, weekday, week button | `sheet`, 1 px `control` border, ink text, 44 high | `cobalt-wash` | Same | Not used |
| Selected option | `ink` fill, `sheet` text, weight 600 | Same | Same | Not used |
| Text field | `sheet`, 1 px `control` border, 48 high, 12 padding | Border `ink` | Same | `paper` fill while sending, `readonly` |

All use the shared focus ring. There is one filled main button per screen, and no arrows on labels.

**Toggles, filters, pace and weekday** are native radio groups in a `<fieldset>` with a visible legend, styled as joined segments (8 px radius on the outer corners only). Arrow keys work because they are radios.

### The record

**The statement.** The h2 is built from `years_trading`: "I have traded Indian and US stocks for {years_trading} years." ("1 year" for 1.) It is in the first person, like his story, so it is clear whose words they are and needs no label. `display` style, full ink, no highlighter, no counter and no plus sign. If `years_trading` is 0, the h2 is "Experience and certificates" at section size.

**Markets** follow in two columns from `markets`.

**Real entries** come next. Each is a claim on the left; if there is proof, a line connects it to a box on the right.

| State | When | Claim | Line and proof |
|---|---|---|---|
| Can be checked | `is_placeholder` false and there is a `document_url`, `verify_url` or `evidence_url` | `title`, ink. Kind, then years or dates. `body` | Solid `cobalt` leader ending in a dot on a `sheet` box with a 1.5 `cobalt` border: "You can check this" in bold, issuer and number, links |
| Credential without a file | Not a placeholder, no link, from `credentials` | Same | No line or box. Issuer and number, then the link "Ask Rajesh for a copy" to Contact |
| History without a file | Not a placeholder, no link, from `milestones` | Same, across cols 1-8 | Nothing |

Groups, in this order, each with an h3 and only when it has a real entry: Experience (`career`, `teaching`), Registrations (`registration`), Certificates and education (`certificate`, `education`, `membership`), Track record (`record`). When at least one entry can be checked, a line above the groups says "Where there is a paper behind an entry, you can open it here."

**Empty slots** share one box at the end, so they are stated once:

- 1.5 dashed `control` border, no fill, 24 padding (16 on phones), 48 above. h3 "Not published yet", then "Rajesh's history and papers will go here. Nothing in this box is a qualification."
- Beside it (below it on phones) a list with one item per placeholder kind: "Career history to be added", "Teaching history to be added", "Registration to be added", "Certificate to be added", "Education to be added", "Membership to be added", "Documents to be added". `ink-muted`, weight 600, 16/24, 1 px `rule` above, 8 padding. Three columns from 1344, two from 768 to 1343, one below.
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
- Rows are `<li>` in a `<ul>` per group, 1 px `rule` above each, 24 padding. Lines are `aria-hidden`.
- Test fixtures need a real entry with and without links, an expired one, and a placeholder with `issuer` filled in to prove it stays hidden. Never put fixtures in the seed.

### The photo

- **Crop:** 4:5, `object-fit: cover`, `object-position: 50% 20%`. Source at least 1000 × 1250, head and shoulders, eyes about a third from the top, plain background, calm expression. Nobody pointing, no screens, charts, money or suit-and-skyline picture.
- **Treatment:** one tone, so a stock picture and a later phone picture both belong. Container `cobalt-wash`; image `filter: grayscale(1) contrast(1.08)` and `mix-blend-mode: multiply`. Square corners, no border, no frame, no cut-out, no tilt. The container uses `isolation: isolate`. Forced colours mode shows the plain image.
- **Caption while `photo_is_placeholder` is true:** "Placeholder photo", small ink text on a solid `paper` strip (4 × 8 padding) at the bottom left **inside** the picture, so a crop or a screenshot keeps it. It appears everywhere the photo does.
- **Alt text while it is a placeholder** is fixed: "Placeholder portrait, not Rajesh". `photo_alt` is ignored until the flag is false, and is required in the admin then.
- **Never** use a placeholder in the social sharing image, the structured data for `Person`, or beside a quote. Do not write "Rajesh" in its file name or beside it as a name label.
- **No URL:** 4:5 box, `cobalt-wash` fill, 1 px `control` border, the two diagonals in `rule`, and "Photo of Rajesh goes here" in small ink text. No silhouette.
- **Loading:** `next/image`, `sizes="(min-width: 1024px) 408px, 100vw"`, lazy on Home, eager on About. Credit and licence are in `docs/credits.md`.

### Time to finish

The Courses page answers "how long would this take me?" This is the page's one idea, so it has the h2, the largest control and the largest figures.

- Legend, which is also the h2: "How many hours a week do you have?" Choices "Suggested" (default), "1", "2", "3", "5"; accessible names "Suggested pace", "1 hour" and so on. Stored in the URL as `pace=2`. 56 high with `heading` 22/28 from 768, 48 high and 18/24 on phones, where "Suggested" is 1.9 times as wide as each number.
- It sits directly above the list, below the filters, so the answer changes next to the finger.
- Weeks = `duration_weeks` at the suggested pace, otherwise `ceil(total_minutes ÷ 60 ÷ hours)`, at least 1.
- One solid `ink` cell per week with a 2 px gap. The scale is the same for every course and every choice: `W` is the longest course at 1 hour a week. Cell pitch is `min(48, floor(440 ÷ W))` from 1344, `min(48, floor(540 ÷ W))` from 768 to 1343 and `min(48, floor(content width ÷ W))` on phones. With the seeded courses `W` is 11: pitch 40, 48 and 29 to 31.
- Cells are 40 high (28 on phones). The answer follows the last cell, 12 away, in `display` 48/48: "5 weeks". On phones it goes below the cells at 34/36. Below it in small text: "4 h 51 min in 19 lessons".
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

### The lesson chart

A course seen the way a trader sees volume: one bar per lesson, as tall as it is long. Four courses give four different shapes.

| | 1024 and up | Below 768 (768 to 1023 fills its width) |
|---|---|---|
| Plot | 864 × 240 | 276 × 200 |
| Minutes axis, right | 66 | 52 |
| Space between weeks | 8, with a 1 px `control` line at each week's start | 4, same line |
| Bar | 60% of its slot, at most 28 wide | 60%, at least 3 |

- Slot = (plot width − spaces) ÷ lessons. 18 to 36 lessons give slots of 46 to 23 wide, and 14 to 7 on a phone.
- Axis: steps of 10 minutes when the longest lesson is 40 or less, 15 when it is 75 or less, otherwise 30. The top is the longest lesson rounded up to a step, so the tallest bar always fills most of the plot. A `rule` line and label at each step. The four seeded courses top out at 40, 75, 60 and 40.

| `kind` | Bar | Word |
|---|---|---|
| `video` | Solid `ink` | Video |
| `exercise` | 1.5 `ink` outline, `paper` inside | Exercise |
| `reading` | 1.5 `ink` outline, 1.5 `ink` lines every 5.5, like lines of text | Reading |
| `live` | Solid `cobalt` | Live |

- The key lists only the kinds present. Video and live differ in colour, so a live bar also has a small dot above it, and the syllabus names every kind in words.
- **Week buttons** stand under their bars, same width, labelled "Week 3" (wide) or "3" (phone). Name: "Week 3, 5 lessons, 2 h 3 min". Hover or focus gives that week a `cobalt-wash` band and replaces the line under the key with "Week 3: {title}, 5 lessons, 2 h 3 min". Otherwise that line reads "Busiest week: week 4, 2 h 23 min."
- Pressing one opens that week in the syllabus, scrolls to it and moves focus to its heading button. Scrolling is smooth, or instant with reduced motion.
- If a week button would be narrower than 44, show week numbers as plain labels instead. Without JavaScript the buttons are links to `#week-3`.
- The drawing is `aria-hidden`; the syllabus is its text equivalent. Single bars are not targets. A course with no lessons shows no chart, and the syllabus says "The syllabus is being prepared. Ask for the outline."

### Syllabus

- Each week is a button inside an h3, with `aria-expanded` and `aria-controls`. "Week 1" and the title at left, "5 lessons, 1 h 44 min" at right (below the title on phones), plus/minus drawn as SVG.
- The list follows the lesson chart directly and has no visible h2; the chart's heading covers both. `aria-label="Syllabus"` on the list.
- All weeks start closed, so the chart and the whole outline fit on one desktop screen. Several weeks can be open. "Open all weeks" becomes "Close all weeks" when all are open.
- Lessons are indented 24 with a 1 px `rule` at left. Title in weight 600, then the kind's small bar (8 × 16) with "Video, 24 min" in small text, then summary. Titles are not links and nothing looks like a player.
- Live lessons read "Live, 60 min" and add "Rajesh confirms the date by email".
- A lesson `note` shows below in `ink-muted` with an information icon and the words "Check first:".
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

Asking is the only action on the site, so the page says what it leads to before the form: the three steps in section 9.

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
| Invalid on send | Summary at the top of the form on `marigold-wash`, 2 px ink border, takes focus: "Fix 2 things to send your enquiry", each a link to its field. Fields get a 2 px ink border, an icon and bold text below, `aria-invalid` and `aria-describedby`. Check on send, then re-check a wrong field as it changes. API `fields` map to the same places. |
| Sending | Button reads "Sending enquiry". Fields are read-only and a second press does nothing. No spinner. |
| Sent | The form is replaced by a heading that takes focus: "Enquiry sent", with the text from section 9 and a 72 px marigold stroke under the heading. |
| Rate limited (429) | Same box as the summary: "Too many enquiries came from your network. Wait {n} minutes, then send again. Your answers are still here." Minutes come from `Retry-After`, rounded up; without the header say "a few minutes". |
| Offline, 500 or 10 s timeout | "Your enquiry was not sent. Check your connection and try again. Your answers are still here." If a contact email exists, add "Or write to {email}." The button returns to "Send enquiry". |
| Course list failed to load | The select shows only "I'm not sure yet" and the form still works. |

### Testimonials

Quote at lead size, name and course in small text, one per row at 65ch. No stars, avatars or carousel. Renders nothing while the list is empty.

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
- **Slider:** a native `<input type="range" min="1" max="24" step="1">` under the plot. Its visible `<label>` is "Day in the example" and is also its accessible name, so do not add an `aria-label`. Its `aria-describedby` points to the line in the chart header: "Drag across the chart to replay it, day by day" (phones: "Drag across the chart to replay it"). There is no help text below the slider. Track 2 px `control`, thumb 28 px `cobalt` circle in a 44 px hit area. With plot width W and slot S, place it at `left: S/2 − 14px` and `width: W − S + 28px`, so the thumb sits under its candle.
- **Mouse and touch on the plot:** press or drag sets the day. Hovering does nothing. Use pointer capture after 6 px of sideways movement and `touch-action: pan-y`, so vertical scrolling still works over the chart.
- **Keyboard:** Left and Down go back a day; Right and Up go forward. Home and End go to day 1 and 24. Page Down and Page Up go to the previous and next note. Tab reaches the toggle, slider, three note buttons and the text version, in that order.
- **Note buttons** ("Stop-loss", "Entry", "Exit", with their number) jump to days 9, 10, 15 or 10, 11, 20. The one for the latest note reached has `aria-current="step"`.
- **Toggle:** switches the example and goes to day 24. The load animation does not run again.
- **Touching anything during the load animation** finishes it at once.

### Accessibility and narrow screens

- `<figure>` labelled by the title. Both SVGs are `aria-hidden="true"`.
- Slider: named by its visible label. `aria-valuetext="Day 10 of 24, closed at ₹414.50. Entry."` The event name appears only on its day.
- A polite live region reads a note after a note button is pressed. It stays silent while the slider moves, since `aria-valuetext` already speaks.
- **Text version:** `<details>` titled "Read this trade as text", shown to everyone: all three notes, the closing line, the position sums, and a table of 24 days. It works without JavaScript. The table scrolls inside its own labelled, focusable box if needed.
- **At 360:** figure 328 wide. Toggle options share the full width. Note buttons are three equal columns of 104 with 8 gaps, 44 high, 14 px text. The risk band label is hidden because the entry note says the same. Single candles are never tap targets, so their 11.5 px width does not matter.

## 7. Rajesh's week and the trading day

Two answers in one section: when a student can reach him, then what a chosen day looks like.

### When you can reach Rajesh live

Live blocks are `schedule` entries of kind `live_class` or `live_questions`.

**Next live session**, worked out in `Asia/Kolkata` whatever the visitor's time zone:

1. Take live blocks where `is_placeholder` is false.
2. For each, list its sessions from yesterday to 7 days ahead. `weekdays` is the day it starts. If `end` is not later than `start`, it ends the next day.
3. Drop sessions that have ended. The one that starts first is the next live session. If `start` ≤ now < `end`, it is on now.

| State | Large line (`display`) | Line below |
|---|---|---|
| Later this week | "Thursday, 7:30 pm" | "17 December. {label}, until 8:30 pm IST" |
| Tomorrow | "Tomorrow, 7:30 pm" | Same, with the date |
| Today | "Today, 7:30 pm" | "{label}, until 8:30 pm IST" |
| On now | "On now, until 8:30 pm" | "{label}. Times are IST" |
| Only example blocks | No large line and no highlighter. h3: "Live hours are not set yet" | "The week below shows example hours only. Ask a question and Rajesh replies by email." |
| No live blocks | No large line. "No live hours are listed." | "Ask a question and Rajesh replies by email." |

- Beside it (below it on phones): "Live sessions are for students on a course that includes them." then "Not a student yet? Ask a question", linking to Contact. No join button and no countdown.
- If real live blocks exist, one line lists them all: "Every week: Tuesday and Thursday 7:30 to 8:30 pm, Saturday 6 to 7 pm." Add a block's `note` after its time.
- The page is static, so the browser works out the large line after it loads, and again every minute and when the tab becomes visible. The server renders the weekly list and keeps the space for the large line, so nothing jumps. Without JavaScript the weekly list is enough.
- The result is not in a live region, since it changes by itself.

Checked by script against the example times, as if they were real: Wednesday 16 December 2026 at 3 pm gives Thursday 7:30 pm; Thursday 7:45 pm gives on now; Thursday 8:30 pm gives Saturday 6 pm; Saturday 7 pm gives Tuesday 7:30 pm. Keep these as unit tests, plus one visitor in another time zone and one block that crosses midnight.

### Choosing a day

- Seven radios, Monday to Sunday, legend "Show hours for". Labels "Mon" to "Sun" with the full name as accessible text. 46 wide each at 360.
- The default is today in IST, corrected in the browser. Each choice stands for the **next date** with that weekday, today included. That date decides New York's clock, so daylight saving is right without a second control. The date shows beside the title: "Wednesday 16 December".
- A day with a real live block has a 6 px solid `cobalt` square under its name, plus hidden text "live session". An example block gets an outlined square and "example live session". On the selected day (ink fill) the square uses `link-inv`, since cobalt on ink is only 2.39.

### The drawing

A 24-hour line that **starts at 6 am and ends at 6 am the next day**, IST. The US session then stays in one piece, with a dashed "Midnight, next day" line crossing it.

| Lane | Block | When | Style |
|---|---|---|---|
| Markets | NSE and BSE | Monday to Friday, 9:15 am to 3:30 pm | `ink` fill, `paper` text |
| Markets | NYSE and Nasdaq | Monday to Friday, New York 9:30 to 16:00 converted to IST | 2 px `ink` border, `control` diagonal hatching |
| Rajesh | `preparation`, `trading`, `review` | `schedule` | `cobalt-wash`, 1.5 `cobalt` border, ink text |
| Rajesh | `live_class`, `live_questions` | `schedule` | Solid `cobalt`, `sheet` text |
| Rajesh | Any kind with `is_placeholder` | `schedule` | `paper` fill, 1.5 **dashed** `control` border, `ink-muted` text, never solid |

- A block belongs to the day whose 6 am to 6 am window contains its start. A Tuesday block at 1 am is drawn at the end of Monday's line and labelled "1:00 am, Tuesday". A block that runs past 6 am is cut at the edge, and its label keeps the full time.
- The `trading` lane block shows when he is busy at his own desk. Its label is never "live trading", and visitors cannot watch it.
- **Example hours:** while a shown day has a placeholder block, "Example hours" stands in bold ink at the start of Rajesh's lane, and each of those labels begins "Example:". Both are text inside the drawing, so a screenshot keeps them. Real and example blocks may appear together; only the example ones are marked.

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

- **1024 and up:** horizontal, 52 px per hour at 1248. Hour labels every 3 hours ("6 am", "9 am"). Markets lane 56 high, Rajesh lane 56 high, 24 apart. Market names and times sit inside their blocks. Rajesh's labels sit under his lane, starting level with the block: name in weight 600, time below. Each label takes the first of three rows where it does not touch an earlier one, with a 1 px `control` leader up to its block.
- **Below 1024:** vertical, 36 px per hour (864 total), 6 am at the top. Hour labels 44 wide, then three 32 px lanes (India, US, Rajesh), then labels in the remaining space as two 14/18 lines (name, time). At 360, about 140 px remain. A label that would overlap the one above moves down to 4 px below it, with a leader back to its block.
- **Nothing to draw** (markets closed and no blocks): below 1024 the timeline is replaced by its two sentences, not 864 px of empty lanes.
- Lane names are text. There is no colour-only legend.

**Text version:** the drawing is `aria-hidden`. An `<ol>` titled "{Wednesday} in order" lists each block with its times for screen readers only, since the drawing's labels already say the same to everyone else. The choice is announced politely as "Showing Wednesday". Below it, `<details>` "Read the whole week as text" lists all seven days for everyone and works without JavaScript.

**Caption:** "Regular session hours, Monday to Friday, excluding exchange holidays and special sessions. All times are IST."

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
| Week cells on Courses | Pace choice | Opacity of cells added or removed, 20 apart from the last cell that stays | 200 each, 360 at most in all | Immediate |
| Syllabus week, FAQ | Press | Space opens at once; content opacity; icon bar rotates 90° | 200 | Immediate |
| Jump from a week button | Press | Browser smooth scroll | Browser | Instant |
| Course filter | Choice | Remaining rows slide to place (`translateY`), new rows fade | 250 | Immediate |
| Day choice | Weekday | Blocks and labels: opacity in | 200 | Immediate |
| Enquiry sent | API success | Message opacity; marigold stroke draws left to right | 200, then 350 | Complete at once |
| Button press | Pointer down | `scale(0.98)` | 100 | None |
| Hover colours | Hover | None, immediate | 0 | Same |

- The load sequence ends at 1.48 s and is the only motion a visitor does not cause. It uses CSS, so it does not wait for JavaScript. The headline, text and buttons are visible from the first paint and never animate.
- The learning path, record, next live time and lesson chart do not animate on arrival. Drawing them in would be the same trick four times.
- Use Motion for the filter and form changes, loaded only where used. CSS is enough for the rest.

## 9. Copy

Headings and controls live in the web app. Text that comes through the API is in section 10.

**Home**
- Buttons: "See the courses", "Ask a question"
- "Who is teaching" / facts "Experience", "Markets", "First rule", "Teaches" / "{12} years of trading" / "Read Rajesh's story" / "See his experience and certificates"
- "{Four} courses, in the order to take them" / "Each bar is one week at the suggested pace. Its height is the study time that week." (phones: "Its length is...") / "All {four}, one after another, take {18} weeks at the suggested pace." / "Compare the courses"
- "How a course works" / on the stopped chart: "What would you do next?" / caption: "Lessons use historical charts with the later days hidden. You plan the trade first, then see what happened."
- "Common questions"
- "Not sure where to start?" / "Tell Rajesh what you already know and what confuses you. He replies by email." / "Ask Rajesh a question"

**About:** "About Rajesh", "On this page", "I have traded Indian and US stocks for {12} years.", "Experience", "Registrations", "Certificates and education", "Track record", "Not published yet", "How he trades", "When you can reach Rajesh live", "Next live session", "Rajesh's week", "Vision", "Mission".

**Courses:** "Courses" / "Compare what each course covers, how long it takes and what it costs." / "How many hours a week do you have?"

**Course page:** "Each bar is one lesson. Its height is how long it takes." / "Who it is for", "Who it is not for", "What you will be able to do", "Syllabus", "How you study", "Before you start", "Questions about this course", "Ask about this course". Under the price: "for the full course". Under the button: "You pay nothing on this site."

**What happens after you send an enquiry** (Contact and every course page):
1. "You send this form. It is not an order and you pay nothing here."
2. "Rajesh reads it and replies by email. He answers your question and explains how to join, how to pay and how you get the lessons."
3. "You decide. If the course does not suit you, do nothing."

**Contact:** "Ask Rajesh a question" / button "Send enquiry"

**Sent:** "Enquiry sent" / "Rajesh will reply to the email address you gave. If you do not see it, check your spam folder." / "Back to courses"

**404:** "This page is missing" / "The address may be wrong, or the page may have moved." / "See the courses", "Go to the home page"

**Unexpected page error:** "This page did not load" / "Your connection may have dropped. Try again in a moment." / button "Try again"

**Words to avoid:** profit, returns (except in the disclaimer and legal pages), success rate, proven, master, secret, live trading, limited seats, batch, enrol now, buy now, lifetime access. Say "live class" or "live questions", never "live market". Do not promise a reply time until the owner sets one.

## 10. Seed copy

For backend-developer to load. Keys are the API field names. All of it is placeholder text until Rajesh approves it, since it speaks in his voice. Course text and syllabuses are written separately. Nothing here repeats `years_trading`.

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
- Placeholder titles match the fixed wording in section 5. The web app shows its own text for them anyway.
- `testimonials` is empty and stays empty until real ones exist.
- The vision is the brief's sentence. The mission is the brief's, with the "to" form kept.

## 11. Critique

### First pass, before approval

| First plan | Problem | Now |
|---|---|---|
| Headline left, chart right | The standard product hero; the chart became an illustration | Headline runs above, the chart takes the full width with its notes in the margin |
| Winning trade first, losing one behind the toggle | Reads as a sales pitch and hides the honest part | The losing trade is the default |
| Course path as a rising line | Implies a rising price | Bars on one baseline |
| Four course cards | The card row the brief bans, and hard to compare | A path on Home, a real table on Courses |
| Handwriting font, then italics, for notes | Costume, plus about 32 KB | Notes are known by cobalt, number and leader line |
| How a class works as a timeline | Third ruler on the site | The chart from the hero, stopped at day 10: the lesson itself |
| Grid paper on every page | Wallpaper | Home hero and 404 only |
| Play button, "now" line, sticky bar on phones | Extra parts that answered no need | Removed |
| Menu button on phones | Hides three links | Links always visible |
| Red field errors | Links mistakes with losing money | Ink border, icon, and one highlighted summary |
| "I bought 200 shares..." | Presents invented trades as his record | Neutral wording |
| Timeline from midnight to midnight | Cut the US session into two pieces | Starts at 6 am |

### Second pass, against "engineered, not typical"

The test for each page: remove the name EduFex. Could another teacher, or another product, use this page unchanged? Home's hero passed. Almost everything below it failed.

| Plan as approved | Problem | Now |
|---|---|---|
| 56 px bold headline at normal width | Correct and forgettable; the type carried no character | A condensed, heavy display cut at 88. The headline fills eight columns in two lines |
| 139 KB variable fonts | Paid for axes nobody used | Two fixed cuts and one variable file, 64 KB in all, checked by building them. More character for less weight |
| Course path as bars stepping down a week axis | Any project plan looks like this | Each course is as wide as its weeks, with a bar for each week's study time |
| About as story, rule lines, two columns, quote | Text columns below a portrait | The record: each paper has a line drawn to its proof |
| Track record as a timeline or a badge wall (considered) | The two stock answers, and both make empty slots look like credentials | Same record component; see the third pass |
| "12 years" as a large figure (considered) | The stat-counter hero in a new place | A full sentence in his own voice, not a counter |
| Courses as a plain comparison table | Useful, but it only repeated the database | The table answers "how long with my hours?" and every bar changes |
| Course page as headings and lists with a sticky price | The default course template | The course is a chart of its own lessons, different for each course, and it opens the syllabus |
| Winter and summer toggle | A control for a curiosity | The chosen day's date decides; one sentence explains the change |
| Marigold class block on the trading day | Made the highlighter mean "class" in one place and "important" elsewhere | Live is solid cobalt everywhere; marigold only highlights the next live time |
| Every section 96 apart, every h2 at 32 | Even rhythm, so nothing led | 144 before the main drawing, 48 px condensed h2, and one very large line per page |
| Stock portrait in colour, caption below | Looks pasted in, and a screenshot loses the caption | One blue-grey tone, caption inside the picture |

**Where the ideas came from.** Outside the course market: nautical charts print a source diagram that tells the sailor which areas were surveyed, when and how well, and say when they do not know ([NOAA](https://nauticalcharts.noaa.gov/updates/how-accurate-are-nautical-charts/)). Museums publish gaps in an object's ownership history rather than smoothing them over ([Yale](https://artgallery.yale.edu/research-and-learning/provenance-research)). Both show that stating a gap builds trust, and that is the record. Marey's 1885 train timetable, where the schedule is the drawing, supports plotting a week instead of listing it. The lesson chart borrows the volume bars that sit under a price chart.

**What was tried.** The headline, path, lesson chart, record and next live time were built as a rough page with the real font files, and checked at 1440 and 360. Nothing scrolled sideways at 360. It showed that path columns needed less height on phones (56 became 48 per week) and that the record's line has to start level with the title. The timeline and the pace control were not prototyped, so look at those first in the Phase 4 screenshots.

**Removed on the last look:** animation on the new drawings, chart ticks around the photo, and a live-session notice on Home.

**Still close to a common look, kept on purpose**

- The sticky price panel is ordinary, but it is the fastest way to find the price.
- Bars appear on Home, Courses and course pages. They are one idea at three scales: weeks in a path, weeks at your pace, lessons in a course. If the screenshots look repetitive, make the Courses cells plainer first.
- Heavy condensed type is popular. It stays because it is limited to headings and one time of day, and the pages would lose their voice without it.
- With the seeded placeholders, the record is one sentence, two markets and one empty box. It gains a row with every document.

### Third pass, after seeing it built

Details and evidence are in `docs/design-review.md`.

| As built from this plan | Problem on the page | Now |
|---|---|---|
| "Check the teacher first", a count of nothing, and six empty slots, one by one | It read as an accusation, and the longest part of About said nothing. The idea was clever for me, not useful to a visitor or fair to Rajesh | His experience in his own words, very large; one box for everything still missing |
| "He says he has traded for 12 years" and "No document is published for this" | Suspicion on a page meant to introduce him | First person shows whose statement it is |
| Pace control as one of three small filters | The page's idea looked like a setting | It is the heading, the largest control and the largest figures |
| Table with a 152 px "Before you start" column | Nine-line cells beside empty space | Facts run under the weeks with room to breathe |
| Lesson chart and syllabus five screens apart, with lists between | The middle of the page was one dash list after another | The outline joins the chart; outcomes are set as statements |
| 30-minute axis for every course | Short lessons drew a low, half-empty chart | The step follows the longest lesson |
