# Browser tests

Playwright tests for the running site, in Chromium, Firefox, WebKit and a 360 px phone.

```bash
docker compose up -d --wait        # in the repository root
cd e2e
npm ci
npm run browsers                   # once
npm test                           # everything, about 6 minutes
npm run test:quick                 # Chromium only
```

- The tests delete what they create (`e2e-test…`), so they can be run again at once.
- **They restart the API container**, because the enquiry limit is kept in its memory. Do not run them against a live site.
- `last-admin-settings.spec.ts` changes the announcement and the market chart switch in the admin, and puts them back.
- If email alerts are set up, the test enquiries trigger them, so leave them off while testing.
- `market-chart.spec.ts` and the Home page test load the real TradingView chart, so they need the internet.
- WebKit on Linux may need `sudo npx playwright install-deps webkit`.
- Without root, WebKit can borrow the one library it misses on Ubuntu 24.04 (`libevent-2.1.so.7`). This is how the runs in `docs/review.md` were made. The download folder can be anywhere:

  ```bash
  mkdir /tmp/libevent && cd /tmp/libevent
  apt-get download libevent-2.1-7t64 && dpkg -x libevent-*.deb .
  cd -
  LD_PRELOAD=/tmp/libevent/usr/lib/x86_64-linux-gnu/libevent-2.1.so.7 PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npm test
  ```
- To test another copy of the stack, set the variables you started it with: `COMPOSE_PROJECT_NAME`, `WEB_PORT`, `API_PORT`, `SITE_URL`, `NEXT_PUBLIC_API_URL`. If the passwords are not the development ones, also set `ADMIN_PASSWORD` and `REVALIDATE_SECRET`.
