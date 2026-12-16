# Data model

PostgreSQL. Created only through Alembic migrations.

```
profiles          site_settings

courses 1 ──< modules 1 ──< lessons
   │
   ├──< faqs           course_id null = general question
   ├──< testimonials   course_id null = about Rajesh's teaching overall
   └──< enquiries      course_id null = no course chosen
```

## Shared columns

Every **content** table (`profiles`, `site_settings`, `courses`, `modules`, `lessons`, `faqs`, `testimonials`) has:

| Column | Type | Notes |
|---|---|---|
| `id` | `bigint` identity, primary key | |
| `slug` | `text` | Unique. For `modules` and `lessons`, unique within the parent |
| `status` | `text` | `draft` (default) or `published`, by check constraint |
| `sort_order` | `integer` | Default 0 |
| `created_at`, `updated_at` | `timestamptz` | A trigger sets `updated_at`, so hand edits in SQL are covered |

## `profiles`

`name`, `headline`, `short_bio`, `story`, `vision`, `mission` (`text`), `years_trading` (`smallint`), `photo_url`, `photo_alt` (`text`, nullable), `approach`, `markets`, `class_steps`, `trading_day` (`jsonb`).

The `jsonb` lists are short, always read together with the profile and never queried alone. Pydantic checks their shape on read. The API serves the first published profile.

## `site_settings`

`site_name`, `tagline`, `short_disclaimer` (`text`), `contact_email`, `contact_phone` (`text`, nullable). One row.

## `courses`

| Column | Type | Notes |
|---|---|---|
| `title`, `summary`, `description` | `text` | |
| `market` | `text` | Check: `india`, `us`, `both` |
| `level` | `text` | Check: `beginner`, `intermediate`, `all_levels` |
| `duration_weeks` | `smallint` | Check: above 0 |
| `format`, `prerequisites` | `text` | Short, for comparison |
| `who_for`, `who_not_for`, `outcomes`, `format_details` | `text[]` | |
| `price_amount` | `integer` | Whole rupees. Check: 0 or more |
| `price_currency` | `char(3)` | Default `INR` |

## `modules` and `lessons`

- `modules`: `course_id` (cascade), `week_number` (`smallint`, unique within the course), `title`, `summary`
- `lessons`: `module_id` (cascade), `title`, `summary`, `duration_minutes` (`smallint`), `note` (`text`, nullable)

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
| `consented_at` | `timestamptz` | When consent was given |
| `created_at` | `timestamptz` | Indexed, for newest-first reading and later deletion of old records |

Every foreign key has an index.

## Seed

- `market-foundations` (India), `reading-price-action` (both), `risk-and-position-sizing` (both), `us-stocks-from-india` (US), in that path order.
- Each row is inserted only if its slug is missing. Running the seed again never overwrites an edit.
- Facts on remittance, tax and currency that need checking are listed in `docs/content-to-verify.md`.

## Room for later

| Feature | What gets added |
|---|---|
| CMS or admin | Write endpoints on the same tables, plus a call that revalidates the web app at once |
| Student login | `users`, and `enrolments` linking users to courses |
| Payments | `orders` linked to a course, storing the price paid at that time |
| Video | A nullable `video_id` on `lessons` |
