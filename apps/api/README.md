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

## Layout

- `app/routers.py`, `app/services.py`, `app/repositories.py`: HTTP, rules, queries
- `app/models.py`, `migrations/`: tables
- `app/admin/`: the admin. `base.py` turns plain descriptions in `views.py` into SQLAdmin forms
- `app/seed/`: demo content

## Good to know

- Run one process only. The rate limits are kept in memory.
- Behind a reverse proxy, set `TRUSTED_PROXIES`. Otherwise every visitor shares one rate limit, and admin links use `http`.
- Replacing or removing an uploaded file, or deleting its entry, deletes the file unless another entry uses it.
- Back up both the database and the media volume.
