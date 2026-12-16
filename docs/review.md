# Test review

Retest of TST-1, TST-2 and TST-3, 16 December 2026. Tested: commit `0b9b58a`, web build `fVK3vicMsHYZJohkUpOmr`. The first round tested `452df10`.

**Ready for the owner to review: yes.** All ten earlier findings are fixed, and no blocker is open. Tell him that the enquiries list does not work on a phone yet (T11).

**Ready for the public: no.** Before launch:

1. Fix T11. T12 should go with it, because a failed email is easy to miss.
2. Send alerts through the real mail provider, and check that they arrive, are not marked as spam and can be replied to. I could only test with a local mail catcher.
3. Finish what only the owner and lawyer can do: the list in [status.md](project/status.md) under "Blocks launch". The legal pages still show six different gaps in brackets.
4. Check the real server: HTTPS, HSTS, the proxy setting for visitor addresses, backups, speed, and the form from a phone on mobile data.
5. Check once on a real Android phone, an iPhone and with a screen reader.

## Findings

| ID | Severity | Finding | Owner | State |
|---|---|---|---|---|
| T1 | Blocker | A timetable entry cannot be saved unless all seven days are ticked | backend-developer | Closed |
| T2 | Major | The stand-in photo can be published as Rajesh's own | backend-developer | Closed |
| T3 | Minor | A failed save drops the chosen file without saying so | backend-developer | Closed |
| T4 | Minor | Unknown and draft course pages are blank without JavaScript | frontend-developer | Closed |
| T5 | Minor | Changing only the ports breaks the enquiry form | lead | Closed |
| T6 | Minor | PostgreSQL logs the whole enquiry when a write fails | backend-developer | Closed |
| T7 | Minor | A copied login cookie still works after logging out | backend-developer | Closed |
| T8 | Minor | With text at 200%, phone pages scroll sideways | frontend-developer | Closed |
| T9 | Minor | Confusing words and signs in the admin | backend-developer | Closed |
| T10 | Minor | No Content-Security-Policy on the site or the admin | both | Closed |
| T11 | Major | On a phone, the enquiries list is squeezed into a 56 px strip | backend-developer | Fixed in `8fb39e7`; browser test passes |
| T12 | Minor | An alert that failed is easy to miss | backend-developer | Fixed in `8fb39e7`; lead checked the screenshots |
| T13 | Minor | The link in an alert does not lead to the enquiry after logging in | backend-developer | Fixed in `8fb39e7`; covered by pytest |
| T14 | Minor | Two documents do not know about the email alerts | lead | Fixed in `c0de229` |

### T11. On a phone, the enquiries list is squeezed into a 56 px strip

- **Steps:** log in to the admin at 390 px wide and select "Open enquiries".
- **Expected:** names and emails can be read.
- **Actual:** "Filters" takes most of the width. The list beside it is 56 px wide, so only the tick boxes show, and the search box lies over the filters. Weeks, Lessons and Common questions do the same. At 768 px the enquiries list is 194 px wide.
- **Why it matters:** alerts will often be opened on a phone. One enquiry, opened from its link, reads well there.
- **Evidence:** measured in Chromium and WebKit. Lists without filters get 356 px. The first round did not check the admin on a phone, so this is probably older than the last fixes.
- **Test:** `e2e/tests/admin.spec.ts`, "the enquiries list leaves room...", failing until fixed.

### T12. An alert that failed is easy to miss

- **Steps:** stop the mail server, send an enquiry, wait five and a half minutes, open the admin.
- **Expected:** a notice that an email could not be sent.
- **Actual:** only the words "Not sent" in the last column. No banner appears, the admin's first page says nothing, and at 1280 px wide the column is partly or fully cut off. The enquiry itself is safe and counted as new.

### T13. The link in an alert does not lead to the enquiry after logging in

- **Steps:** while logged out, open the link from an alert and log in.
- **Expected:** that enquiry. **Actual:** the admin's first page. A second tap on the link works. With T11, this is the usual path on a phone.

### T14. Two documents do not know about the email alerts

- `docs/project/status.md`, question 1, still says that an email alert "would be new work".
- `docs/content-to-verify.md` does not list the "[email provider]" gap in the new privacy text.

## Retest of T1 to T10

I repeated the original steps in a separate clone, except T8, which changes nothing.

