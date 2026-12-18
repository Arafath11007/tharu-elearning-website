# EduFex

The website of Rajesh, who trades Indian and US stocks and teaches trading. Visitors get to know him, compare his courses and send an enquiry. Rajesh edits the content in a password-protected admin.

The teacher's details, courses and photo are placeholders. See [Before launch](#before-launch).

## Start it

You need Docker with Compose. From this folder:

```bash
docker compose up
```

| What | Address |
|---|---|
| Website | http://localhost:3000 |
| Admin | http://localhost:8000/admin, login `admin` / `dev-only-admin` |
| API documentation | [docs/api.md](docs/api.md) |

The website starts last, because it builds its pages from the API's content. If a port is taken, copy `.env.example` to `.env` and change it there.

`docker compose down` stops everything and keeps the content. Adding `-v` also deletes the database and uploaded files.

## Edit the content

Use the admin. Saving there refreshes the website straight away.

| To change | Go to |
|---|---|
| Name, story, years of experience, photo, approach | Profile, photo, announcement, chart |
| Announcement bar, market chart on Home | Profile, photo, announcement, chart |
| Weekly timetable and live hours | Weekly timetable |
| Work history and track record | Career and teaching history |
| Registrations and certificates | Certificates and registrations |
| Contact details, tagline, risk notice | Site settings |
| Courses | Courses, Weeks, Lessons, Common questions |
| Messages from visitors | Enquiries |

- Tick boxes that start with **Show as** ("Not published yet", "Example hours", "Placeholder photo") keep example entries clearly marked on the site. Untick one only when the entry is real.
- **Draft** entries are not shown on the website.
- Rajesh gets an email for each enquiry once a mail server is set (see [Put it online](#put-it-online)) and **Send enquiry alerts to** is filled in under Site settings. Until then, check the admin regularly.

The market chart on Home is off at first, and a practice chart with invented prices shows instead. To switch it on, open **Profile, photo, announcement, chart**, tick **Show the market chart** under "Market chart on Home" and save. On the public website, do this only after a lawyer has confirmed it is allowed.

A change made directly in the database appears after about a minute, on the second visit.

These are in the code, not the admin: the chart examples (`apps/web/lib`), the legal pages (`apps/web/content/legal.ts`), and the picture shown with shared links, which `apps/web/link-preview/build.mjs` creates.

## Work on the code

| Part | Where | Notes |
|---|---|---|
| Website | `apps/web` | Next.js, TypeScript, Tailwind CSS |
| API, admin and database | `apps/api` | FastAPI, SQLAlchemy, PostgreSQL. See [its README](apps/api/README.md) |
| Browser tests | `e2e` | Playwright |
| Design, decisions, plan | `docs` | Start with `brief.md` |

Commands and conventions are in [CLAUDE.md](CLAUDE.md). The agents that build the project are defined in `.claude/agents`.

## Put it online

1. Copy `.env.example` to `.env`, set `ENVIRONMENT=production` and fill in every value marked required. The API refuses to start with development passwords.
2. Set `SITE_URL`, `NEXT_PUBLIC_API_URL` and `CORS_ORIGINS` to the public addresses. With a wrong `SITE_URL`, shared links show no picture.
3. Put a reverse proxy with HTTPS in front. The containers only listen on the server itself. Set `TRUSTED_PROXIES`, or all visitors share one enquiry limit.
4. Run one API process, because it keeps the rate limits in memory.
5. Set `ADMIN_URL` and the mail settings (`SMTP_...`, `MAIL_FROM`), then use **Send a test email** in Site settings.
6. If PostgreSQL is hosted elsewhere, set `log_error_verbosity=terse` there too, so it never logs a visitor's details.
7. Back up the database and the `media` volume.

The website builds its pages each time its container starts, so the API must be running first.

## Before launch

- Replace the photo, story, years of experience, timetable and course promises with real ones. [docs/content-to-verify.md](docs/content-to-verify.md) lists what to confirm.
- Add real registrations and certificates, or leave the section marked "Not published yet".
- Have a lawyer review the Disclaimer, Privacy, Terms and Refunds pages, and the rules on price data in lessons and in the market chart on Home. Keep that chart off until then.
- Decide how long enquiries are kept, and who answers them.
- Open questions are in [docs/project/status.md](docs/project/status.md).

## What comes next

| Feature | Starting point |
|---|---|
| Full CMS | The content tables already have a slug, status, order and dates. The admin can be replaced without touching the website, as long as it calls `POST /api/revalidate` after a save |
| Student accounts | Add `users` and `enrolments` |
| Payments | Add `orders`, storing the price paid at that time |
| Course videos | Add a `video_id` to `lessons` |
| Chatbot | Answer from the published courses and FAQs, and hand over to an enquiry |

Details are in [docs/data-model.md](docs/data-model.md).
