# Home, version 2

Prototype: `home-v2.html`. Screenshots: `v2-*.png`. Approved. `docs/design.md` is now the specification; this file records how we got there.

## Direction: day and night

Rajesh trades two markets, and in India one trades by day and the other at night. The page works the same way. Choose an Indian company and the first screen is turmeric with a white chart. Choose a US company and it turns dark red with a dark chart. The headline, "Mumbai by day. New York by night.", lights the line that matches.

TradingView's lesson is scale, emptiness and the product as the hero. The chart therefore has no box: it runs to the screen edge and forms the ground under the headline.

From 7 pm to 6 am IST the page opens on the US side. `?market=india` or `?market=us` forces a side; `?chart=off` shows the version without TradingView.

## Tokens

| Token | Hex | Use |
|---|---|---|
| `turmeric` | `#F7B718` | Day ground, courses, main button on dark, planned loss |
| `ink` | `#2A0F18` | Text, night ground, main button on light |
| `ink-deep` | `#1C0910` | Chart ground at night |
| `white` | `#FFFFFF` | Chart ground by day, reading sections |
| `turmeric-ink` / `turmeric-dim` | `#5C3416` / `#8A5A16` | Secondary text / unlit headline and bars, on turmeric |
| `ink-soft`, `mute`, `edge` | `#CFC0C4`, `#6A5A5F`, `#8B7B80` | Secondary text on dark, on white; control borders |

Contrast: ink on turmeric 9.95, ink on white 17.79, turmeric on ink-deep 10.71, turmeric-ink on turmeric 5.99, mute on white 6.48, ink-soft on ink 10.16, edge on white 4.00 and on ink 4.44, turmeric-dim on turmeric 3.30 (large text and bars only).

Type: Anek Latin again, now narrower and heavier (width 90, weight 800), because one huge line needs height more than width. Schibsted Grotesk stays. Both files: 51 KB. Beige, white cards and the pale yellow wash are gone.

## Rejected

- **Split first screen:** headline in a left column, chart on the right. The chart was larger, but it looked like any product page, and the day version was a plain white screen.
- **The yellow sheet as the hero:** a large flat block with nothing in it. The cover is now a quiet hatch, and yellow marks only the money at risk.
- **A dark page throughout:** closest to TradingView, but it loses the idea and looks like every trading site.
- **Recolouring TradingView's candles:** not offered in its settings, so the red, green and purple stay.

## Rule for each section

| Section | Rule |
|---|---|
| First screen | Nothing from Rajesh on the market chart. Its data age is always beside it. The chart ignores scrolling until "Move the chart" or a tap |
| Company list | 22 Indian and 22 US companies, alphabetical. The first name in each list opens. All 44 were loaded and drew |
| Rajesh | His words are the largest thing. The stand-in photo stays 320 wide and labelled |
| Practice trade | The visitor places the stop-loss, then uncovers the days. The yellow box is as wide as the shares and as tall as the risk per share |
| How a course works | One price line runs through four steps. Before, it was four equal columns with four small charts, which read as a template |
| Courses | Bar height is minutes, width is weeks, one scale. The chosen course opens its real syllabus |
| Hours | The day split in two at 6 pm. Times come from `America/New_York` |
| Close | Night carries on into the footer |

## If the chart is missing

The practice chart is in the page from the start and shows without JavaScript, when `data-chart="off"` is set, or 15 seconds after TradingView fails. A failure also says so and offers another try.

The page knows the chart has drawn from messages TradingView's frame sends (`tv-widget-load`, `quoteUpdate`). These are **not documented**. If they change, visitors get the practice chart, so a test should watch for it.

## What `docs/design.md` had to change (done)

1. Sections 1 and 2: day and night replaces the cover sheet; new tokens. "One accent mark" becomes "turmeric is a ground or a planned loss".
2. Section 3: the new display file.
3. Section 5: the new order, company list, chart states and practice trade. The sizing panel merges into the trade.
4. The other pages need the same grounds. They are not designed yet.
5. Headline: the seeded one now leads the practice trade, so the new one needs its own field.
6. `lib/chart.ts` gains an invented 44-day run-up (`tools/practice-chart.mjs` for India).
7. The security policy must allow frames from `https://www.tradingview-widget.com`, and the privacy page must say that TradingView receives the visitor's IP address, page address and chosen company.
8. The seeded announcement is too long for one line on a phone. The prototype uses a shorter one.
