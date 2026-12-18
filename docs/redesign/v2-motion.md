# Motion, version 2

Working code: `home-v2.html`, between the `motion-css` and `motion-js` marks. Sources: `tools/motion.css`, `tools/motion.js`, `tools/inject.mjs`. Copy the values from there. Frames are `v2-motion-*.png`, video is `v2-motion-1440.webm` and `v2-motion-390.webm`.

## Rules

- Only `transform`, `opacity` and SVG stroke move. Native scroll, never intercepted.
- Ease is `cubic-bezier(.2,0,0,1)` unless a row says otherwise.
- Each section moves in the way its subject moves. There is no general fade-up.
- Headlines, text, buttons and links never wait for motion. Only drawings do.
- The finished state is the default. Script or CSS adds the starting state, so a failure leaves a finished page.
- `prefers-reduced-motion: reduce` switches off everything below, and smooth scrolling.

## The loader: candles become the sky

Twelve candles in the colour of the market that is opening stand on the other market's ground. They widen until they fill the screen, then settle upwards and become the coloured sky behind the headline. The lower edge is uneven while it settles, like the ends of candles. By day the candles are turmeric on ink, by night ink on turmeric.

**When.** First page opened in a browser session, on pages that start with a coloured head: Home, About, Courses, a course and Contact. Never on legal pages, 404, the error page, or an address with a `#`.

**How it starts.** A small inline script in `<head>` reads and sets `sessionStorage["edufex:seen"]`, then sets `data-loader` on `<html>`. CSS shows `.loader` only under `[data-loader]` and only with `prefers-reduced-motion: no-preference`. If storage is blocked the loader plays again, which is harmless.

**Markup.** `<div class="loader" aria-hidden="true">` is the first child of `<body>`, in the server's HTML: one `<s>` for the ground, then a `<b>` (wick) and an `<i>` (body) per candle. `position: fixed`, `z-index: 100`, `pointer-events: none`, `contain: strict`.

| | From 48rem | Below 48rem |
|---|---|---|
| Candles | 12 | First 7 |
| Body height, % of the screen | 10 17 7 13 19 9 15 8 18 11 16 10 | Same list |
| Offset from the middle, % | 1 -2 2 -1 1 -2 2 -1 -1 2 -2 1 | Same list |
| Settling place in the queue, `s` | 3 0 4 1 5 2 4 0 3 1 5 2 | Same list |

The heights go up and down around one level on purpose. Do not sort them: a climb would look like a rising market.

| Time, ms | What | Values |
|---|---|---|
| 0 to 400 | Wicks grow | `scaleY` 0 to 1, 240 each, 14 apart |
| 60 to 340 | Bodies grow from their middle | width 40% of the slot, height 0 to full, 6 apart |
| 340 to 600 | Bodies widen until they touch and fill the screen | to `scale(1)`, `cubic-bezier(.6,0,.2,1)` |
| 610 | Ground and wicks removed, hidden behind the bodies. Wicks left until the fade hung over the page like a drawing fault | `visibility` |
| 620 to 1040 | Candles settle up to the bottom edge of the sky | 340 each, 16 × `s` apart, `cubic-bezier(.3,0,.1,1)` |
| 920 to 1080 | The layer fades and the headline is there | opacity 1 to 0, linear |
| 1100 | `visibility: hidden` | CSS only |
| 1300 | Script removes `data-loader` and sends `edufex:loader-end` | The market chart waits for this event before it starts |

- **The landing edge** is `--k`, the bottom of `.sky` divided by the window height. An inline script after the first section sets it, and sets it again at `document.fonts.ready`. Without it, `.45`.
- **Failsafe.** Steps 0 to 1100 are CSS animations. If every script after the head fails, the layer still hides itself. If CSS animation is missing, `.loader` must not be shown, so it is inside `@supports (animation-timing-function: linear)`.
- **Skipping.** Wheel, touch, pointer or any key fades it in 120. It never takes the press: the page beneath receives it.
- **Largest paint.** The page is rendered underneath from the start. Never hide the page, and never wait for TradingView, the chart or an image.
- **No words, number or progress bar.** It measures nothing, so it must not pretend to.

