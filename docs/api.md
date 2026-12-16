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

`fields` is `[]` unless the code is `validation_error`.

| HTTP | `code` | When |
|---|---|---|
| 404 | `not_found` | No published item has that slug |
| 422 | `validation_error` | Invalid body or query value |
| 429 | `rate_limited` | Too many enquiries; includes `Retry-After` in seconds |
| 500 | `internal_error` | Anything unexpected; no internal details |

## `GET /api/v1/profile`

Rajesh's profile plus everything else that is one-of-a-kind on the site. One request covers the header, footer, About page and the non-course parts of Home.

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
  "approach": [{ "title": "string", "body": "string" }],
  "markets": [{ "market": "india", "title": "string", "body": "string" }],
  "class_steps": [{ "title": "string", "body": "string" }],
  "trading_day": [
    { "kind": "preparation", "label": "string", "start": "08:00", "end": "09:00", "note": null }
  ],
  "testimonials": [],
  "site": {
    "site_name": "EduFex",
    "tagline": "string",
    "contact_email": null,
    "contact_phone": null,
    "short_disclaimer": "string"
  }
}
```

- `photo_url: null` means the web app shows the marked placeholder.
- `trading_day` holds only Rajesh's own hours: `kind` is `preparation`, `review` or `class`. Times are 24-hour IST. An `end` earlier than `start` means it finishes the next day.
- Exchange hours are not in the API. The web app calculates them: NSE and BSE 09:15 to 15:30 `Asia/Kolkata`, NYSE and Nasdaq 09:30 to 16:00 `America/New_York`.
- `testimonials` items are `{ "quote", "author_name", "course_title" }`. It is empty until real ones exist, and the section does not render.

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
      "duration_weeks": 4,
      "lesson_count": 18,
      "format": "string",
      "prerequisites": "string",
      "price_amount": 4999,
      "price_currency": "INR"
    }
  ]
}
```

`sort_order` is the learning path order. `lesson_count` counts published lessons.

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
        { "slug": "string", "title": "string", "summary": "string", "duration_minutes": 45, "note": null }
      ]
    }
  ],
  "faqs": [{ "slug": "string", "question": "string", "answer": "string" }]
}
```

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
- **Rate limit:** 10 requests per IP address in 10 minutes. The limit is loose because many Indian mobile users share one address.
- **Privacy:** name, email, phone and message are never logged, and nothing the visitor typed is echoed back in errors.

## `GET /health`

`200 {"status": "ok"}` when the database answers, otherwise `503 {"status": "unavailable"}`. Not versioned.

## How the web app uses it

| Page | Requests |
|---|---|
| All (header, footer) | `/profile` |
| Home | `/profile`, `/courses`, `/faqs` |
| About | `/profile` |
| Courses | `/courses` |
| Course detail | `/courses`, `/courses/{slug}` |
| Contact | `/courses` |

- Pages are static and revalidate every 60 seconds. If a refresh fails, the last good page stays up.
- The Courses page filters the full list in the browser using the matching rules above, so it stays static. The choice is kept in the URL (`?market=us&level=beginner`).
- Two addresses: `API_URL` (server to API inside Docker) and `NEXT_PUBLIC_API_URL` (browser to API). CORS allows only the origins in `CORS_ORIGINS` and sends `Access-Control-Expose-Headers: Retry-After`, so the form can show the wait time.
- If the API fails during a build, the build fails. An empty site is never published by accident.
