#!/bin/sh
set -e
alembic upgrade head
python -m app.seed --if-empty
# One process: the rate limits are kept in memory.
# Proxy headers are read by the app, and only from TRUSTED_PROXIES.
exec uvicorn --factory app.main:create_app --host 0.0.0.0 --port 8000 --no-proxy-headers --no-access-log --no-server-header
