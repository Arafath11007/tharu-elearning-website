# Test review

TST-1, TST-2 and TST-3, 16 December 2026. Tested: commit `452df10`, web build `inLTVFCZkwXkDxjg8Jqn0`.

**Not ready for owner review yet.** Fix T1 and T2 first: one blocker and one major. Eight minor findings can follow.

- The source in the running containers was identical to `452df10`, by checksum. Tests that change content ran in a separate clone of that commit.
- **Not covered:** email alerts (`6b6f751`) were committed during this review and have not been tested here.

## Findings

| ID | Severity | Finding | Owner | State |
|---|---|---|---|---|
| T1 | Blocker | A timetable entry cannot be saved unless all seven days are ticked | backend-developer | Open |
| T2 | Major | The stand-in photo can be published as Rajesh's own | backend-developer | Open |
| T3 | Minor | A failed save drops the chosen file without saying so | backend-developer | Open |
| T4 | Minor | Unknown and draft course pages are blank without JavaScript | frontend-developer | Open |
| T5 | Minor | Changing only the ports, as the README says, breaks the enquiry form | lead | Open |
| T6 | Minor | PostgreSQL logs the whole enquiry when a write fails | backend-developer | Open |
| T7 | Minor | A copied login cookie still works after logging out | backend-developer | Open |
| T8 | Minor | With text at 200%, phone pages scroll sideways | frontend-developer | Open |
| T9 | Minor | Confusing words and signs in the admin | backend-developer | Open |
| T10 | Minor | No Content-Security-Policy on the site or the admin | both | Open |

### T1. A timetable entry cannot be saved unless all seven days are ticked

- **Steps:** Admin, Weekly timetable, open "Preparation, Indian market" (Monday to Friday), change its name, Save. Or add an entry for Friday only.
- **Expected:** it saves.
- **Actual:** nothing is saved. The browser points at an unticked day: "Please check this box if you want to proceed." It saves only with all seven days ticked.
- **Evidence:** seen in Chromium and Firefox. All seven day boxes carry `required`; the e2e test finds the same in Chromium, Firefox, WebKit and phone size. With the browser's check switched off, the server accepts Friday only and About shows "Friday, 11:30 pm", so only the form is wrong.
- **Why it blocks:** Rajesh cannot set his live hours, which brief 10.4 asks for. The Python tests post directly and cannot see this.
- **Test:** `e2e/tests/admin.spec.ts`, failing until fixed.

### T2. The stand-in photo can be published as Rajesh's own

- **Steps:** Admin, Profile and photo. Upload nothing. Untick "This is a stand-in photo", type a description, Save.
- **Expected:** refused, because the photo is still the bundled stand-in.
- **Actual:** saved. About shows a stranger's portrait with no "Placeholder photo" caption and the description "Rajesh at his desk".
- **Why it matters:** brief 10.6 and section 7. T3 makes it easy to do by accident.

### T3. A failed save drops the chosen file without saying so

- **Steps:** Profile and photo: choose a photo, untick the stand-in box, leave the description empty, Save.
- **Expected:** the form says the file must be chosen again, and still shows the current photo.
- **Actual:** "Please correct the errors below." The file box is empty and the current photo is gone from the form. Filling in the description and saving again keeps the old photo, now unmarked (T2). A request over about 6 MB shows a bare page, "That file is too large", outside the admin.

### T4. Unknown and draft course pages are blank without JavaScript

- **Steps:** open `/courses/nope` with JavaScript off, then `/nope`. A draft course answers through the same code; I checked its status and text with JavaScript on only.
- **Expected:** both show "This page is missing" with header and footer.
- **Actual:** `/courses/nope` has no text at all. `/nope` is fine. With JavaScript on, both are right. The status is 404 and `noindex` is set in every case.
- **Evidence:** the HTML body has no visible text and starts `<html id="__next_error__">` without a language. On a slow connection the page is blank until the scripts arrive.
- **Test:** `e2e/tests/pages.spec.ts`, failing until fixed.

### T5. Changing only the ports breaks the enquiry form

- **Steps:** clean clone, set `DB_PORT`, `API_PORT` and `WEB_PORT`, start, send an enquiry.
- **Expected:** it is stored, or the README says what else to set.
- **Actual:** the form calls port 8000 and the browser blocks it: "Your enquiry was not sent. Check your connection". The sitemap also points to port 3000.
- **Fix in:** README and `.env.example`. `NEXT_PUBLIC_API_URL`, `SITE_URL` and `CORS_ORIGINS` must change too. With those set, the same form worked.

### T6. PostgreSQL logs the whole enquiry when a write fails

- **Evidence:** 12 lines in the `site-db-1` log read `DETAIL: Failing row contains (2, Zubeida Private, zubeida@example.com, 9812345670, my confidential question, ...`. The person is invented; the lines come from the API's own log test.
- **Expected:** no name, email, phone or message in any container log (`docs/api.md`, Privacy).
- **Likelihood:** low, because it needs a write that PostgreSQL rejects. API and web logs are clean. `log_error_verbosity=terse` would leave out the detail.