## Scroll

| Section | What it shows | Trigger | Moves | Time |
|---|---|---|---|---|
| Portrait | Day colour rises behind Rajesh | Scroll position, `entry 35%` to `cover 48%` | Turmeric plate `translateY` 100% to 0. The photo does not move | Tied to scroll |
| Practice trade | The chart is drawn day by day, then the plan is placed on it | Once, 35% in view | A cover over the known days `scaleX` 1 to 0, in 40 steps, one candle each. Price lines and labels: opacity. Risk box: `scaleY` 0 to 1 from the buying price | 800; lines 200 after 780; box 300 after 900 |
| How a course works | One price line runs through all four steps | Scroll position, `entry 30%` to `cover 50%` | White cover `scaleX` 1 to 0 from the right. Leader to each step `scaleY` 0 to 1 as the line reaches it, `entry 45% + 12% × step` to `cover 30% + 6% × step` | Tied to scroll |
| Courses | Lessons stand up to their length | Once, 35% in view | Each bar `scaleY` from 10% of its height | 420, 7 apart |
| Market hours | Night covers day | Scroll position, `entry 12%` to `entry 78%` | The night half `translateX` 100% to 0 over the turmeric ground | Tied to scroll |
| Closing links | Rules are drawn | Once, 35% in view | 1 px line `scaleX` 0 to 1 from the left | 400, 80 apart |
| Questions, text, headings | Nothing | | | |

- **Tied to scroll** uses CSS `animation-timeline: view()` inside `@supports`. Browsers without it show the finished section.
- **Once** uses one `IntersectionObserver` with `threshold: .35`. Script adds `.mo` to `<html>`, and `.in` to a section when it arrives. A section already on screen when the script starts gets `.in` at once, so nothing visible is taken away.
- The covers sit inside `aria-hidden` drawings. Text is never covered: the heading of "How a course works" is above its cover with `z-index: 1`.
- On phones "How a course works" has a drawing per step and no cover.
- Print hides all covers.

## Controls

| What | Moves | Time | Reduced motion |
|---|---|---|---|
| Market switch on Home | Night layer opacity | 300 | At once |
| Practice trade cover | `translateX(101%)` | 400 | At once |
| Company list opens | Opacity, `translateY(16px)` to 0 | 220 | At once |
| Market chart waiting | Three candle outlines, SVG stroke | 900 each, 180 apart, once | Drawn |
| Question or week opens | Plus turns to minus, rotate 90° | 200 | At once |
| Button press | `scale(.97)` | 150 | None |
| Closing link hover | `translateX(10px)` | 200 | None |
| Courses filter and pace | See `docs/design.md`, Courses | 250 | At once |

Colours may change on hover without a transition.

## Checked

`node docs/redesign/tools/motion-check.mjs`, Chromium, practice chart on:

- The loader cleared 1.06 s after it was first seen, did not play on the second page, and a key press skipped it.
- With the page script broken it still cleared and nothing stayed hidden.
- Reduced motion and no JavaScript: no loader, every drawing complete.
- At 4x CPU slowdown, 1440 and 390: no scroll frame later than 34 ms, layout shift 0, largest paint about 0.16 s from a local file. While the page loads, two or three frames were late, the worst 83 ms.

**In the real build** (commit `188b9ed`, 4x CPU slowdown, TradingView on, Home in both markets, 1440 and 390): scroll frames 17 ms at the 95th percentile, one late frame (50 ms); layout shift 0. While loading, three or four late frames, the worst 100 ms, none after 600 ms, so the settle is clean. Before the chart waited for the loader it was eight or more, the worst 167 ms.

Not checked: Safari, a real phone and a slow network.
