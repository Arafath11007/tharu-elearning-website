# API contract

This is the contract between `apps/api` and `apps/web`. Neither side changes it alone. The running API's OpenAPI schema must match it, and the web app generates its types from that schema.

Tables are described in [data-model.md](data-model.md).

## Conventions

- Base path `/api/v1`. JSON only, `snake_case` keys.
- Only `published` content is returned. A published course never exposes a draft module, lesson or FAQ.
- Lists are ordered by `sort_order`, then `id`.
- Optional values are always present and `null` when empty. Empty lists are `[]`.
- Prices are whole units of the currency (`4999` means ₹4,999).
- Long text is plain text. A blank line starts a new paragraph. No HTML or Markdown.
- No pagination: there are a handful of courses.

### Values

| Name | Values |
|---|---|
| `market` | `india`, `us`, `both` |
| `level` | `beginner`, `intermediate`, `all_levels` |
| `delivery` | `recorded`, `live`, `recorded_with_live` |

### Errors

Every error, including validation, has this shape:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Some fields need attention.",
    "fields": [{ "field": "email", "message": "Enter a valid email address." }]
  }
}
```

`fields` is `[]` unless the code is `validation_error`. A body that is too large, unreadable or has unknown fields is reported with the field `body`.

| HTTP | `code` | When |
|---|---|---|
| 404 | `not_found` | No published item has that slug, no profile is published, a market symbol is not an active company, or the address or method does not exist |
| 422 | `validation_error` | Invalid body or query value |
| 429 | `rate_limited` | Too many enquiries; includes `Retry-After` in seconds |
| 500 | `internal_error` | Anything unexpected; no internal details |

## `GET /api/v1/profile`

Rajesh's profile plus everything else that is one-of-a-kind on the site. One request covers the announcement bar, header, footer, About page and the non-course parts of Home.

```json
{
  "slug": "rajesh",
  "name": "Rajesh",
  "headline": "string",
  "short_bio": "string",
  "story": "Paragraph one.\n\nParagraph two.",
  "vision": "string",
  "mission": "string",
  "years_trading": 12,
  "photo_url": null,
  "photo_alt": null,
  "photo_is_placeholder": true,
  "approach": [{ "title": "string", "body": "string" }],
  "markets": [{ "market": "india", "title": "string", "body": "string" }],
  "class_steps": [{ "title": "string", "body": "string" }],
  "schedule": [
    {
      "slug": "string", "kind": "live_class", "label": "string",
      "weekdays": [2, 4], "start": "19:30", "end": "20:30", "note": null, "is_placeholder": true
    }
  ],
  "milestones": [
    {
      "slug": "string", "kind": "career", "title": "string", "body": "string",
      "start_year": null, "end_year": null, "evidence_url": null, "is_placeholder": true
    }
  ],
  "credentials": [
    {
      "slug": "string", "kind": "certificate", "title": "string",
      "issuer": null, "identifier": null, "issued_on": null, "expires_on": null,
      "document_url": null, "verify_url": null, "is_placeholder": true
    }
  ],
  "testimonials": [],
  "announcement": { "text": "string", "link_label": "See the courses", "link_path": "/courses" },
  "market_chart_source": "off",
  "site": {
    "site_name": "EduFex",
    "tagline": "string",
    "contact_email": null,
    "contact_phone": null,
    "short_disclaimer": "string"
  }
}
```

- `photo_url`, `document_url` and `evidence_url` are either an absolute URL or a path starting `/media/`. The web app serves `/media/*` by forwarding to the API, so the same path works in the browser and inside Docker. `photo_url` can be `null`; `null` shows the drawn placeholder. `photo_is_placeholder: true` adds a visible "Placeholder photo" caption.
- `schedule` is Rajesh's weekly timetable. `kind` is `preparation`, `trading`, `review`, `live_class` or `live_questions`; the last two are when students can reach him live. `weekdays` uses 1 for Monday to 7 for Sunday, the day the block starts. Times are 24-hour IST. An `end` earlier than `start` means it finishes the next day.
- `milestones`: `kind` is `career`, `teaching` or `record`. They never hold returns or profit figures.
- `credentials`: `kind` is `registration`, `certificate`, `education` or `membership`.
- For milestones and credentials, `is_placeholder: true` must render as a clearly marked empty slot, never as a real entry. For schedule blocks it shows the block with a visible "Example hours" label, and no next live session is announced from it as fact.
- `story` and other text must not repeat `years_trading`, so changing the number in one place is enough.
- `announcement` is the slim bar at the top of every page. It is `null` when its text is blank, and then no bar is shown. `text` is plain text of up to 90 characters. `link_label` (up to 30 characters) and `link_path` are both set or both `null`. `link_path` is a page on this site: it starts with a single `/` and never contains `//`, a backslash or a space.
- `market_chart_source` is never `null`. It is `off`, `tradingview` or `own`, and chooses what Home shows:
  - `off`, the default: the practice chart with invented prices. The page loads nothing from TradingView and asks nothing from `/market/bars`.
  - `tradingview`: the TradingView market chart, with recent prices.
  - `own`: our own chart, drawn from `GET /api/v1/market/bars`, with prices at least 35 days old.
- Exchange hours are not in the API. The web app calculates them: NSE and BSE 09:15 to 15:30 `Asia/Kolkata`, NYSE and Nasdaq 09:30 to 16:00 `America/New_York`.
- `testimonials` items are `{ "quote", "author_name", "course_title" }`; `course_title` can be `null`. It is empty until real ones exist, and the section does not render.

## `GET /api/v1/courses`

| Query | Values | Matching |
|---|---|---|
| `market` | `india`, `us` | Also returns courses for `both` |
| `level` | `beginner`, `intermediate` | Also returns `all_levels` courses |

Filters combine with AND. Any other value returns 422. No match returns `{"items": []}`.

```json
{
  "items": [
    {
      "slug": "market-foundations",
      "title": "Market foundations",
      "summary": "string",
      "market": "india",
      "level": "beginner",
      "delivery": "recorded",
      "duration_weeks": 4,
      "lesson_count": 18,
      "total_minutes": 540,
      "format": "string",
      "prerequisites": "string",
      "price_amount": 4999,
      "price_currency": "INR"
    }
  ]
}
```

`sort_order` is the learning path order. `lesson_count` and `total_minutes` add up published lessons. `duration_weeks` is the suggested pace, not a fixed schedule.

## `GET /api/v1/courses/{slug}`

All list fields, plus:

```json
{
  "description": "string",
  "who_for": ["string"],
  "who_not_for": ["string"],
  "outcomes": ["string"],
  "format_details": ["string"],
  "modules": [
    {
      "slug": "week-1",
      "week_number": 1,
      "title": "string",
      "summary": "string",
      "lessons": [
        { "slug": "string", "title": "string", "summary": "string", "kind": "video", "duration_minutes": 12, "note": null }
      ]
    }
  ],
  "faqs": [{ "slug": "string", "question": "string", "answer": "string" }]
}
```

- Lesson `kind` is `video`, `exercise`, `reading` or `live`. There are no video links yet, so the page must not show play controls.
- `note` is a caution shown with the lesson, such as "Rates and limits change. Confirm the current rule before you act on it."
- A draft or unknown slug returns 404.

## `GET /api/v1/faqs`

General questions only. A course's own questions come with the course.

```json
{ "items": [{ "slug": "string", "question": "string", "answer": "string" }] }
```

## `POST /api/v1/enquiries`

Called by the browser.

| Field | Required | Rules |
|---|---|---|
| `name` | yes | 2 to 100 characters after trimming |
| `email` | yes | Valid address, up to 254 characters |
| `phone` | no | 7 to 15 digits, optional leading `+`; spaces and hyphens are removed |
| `course_slug` | no | A published course |
| `message` | no | Up to 2,000 characters |
| `consent` | yes | Must be `true` |
| `website` | no | Honeypot. Hidden from people, not announced to screen readers |

Unknown fields return 422. An empty string in an optional field counts as `null`.

Success is `201`:

```json
{ "status": "received" }
```

- **Honeypot:** if `website` is not empty, the API returns the same 201 and stores nothing. This check runs before validation.
- **Rate limit:** 10 requests per IP address in 10 minutes. The limit is loose because many Indian mobile users share one address. The address is the direct connection unless `TRUSTED_PROXIES` is set; only then is `X-Forwarded-For` read.
- **Privacy:** name, email, phone and message are never logged, and nothing the visitor typed is echoed back in errors.

## `GET /api/v1/market/companies`

The companies a visitor can open in the market chart on Home, edited in the admin.

| Query | Values |
|---|---|
| `market` | `india`, `us` (optional; without it, both) |
| `kind` | `sample`, `real` (optional; without it, the kind our own chart serves for each market now) |

```json
{
  "items": [
    { "market": "india", "symbol": "SAMPLE:A", "name": "Sample company A", "exchange": "Sample", "kind": "sample" },
    { "market": "us", "symbol": "NASDAQ:AAPL", "name": "Apple", "exchange": "Nasdaq", "kind": "real" }
  ]
}
```

- Two kinds of company. `real` companies are listed companies, `symbol` written `EXCHANGE:TICKER` as TradingView writes it. `sample` companies are invented ("Sample company A" to "D" in each market), with a reserved symbol `SAMPLE:<letter>`, no ticker and no ISIN; they exist only so our own chart can show invented prices without a real company's name.
- Without `kind`, each market lists the kind that `/market/bars` serves for it now (see "Which kind is served" below): sample companies in sample mode, real companies in real mode. The TradingView chart must ask with `kind=real`, because it can only open real symbols.
- Only active companies, ordered by `market` (`india` first), then `sort_order`, then `name`. The first company of a market is the one the chart opens on.
- `symbol` is the key for `/market/bars`. `exchange` is the plain label to show, for example `BSE`, `Nasdaq`, `NYSE`, or `Sample`.
- An unknown `market` or `kind` returns 422. No companies returns `{"items": []}`.

## `GET /api/v1/market/bars`

Daily prices for our own market chart on Home, used when `market_chart_source` is `own`.

| Query | Values |
|---|---|
| `market` | `india`, `us` (required) |
| `symbol` | The `symbol` of a company from `/market/companies` without `kind`, for example `SAMPLE:A` or `BSE:RELIANCE` (required) |

```json
{
  "market": "india",
  "symbol": "BSE:RELIANCE",
  "currency": "INR",
  "kind": "real",
  "source": "BSE bhavcopy",
  "provider_name": "Example Data Ltd",
  "attribution": "Prices: BSE Ltd., licensed through Example Data Ltd.",
  "adjustment": "splits",
  "last_date": "2026-11-13",
  "bars": [
    { "date": "2026-11-12", "open": 1480.5, "high": 1495.0, "low": 1472.25, "close": 1490.1, "volume": 5123400 },
    { "date": "2026-11-13", "open": 1490.0, "high": 1501.0, "low": 1484.0, "close": 1498.75, "volume": 4210050 }
  ]
}
```

### Which kind is served

`kind` is `sample` or `real`, never `null`, decided per market. It is `real` only when all of these hold in the admin's "Market data": Prices is set to real, the licence is confirmed, the licence expiry date is today or later (today in the market's time zone), and the licence is ticked as covering that market (India, US). Otherwise it is `sample`. So an expired licence, or one that covers only the US, sends that market back to sample companies and invented prices without anyone touching the admin.

- `sample`: invented prices of an invented company, from the seed, with `source` `"Sample data"`. `provider_name` and `attribution` are `null`. The web labels them as invented.
- `real`: prices of a listed company from a licensed source. `provider_name` is the licence holder's name from the admin. `source` and `attribution` are those of the bars actually served (each CSV upload and each fetch stores its own); show them exactly as written. `attribution` is a string whenever `bars` is not empty.
- A symbol that is not an active company of that market, or is a company of the other kind, returns 404 `not_found`; the web falls back to the practice chart. An active company of the served kind with no bars returns `200` with `"bars": []`.

### Bars

- `bars` are daily, oldest first, at most the latest 500. `date` is the trading day in the exchange's own calendar. Prices are numbers in `currency` (`INR` for `india`, `USD` for `us`); `volume` is a whole number of shares.
- No bar is newer than today minus 35 days, where today is the date in `Asia/Kolkata` for `india` and in `America/New_York` for `us`. The server enforces this whatever the database holds or the licence allows, so the chart never shows prices from the last 30 days, with a few days to spare.
- `source`, `attribution`, `adjustment` and `last_date` describe the last bar served. `adjustment` is `splits` when past prices and volumes are adjusted for splits and bonus issues (not for dividends), or `raw` when they are as traded; every bar of a company has the same one. They are `null` when `bars` is `[]`.
- The request is not logged with the symbol or the visitor's address.

## Files

`GET /media/{file}` serves photos and certificate files uploaded in the admin. Uploads accept JPEG, PNG, WebP and PDF up to 5 MB, checked by content, under a random name. When a file is replaced or its entry is deleted, the old file is deleted too.

## Admin

`/admin` on the API host is a server-rendered admin, not part of the JSON contract. It has one account, set through environment variables.

- Edits: profile and photo, announcement bar and market chart switch (both on the profile page), market companies, market data settings (sample or real, licence details, provider and API key, "Fetch now"), a CSV price upload per company, schedule, milestones, credentials, site settings, courses, modules, lessons, FAQs, testimonials.
- Enquiries: read, filter, and set a status of `new`, `contacted` or `closed`. The visitor's own words cannot be edited. An enquiry can be deleted, after a confirmation, so a person's request for deletion can be met.
- The provider API key is write-only: no page and no API response contains it, and it is never logged. The admin shows only whether one is saved.
- Login attempts are rate limited. The session cookie is `HttpOnly` and `SameSite=Strict`, and `Secure` in production.

## Enquiry alerts

Each stored enquiry sends one email to the address in Site settings, "Send enquiry alerts to". That address is private and is never returned by the API.

- The email holds the visitor's name, email, phone, course and question, with a link to the entry in the admin. Replying to it writes to the visitor.
- It is sent after the enquiry is saved and the visitor has their answer, so a mail problem never loses an enquiry, delays the form or shows an error.
- A failed send is tried again twice. The admin shows each enquiry's alert as sent, not sent or off.
- Honeypot and refused enquiries send nothing.
- The mail server is set with `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_SECURITY` and `MAIL_FROM`. Without a server or an address, alerts are off and the admin says so on the enquiries page.
- Logs never contain the visitor's details, the recipient or the mail password.

## `GET /health`

`200 {"status": "ok"}` when the database answers, otherwise `503 {"status": "unavailable"}`. Not versioned.

## How the web app uses it

| Page | Requests |
|---|---|
| All (announcement bar, header, footer) | `/profile` |
| Home | `/profile`, `/courses`, `/courses/{slug}` for each course, `/faqs`, `/market/companies` (the picker: without `kind` for our own chart, `kind=real` for TradingView); in the browser, `/market/bars` when `market_chart_source` is `own` |
| About | `/profile` |
| Courses | `/courses` |
| Course detail | `/courses`, `/courses/{slug}` |
| Contact | `/courses` |

- Pages are static and revalidate every 60 seconds. Saving in the admin also calls `POST {WEB_URL}/api/revalidate` with the header `x-revalidate-secret`, so edits appear at once. The web app refreshes everything and returns `{"revalidated": true}`, or 401 for a wrong secret. A failed call never blocks the save. If a refresh fails, the last good page stays up.
- The Courses page filters the full list in the browser using the matching rules above, so it stays static. The choice is kept in the URL (`?market=us&level=beginner`).
- Two addresses: `API_URL` (server to API inside Docker) and `NEXT_PUBLIC_API_URL` (browser to API). CORS allows only the origins in `CORS_ORIGINS` and sends `Access-Control-Expose-Headers: Retry-After`, so the form can show the wait time.
- If the API fails during a build, the build fails. An empty site is never published by accident.