| ID | Result now | Guarded by |
|---|---|---|
| T1 | The Monday to Friday entry can be renamed and a Friday entry saved, in Chromium, Firefox and WebKit. Once published, it showed on About at the first load. With no day ticked: "Tick at least one day." | pytest, e2e |
| T2 | Refused: "The photo is still the stand-in, not you. Upload your own photo first." A real upload works and loses the caption | pytest |
| T3 | The form says "The file you chose was not kept. Choose it again." and keeps the current photo. A file over 5 MB is refused before sending. If that check is skipped, a page inside the admin explains it | pytest, e2e (new) |
| T4 | Unknown, draft and odd addresses show the full page with header, footer, language, `noindex` and 404, with JavaScript on and off in three browsers. Publishing a course shows it at once, and making it a draft hides it at once | e2e |
| T5 | With only the three ports changed, the form stored an enquiry and the sitemap had the right address | e2e (new) |
| T6 | A refused write logs the error code and the statement without values. No personal data in any log | e2e (new) |
| T7 | The copied cookie is sent to the login after logging out | pytest |
| T8 | No sideways scroll on 13 addresses at 8 widths from 320 to 1440, in Firefox and Chrome with the text size doubled (208 checks), and in Chrome at 150% (104). All header links are visible | e2e (new) |
| T9 | Every point on the list is fixed | pytest, e2e (new) |
| T10 | Both have a policy. Scripts, pictures and requests to other sites are blocked, and nothing on the site or admin breaks | pytest, vitest, e2e (new) |

- **T9, one leftover:** lists can show "Not published yet" beside "Published", the first for the entry and the second for its status. Better words would help, but it does no harm.
- **T10, inline scripts on the site are acceptable for this version.** The site has no accounts, keeps no secrets in the browser and never shows text from visitors. React escapes all content, and stored scripts did not run. Even an injected script could not load code from another site or send data to one. The admin, which does show text from strangers, allows no inline scripts. Look again if the site gets logins or payments.
- **T8, one limit:** a tool that enlarges only the text, without the browser knowing, still makes pages scroll sideways (151 px on About at 375). Browser zoom and the browser's own text setting are fine.

## Email alerts

Tested in a clone with the `mail` profile, following `apps/api/README.md`.

| Step | Result |
|---|---|
| Turn on | Until an address is saved, the Enquiries page and Site settings say what is missing. Six wrong addresses were refused |
| Test email | Arrived at once. The page says where it went |
| Real enquiry from a course page | The visitor had an answer in 67 ms. The email has the name, email, phone, course, question and a working link. Status: Sent |
| Reply | Goes to the visitor (`Reply-To`). The sender is the site's own address |
| Mail server down | The visitor still got "Enquiry sent" in 60 ms. Tried again after 30 and 300 seconds, then "Not sent". The test button says "The mail server did not answer." |
| Mail server back before a retry | Sent |
| API restarted while waiting | Sent after the start, once |
| Wrong host, silent host, wrong encryption | A clear message each time, after 10 seconds at most |
| Address removed | Alerts off, the Enquiries page says so, and new enquiries are still stored |
| Hostile text | Line breaks in name, email or phone and two addresses in one field are refused. HTML, mail commands and encoded headers in the rest arrive as plain text. Always one recipient, no copies |
| Honeypot | No row and no email |
| Alert address | Not in any API answer, the schema or any of 10 site addresses |
| Logs | No visitor details and no alert address in the API, web, database or mail logs |
| Production | Refuses to start when any one of four mail settings is missing, without encryption, or with an admin address that is not https. The message names the setting and never prints the password. Starts with all or none |

## Measured

### Lighthouse, mobile, production build

Lighthouse 13.8, Chrome, simulated 4x CPU slowdown. Three runs each: median, with the worst in brackets.

| Page | Performance | Blocking ms | LCP ms |
|---|---|---|---|
| Home | 100 (100) | 29 (30) | 907 (907) |
| About | 100 (100) | 40 (56) | 1731 (1731) |
| Courses | 100 (100) | 31 (54) | 755 (756) |
| Market foundations | 100 (100) | 50 (53) | 906 (907) |
| Reading price action | 100 (100) | 42 (48) | 905 (906) |
| Risk and position sizing | 100 (100) | 42 (42) | 756 (756) |
| US stocks from India | 100 (100) | 46 (54) | 906 (907) |
| Contact | 100 (100) | 43 (44) | 755 (755) |
| Disclaimer | 100 (100) | 21 (37) | 755 (755) |
| Privacy | 100 (100) | 24 (39) | 755 (755) |
| Terms | 100 (100) | 23 (26) | 755 (755) |
| Refunds | 100 (100) | 31 (37) | 755 (755) |

Accessibility, best practices and SEO were 100 in all 36 runs. Layout shift was 0. Home with the CPU really slowed (DevTools) scored 99 in all three runs.

