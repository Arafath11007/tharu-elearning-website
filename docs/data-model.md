# Data model

PostgreSQL. Created only through Alembic migrations.

```
profiles    site_settings    schedule_blocks    milestones    credentials

courses 1 ──< modules 1 ──< lessons
   │
   ├──< faqs           course_id null = general question
   ├──< testimonials   course_id null = about Rajesh's teaching overall
   └──< enquiries      course_id null = no course chosen
```

## Shared columns

Every **content** table (`profiles`, `site_settings`, `courses`, `modules`, `lessons`, `faqs`, `testimonials`, `schedule_blocks`, `milestones`, `credentials`) has:

| Column | Type | Notes |
|---|---|---|
| `id` | `bigint` identity, primary key | |
| `slug` | `text` | Unique. For `modules` and `lessons`, unique within the parent |
| `status` | `text` | `draft` (default) or `published`, by check constraint |
| `sort_order` | `integer` | Default 0 |
| `created_at`, `updated_at` | `timestamptz` | A trigger sets `updated_at`, so hand edits in SQL are covered |

## `profiles`

`name`, `headline`, `short_bio`, `story`, `vision`, `mission` (`text`), `years_trading` (`smallint`), `photo_url`, `photo_alt` (`text`, nullable), `photo_is_placeholder` (`boolean`), `approach`, `markets`, `class_steps` (`jsonb`), `announcement_text`, `announcement_link_label`, `announcement_link_path` (`text`, nullable; check: label and path are both set or both null), `market_chart_source` (`text`, `off`, `tradingview` or `own`, default `off`).

A blank `announcement_text` hides the bar and keeps the link for next time. The admin checks the lengths and the path.

`market_chart_source` stays `off` in production until the lawyer clears the market chart. The seed leaves it `off` too.

The `jsonb` lists are short, always read together with the profile and never queried alone. Pydantic checks their shape on read. The API serves the first published profile.

## The teacher's timetable and record

One teacher for now, so these have no profile key. Add one if a second teacher joins.

- `schedule_blocks`: `kind`, `label` (`text`), `weekdays` (`smallint[]`, check: 1 to 7, not empty), `start_time`, `end_time` (`time`, IST), `note` (nullable), `is_placeholder` (`boolean`)
- `milestones`: `kind`, `title`, `body` (`text`), `start_year`, `end_year` (`smallint`, nullable), `evidence_url` (nullable), `is_placeholder` (`boolean`)
- `credentials`: `kind`, `title` (`text`), `issuer`, `identifier` (nullable), `issued_on`, `expires_on` (`date`, nullable), `document_url`, `verify_url` (nullable), `is_placeholder` (`boolean`)

`kind` values are in `api.md` and enforced by check constraints. Seeded milestones and credentials are all placeholders.

## `site_settings`

`site_name`, `tagline`, `short_disclaimer` (`text`), `contact_email`, `contact_phone` (`text`, nullable), `alert_email` (`text`, nullable, private: where enquiry alerts go). One row.

## `courses`

| Column | Type | Notes |
|---|---|---|
| `title`, `summary`, `description` | `text` | |
| `market` | `text` | Check: `india`, `us`, `both` |
| `level` | `text` | Check: `beginner`, `intermediate`, `all_levels` |
| `delivery` | `text` | Check: `recorded`, `live`, `recorded_with_live` |
| `duration_weeks` | `smallint` | Suggested pace. Check: above 0 |
| `format`, `prerequisites` | `text` | Short, for comparison |
| `who_for`, `who_not_for`, `outcomes`, `format_details` | `text[]` | |
| `price_amount` | `integer` | Whole rupees. Check: 0 or more |
| `price_currency` | `char(3)` | Default `INR` |

## `modules` and `lessons`

- `modules`: `course_id` (cascade), `week_number` (`smallint`, unique within the course), `title`, `summary`
- `lessons`: `module_id` (cascade), `title`, `summary`, `kind` (check: `video`, `exercise`, `reading`, `live`), `duration_minutes` (`smallint`), `note` (`text`, nullable)

## `faqs` and `testimonials`

- `faqs`: `course_id` (nullable, cascade), `question`, `answer`
- `testimonials`: `course_id` (nullable, set null), `quote`, `author_name`. Never seeded.

## `enquiries`

Not content, so it has no slug, status or sort order.

| Column | Type | Notes |
|---|---|---|
| `id` | `bigint` identity | |
| `name`, `email` | `text` | |
| `phone`, `message` | `text`, nullable | |
| `course_id` | `bigint`, nullable | Set null on delete |
| `status` | `text` | Check: `new` (default), `contacted`, `closed` |
| `alert_status` | `text` | Check: `off` (default), `pending`, `sent`, `failed` |
| `consented_at` | `timestamptz` | When consent was given |
| `created_at` | `timestamptz` | Indexed, for newest-first reading and later deletion of old records |

Every foreign key has an index.

## `market_bars`

Daily prices for our own market chart. Not content: no `slug`, `status` or `sort_order`, and not in the admin. Loaded only by `python -m app.market_import`.

`id`, `market` (`text`, check: `india`, `us`), `symbol` (`text`, as in the web app's company list), `date` (`date`, the exchange's trading day), `open`, `high`, `low`, `close` (`numeric(14,4)`, in INR or USD by market; check: low above 0 and high and low contain open and close), `volume` (`bigint`, not below 0), `source` (`text`), `adjustment` (`text`, check: `raw`, `splits`, default `splits`; the importer keeps one mode per symbol), `created_at`, `updated_at`. Unique on `market`, `symbol`, `date`; loading a day again replaces it. The API never returns a bar newer than today minus 35 days in the market's time zone, whatever the table holds.

## Seed

- `market-foundations` (India), `reading-price-action` (both), `risk-and-position-sizing` (both), `us-stocks-from-india` (US), in that path order.
- Each row is inserted only if its slug is missing. Running the seed again never overwrites an edit.
- Facts on remittance, tax and currency that need checking are listed in `docs/content-to-verify.md`.

## Room for later

| Feature | What gets added |
|---|---|
| Student login | `users`, and `enrolments` linking users to courses |
| Chatbot | Reads the published courses and FAQs; hands over to an enquiry |
| Payments | `orders` linked to a course, storing the price paid at that time |
| Video | A nullable `video_id` on `lessons` |
