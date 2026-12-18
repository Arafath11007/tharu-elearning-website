# EduFex

Website, API and admin for Rajesh, a trading teacher. `docs/brief.md` is the source of truth, and its latest numbered section wins over earlier ones.

## Commands

| Task | Where | Command |
|---|---|---|
| Start everything | root | `docker compose up` |
| Rebuild after a code change | root | `docker compose up -d --build --wait` |
| Website checks | `apps/web` | `npm run typecheck`, `npm run lint`, `npm test` |
| API checks | `apps/api` | `uv run pytest`, `uv run ruff check .`, `uv run ruff format --check .`, `uv run mypy` |
| After changing the API's shape | `apps/api`, then `apps/web` | `uv run python -m app.openapi`, then `npm run types:api` |
| New migration | root | `docker compose exec api alembic revision --autogenerate -m "..."`, then read it |

API tests need `docker compose up -d db`. Browser tests are in `e2e`.

## Rules

- **Contract:** `docs/api.md` first, then code on both sides.
- **Content:** profile, course, lesson and FAQ text lives in the database. Never put it in components.
- **API layers:** router, service, repository. No abstraction without a second user.
- **Design:** follow `docs/design.md` and the approved prototypes in `docs/redesign`. Colours come only from the token file: one neutral ramp, one ink, one accent. Our own candles are hollow or filled, never red and green.
- **Motion:** only transform, opacity and SVG stroke, always with a reduced-motion version.
- **Time:** US session hours come from `America/New_York`, never a fixed offset.
- **Compliance:** no profit claims, win rates, calls or real market data, except the neutral chart the visitor chooses on Home (brief section 12). No invented testimonials, credentials or numbers. Placeholders must look like placeholders.
- **No fake controls:** nothing that looks like buy, enrol, log in, play or chat until it works.
- **Enquiries are personal data:** never log them, and delete test ones.
- **Unclear?** Choose the simpler option and add a line to `docs/decisions.md`.

## Team

Agents are in `.claude/agents`: `project-manager`, `strategist`, `ui-ux-engineer`, `frontend-developer`, `backend-developer`, `tester`, `trading-expert` (market data, licences and market rules). A visible change goes back to `ui-ux-engineer` (look and use) and `strategist` (message) before release. `tester` reports and never fixes feature code.
