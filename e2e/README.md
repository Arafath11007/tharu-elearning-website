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
- If email alerts are set up, the test enquiries trigger them, so leave them off while testing.
- WebKit on Linux may need `sudo npx playwright install-deps webkit`.
- To test another copy of the stack, set the variables you started it with: `COMPOSE_PROJECT_NAME`, `WEB_PORT`, `API_PORT`, `SITE_URL`, `NEXT_PUBLIC_API_URL`. If the passwords are not the development ones, also set `ADMIN_PASSWORD` and `REVALIDATE_SECRET`.