**The earlier Home score of 73 was most likely the computer, not the page.** These runs are from the first round.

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
| API, pytest on PostgreSQL 18 | 164 passed. Ruff and mypy clean |
| Web, vitest | 80 passed. Types and lint clean |
| Browser, Playwright | 185 passed, none failed, in Chromium 160, Firefox 162, WebKit 27.2 and a 360 px phone. The T11 test was added afterwards and fails in all four |

New in `e2e`: doubled text, the security policy, ports and database log settings, the photo field and the question before removing. `e2e/README.md` has the commands and how to run WebKit without root.

### Layout and accessibility

Measured again on this build, except the chart's text version and reduced motion by hand, which the browser tests repeat.

- **Width:** no sideways scroll on 13 addresses at 320, 360, 375, 768 and 1440 px in three browsers: 195 checks.
- **axe:** no violations on 13 addresses in any browser, or with sections open, form errors showing and filters on.
- **Keyboard:** Home, About, Courses, a course page and Contact, at 375 and 1440. Every stop has a visible ring and is on screen, the order follows the page, and nothing traps focus. The honeypot is never reached.
- **Chart:** works by keyboard alone. Its text version has all 24 days, the notes and the sums.
- **Finger on the chart:** an upward swipe scrolled the page by 174 px and left the day at 24. A sideways drag moved day 24 to 6. Emulated touch in Chromium.
- **Reduced motion:** nothing on Home moves, and the finished chart is there at once.

### Content updates

From the first round. The browser tests repeated the database edit, and the retest repeated admin changes to the photo, timetable and a course.

- A course edited in the database showed on the second visit after 61 seconds.
- In the admin, a new photo, 13 years, an added rule, a certificate and a timetable entry each showed on About at the first load.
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

Repeated in the retest, except the stored script in every box: this time only the timetable and the enquiry form.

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
| Headers | `nosniff`, frame and referrer rules on the site and admin. Both have a Content-Security-Policy |
| File paths | Attempts to leave `/media` give 404. The image resizer refuses other sites |
| Secrets in git | None in any commit. Only marked development defaults, which production refuses |
| Personal data in logs | Clean in the API, web and database |
| Dependencies | `npm audit` and `pip-audit`: no known vulnerabilities |
| Clean clone | Following only README.md, with other ports: images built in 63 seconds without Docker's layer cache, and the site answered 19 seconds after `up`. Base images were already on the computer. Uploads survived `down` and `up` in the first round |

### Compliance

I read all course, question, profile and legal text in the first round. Since then only one privacy sentence changed, about the alerts.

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
| API-3 | Field, honeypot, limit and log tests pass; the browser tests confirm stored rows. No data in logs (T6) | Yes |
| API-4 | Editing, photo, timetable and messages work (T1, T2, T3, T9). T11 is separate | Yes |
| API-5 | Order, filter, status and read-only tests pass | Yes |
| API-6 | Upload checks above; files survive `down` and `up` | Yes |
| API-7 | Seed tests pass; all text read | Yes |
| WEB-3 | Photo and timetable changes reach About; captions follow the flag | Yes |
| WEB-6 | Real submission, errors, 429, offline and 500 pass in four browsers | Yes |
| WEB-7 | Legal pages and 404 pass; missing and draft courses also work without JavaScript | Yes |
| INT-1 | Keyboard, touch, toggle, text version and reduced motion pass | Yes |
| INT-2 | Clock changes, midnight and text version pass | Yes |
| INT-3 | Filter, link, count, syllabus and form tests pass | Yes |

## Not checked

- **Real email.** No real provider, inbox, spam filter or login to a mail server. The reply address was read in the message, not used from a mail program.
- **Real phones, Safari and screen readers.** WebKit on Linux is close to Safari, not the same. It needed one borrowed system library, see `e2e/README.md`.
- **Removing entries through the admin in a browser.** The Python tests cover it; I only read the dialog.
- **HTTPS, a proxy and a public server.** Local speed says nothing about hosting or distance.
- **A computer with no Docker images at all.**
- **Axe, keyboard and contrast in the admin.** Only the public site was measured.
- **Legal and tax facts,** listed in `docs/content-to-verify.md`.
- **Market hours at the source.** Broker and press pages agree with 9:15 am to 3:30 pm. They also describe a closing auction after 3:30 for some shares since 7 December; the caption's "excluding special sessions" covers it.

## To re-test

After T11 to T13 are fixed, repeat their steps, then run `npm test` in `e2e`. All of it should pass.