### T7. A copied login cookie still works after logging out

- **Steps:** log in, copy the cookie, log out, request the enquiry list with the copy.
- **Expected:** refused. **Actual:** 200, until the cookie is 8 hours old. Changing the password ends every session, as intended.

### T8. With text at 200%, phone pages scroll sideways

- **Steps:** Firefox, default text size doubled, 375 px wide.
- **Expected:** the header links wrap to another row (`docs/design.md`, Mobile navigation).
- **Actual:** "Contact" is cut off and all six pages measured scroll sideways: 96 px at 375, 111 px at 360. On Courses, "Intermediate" is cut off as well. The one course page measured also scrolls 15 px at 768, 1280 and 1440.
- Browser zoom at 200% is fine on every page.

### T9. Confusing words and signs in the admin

- Help says "Untick this" beside a sliding switch, on new entries where it is already off.
- Lists show a green tick for "Placeholder" and a red cross for a real entry, which reads backwards.
- Removing asks "This will permanently delete certificate or registration 4?" It should name the entry.
- Nothing says "Saved" after saving. New entries start as Draft, so a new entry seems not to work.
- "Remove" on a profile row acts at once. It is only kept if you save, but nothing says so.
- Two different error headings: "Please correct the errors below." and "Nothing was saved yet...". The second is better.
- An enquiry is headed "Id: 2", with columns "Column" and "Value".

### T10. No Content-Security-Policy

No hole was found that it would close. It would limit the damage if one appeared, mainly in the admin, which shows text typed by strangers. HTTPS headers (HSTS) depend on the proxy and belong in the launch steps.

## Measured

### Lighthouse, mobile, production build

Lighthouse 13.8, Chrome, simulated 4x CPU slowdown. Three runs each: median, with the worst in brackets.

| Page | Performance | Blocking ms | LCP ms |
|---|---|---|---|
| Home | 100 (100) | 26 (28) | 905 (905) |
| About | 100 (99) | 39 (41) | 1734 (2239) |
| Courses | 100 (100) | 41 (68) | 757 (757) |
| Market foundations | 99 (99) | 127 (127) | 758 (761) |
| Reading price action | 100 (100) | 65 (79) | 906 (907) |
| Risk and position sizing | 100 (100) | 68 (73) | 756 (756) |
| US stocks from India | 99 (99) | 104 (137) | 907 (910) |
| Contact | 100 (100) | 51 (88) | 755 (757) |
| Disclaimer | 100 (100) | 65 (77) | 756 (757) |
| Privacy | 100 (100) | 37 (52) | 756 (760) |
| Terms | 100 (100) | 34 (71) | 756 (756) |
| Refunds | 100 (99) | 57 (103) | 755 (757) |

Accessibility, best practices and SEO were 100 in all 36 runs. Layout shift was 0.

**The earlier Home score of 73 was most likely the computer, not the page.**

| Test | Runs | Result |
|---|---|---|
| Home, simulated | 38 | 37 scored 99 or 100. One scored 78 with 983 ms blocking |
| Home, with the CPU really slowed (DevTools) | 5 | Median 99, worst 98, blocking at most 108 ms |
| Home, ten busy programs running | 12 | Median 90, worst 82, blocking up to 719 ms |
| Contact, ten busy programs running | 12 | Median 95, worst 90, blocking up to 413 ms |

- In the run that scored 78, 961 ms went to one task that Lighthouse could not link to any script or page code.
- A busy computer lowers every page. Home drops most because it does the most work, so a busy phone will feel it there first.
- The machine was not fully idle: other agents and a desktop browser kept the load between 2 and 4.5 on 12 cores.

### Automated tests

| Suite | Result |
|---|---|
| API, pytest on PostgreSQL 18 | 108 passed. Three are new: `/health` gives 503 when nothing listens, the password is wrong or the database is missing |
| Web, vitest | 79 passed. Types and lint clean, also for the API |
| Browser, Playwright | 154 passed, 8 failed, in Chromium 160, Firefox 162, WebKit 27.2 and a 360 px phone. The failures are T1 and T4, each in all four |

`e2e/README.md` has the commands. Two full runs in a row gave the same result and left no test rows behind.

### Layout and accessibility

- **Width:** no sideways scroll on 13 addresses at 320, 360, 375, 768 and 1440 px in three browsers: 195 checks.
- **axe:** no violations on 13 addresses in any browser, or with sections open, form errors showing and filters on.
- **Keyboard:** Home, About, Courses, a course page and Contact, at 375 and 1440. Every stop has a visible ring and is on screen, the order follows the page, and nothing traps focus. The honeypot is never reached.
- **Chart:** works by keyboard alone. Its text version has all 24 days, the notes and the sums.
- **Finger on the chart:** an upward swipe scrolled the page by 168 px and left the day at 24. A sideways drag moved day 24 to 6. Emulated touch in Chromium.
- **Reduced motion:** nothing on Home moves, and the finished chart is there at once.

