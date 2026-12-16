FROM python:3.14-slim

COPY --from=ghcr.io/astral-sh/uv:0.13.12 /uv /bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never \
    PATH="/srv/.venv/bin:$PATH" PYTHONUNBUFFERED=1 MEDIA_DIR=/data/media

WORKDIR /srv
COPY pyproject.toml uv.lock ./
RUN uv sync --locked --no-dev

COPY alembic.ini start.sh ./
COPY migrations migrations
COPY app app

RUN useradd --system --uid 1000 edufex && mkdir -p /data/media && chown -R edufex /data
USER edufex
VOLUME /data/media
EXPOSE 8000
CMD ["sh", "start.sh"]
