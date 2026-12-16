# EduFex API

FastAPI and PostgreSQL, with an admin at `/admin`. The contract is in [docs/api.md](../../docs/api.md).

## Run

`docker compose up` from the repository root starts the database and the API on http://localhost:8000. It applies migrations, and adds the demo content if the site is empty. The development login is `admin` with `dev-only-admin`. Production settings are described in `.env.example`.

## Work on it

Run these from `apps/api`. The tests need the database: `docker compose up -d db`.

| Task | Command |
|---|---|
| Install | `uv sync` |
| Test | `uv run pytest` |
| Lint and format | `uv run ruff check .` and `uv run ruff format .` |
| Type check | `uv run mypy` |
| Export the schema after changing the API | `uv run python -m app.openapi` |

The tests drop and recreate `edufex_test` and `edufex_migrations_test`. `TEST_DATABASE_URL` changes the server.

These commands need the API's settings, so run them in its container, from the repository root:

| Task | Command |
|---|---|
| Migrate | `docker compose exec api alembic upgrade head` |
| Add missing demo content, leaving existing rows alone | `docker compose exec api python -m app.seed` |

## Enquiry alerts

Each enquiry sends one email when there is a mail server (the `SMTP_` settings and `MAIL_FROM`) and an address in the admin under Site settings, "Send enquiry alerts to". Otherwise alerts are off.

To try them without sending real email, put the four Mailpit lines from `.env.example` in `.env`, then:

1. Run `docker compose --profile mail up -d`.
2. In the admin, open Site settings, fill in "Send enquiry alerts to" and save.
3. Select "Send a test email", and read it at http://localhost:8025.

A failed alert is tried again after 30 seconds and after 5 minutes. If the API stops in between, the next start continues with alerts from the last day and marks older ones "Not sent". A stop at the very moment of sending can lead to a second copy.

## Layout

- `app/routers.py`, `app/services.py`, `app/repositories.py`: HTTP, rules, queries
- `app/models.py`, `migrations/`: tables
- `app/admin/`: the admin. `base.py` turns plain descriptions in `views.py` into SQLAdmin forms
- `app/alerts.py`: enquiry emails
- `app/seed/`: demo content

## Good to know

- Run one process only. The rate limits are kept in memory.
- Any PostgreSQL that is not started by our `docker-compose.yml` needs `log_error_verbosity = terse`, and `log_parameter_max_length_on_error` at its default of `0`. Otherwise a refused write puts a visitor's details in its log. Add `%e` to `log_line_prefix` to keep the error code.
- Admin logins are kept in memory. Logging out ends the login on the server, and restarting the API logs everyone out.
- The admin runs no inline scripts or styles (see `ADMIN_CSP` in `app/middleware.py`). Put them in `app/admin/assets/`.
- Behind a reverse proxy, set `TRUSTED_PROXIES`. Otherwise every visitor shares one rate limit, and admin links use `http`.
- Replacing or removing an uploaded file, or deleting its entry, deletes the file unless another entry uses it.
- Back up both the database and the media volume.