### Content updates

- A course edited in the database showed on the second visit after 61 seconds.
- In the admin, a new photo, 13 years, an added rule, a certificate and a timetable entry each showed on About at the first load. The timetable entry was saved with the browser's check off, because of T1.
- With the database stopped, About still answered 200 and `/health` answered 503. Both recovered.

### US session in Indian time

Compared with Python's time zone data and a hand calculation, on the Friday before and Monday after all six clock changes from 2026 to 2028. All 12 dates match, for visitors in India, Los Angeles and Auckland.

| Date | US session, IST |
|---|---|
| Fri 6 March 2026 | 8 pm to 2:30 am |
| Mon 9 March 2026 | 7 pm to 1:30 am |
| Fri 30 October 2026 | 7 pm to 1:30 am |
| Mon 2 November 2026 | 8 pm to 2:30 am |

### Security

| Check | Result |
|---|---|
| Admin without a login | Every list, add, edit, detail, export and delete address on 11 pages sends you to the login. The forged cookie was refused |
| Login throttling | Five wrong tries, then 429 for 15 minutes, even with the right password |
| Cross-site requests | 403 from another site, and with no origin. Cookie is `HttpOnly` and `SameSite=Strict` |
| Stored script | Tried in every free-text box of 10 admin pages and in an enquiry. Shown as text everywhere, never run |
| Uploads | Renamed text, HTML and SVG, oversized files and a 64-megapixel picture refused. Hidden photo data and an attached script are removed |
| Uploaded PDF | Content is not inspected beyond its start and end. Served as `application/pdf` with `nosniff` |
| Links | `javascript:`, `data:`, `//` and empty addresses refused |
| CORS | Only the site's address is allowed |
| Headers | `nosniff`, frame and referrer rules on the site and admin. See T10 |
| File paths | Attempts to leave `/media` give 404. The image resizer refuses other sites |
| Secrets in git | None in any commit. Only marked development defaults, which production refuses |
| Personal data in logs | API and web clean. See T6 for the database |
| Dependencies | `npm audit` and `pip-audit`: no known vulnerabilities |
| Clean clone | Healthy with seeded content in 23 seconds, with Docker layers already cached. Uploads survived `down` and `up` |

### Compliance

I read all course, question, profile and legal text.

- No profit claims, win rates, calls, testimonials, invented credentials or "live trading" promises.
- The chart label, the footer risk notice and one risk notice in each course page's price panel are present.
- Six empty slots say "to be added" in words, and example hours are labelled. None could pass as real in a screenshot.
- No control suggests buying, enrolling, logging in, playing or chatting.
- The admin warns against profit claims but cannot stop Rajesh typing one.

## Tickets

| Ticket | Evidence | Can close |
|---|---|---|
| API-1 | Migration tests pass. `/health` gives 200 and 503, also with the real database stopped | Yes |
| API-2 | Contract, filter, draft and schema tests pass | Yes |
| API-3 | Field, honeypot, limit and log tests pass; the browser tests confirm stored rows. T6 is separate | Yes |
| API-4 | Works except the timetable (T1) | **No** |
| API-5 | Order, filter, status and read-only tests pass | Yes |
| API-6 | Upload checks above; files survive `down` and `up` | Yes |
| API-7 | Seed tests pass; all text read | Yes |
| WEB-3 | Photo and timetable changes reach About; captions follow the flag | Yes. T1 is in the admin |
| WEB-6 | Real submission, errors, 429, offline and 500 pass in four browsers | Yes |
| WEB-7 | Legal pages and 404 pass; draft course is blank without JavaScript (T4) | With T4 noted |
| INT-1 | Keyboard, touch, toggle, text version and reduced motion pass | Yes |
| INT-2 | Clock changes, midnight and text version pass | Yes |
| INT-3 | Filter, link, count, syllabus and form tests pass | Yes |

## Not checked

- **Email alerts,** added after the commit under test.
- **Real phones, Safari and screen readers.** WebKit on Linux is close to Safari, not the same. WebKit here needed one missing system library, borrowed without installing it.
- **Removing entries through the admin in a browser.** The Python tests cover it; I only read the dialog.
- **HTTPS, a proxy and a public server.** Local speed says nothing about hosting or distance.
- **A first start without cached Docker layers.**
- **Legal and tax facts,** listed in `docs/content-to-verify.md`.
- **Market hours at the source.** Broker and press pages agree with 9:15 am to 3:30 pm. They also describe a closing auction after 3:30 for some shares since 7 December; the caption's "excluding special sessions" covers it.

## To re-test

After the fixes, repeat the steps above for each finding, then run `npm test` in `e2e`. All of it should pass.
