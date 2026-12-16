# Decisions

Choices made where the brief was silent. Newest at the bottom of each section.

## Process

- **Agent names.** The owner asked for strategist, front-end developer, backend developer and tester. They take over the roles of `designer`, `web-builder`, `api-builder` and `reviewer`.
- **frontend-design skill is stored in the repository** (`.claude/skills/frontend-design`), copied from the official Anthropic marketplace, so a clean clone has it.

## Design

- **The losing trade is the India example, and it shows first.** Most visitors are in India, and it supports the risk-first message.
- **The winning example shows no money made.** It gives the planned risk and the planned exit only, so it cannot read as a profit claim. Notes avoid "I bought", since the trades are invented.
- **"One focal mark per screen" limits all marigold.** The brief allows both highlighter strokes and one focal mark; the stricter reading is simpler.
- **Solid cobalt marks live time with Rajesh** in the timetable and the lesson chart, so marigold keeps one job.
- **Form errors use ink, an icon and bold text,** with one highlighted summary. Loss red is for charts only.
- **Expanding sections open at once and the content fades.** Animating height would break the "transform and opacity only" rule.
- **The trading day runs from 6 am to 6 am IST,** so the US session is not split at midnight.
- **The chosen weekday stands for its next date,** which settles New York's clock. This replaces the winter and summer toggle.
- **The teacher area stays on About,** with anchors. His story and the proof for it answer one question, and a separate page would hold only empty slots for now.
- **Rajesh's years of experience are stated as a fact, in the first person.** "I have traded Indian and US stocks for 12 years" shows whose words they are without casting doubt. The owner must confirm the number before launch.
- **A line connects a credential to its proof when there is a document.** Without one, the page offers "Ask Rajesh for a copy". All empty slots share one marked box.
- **Empty slots ignore what is typed in the admin.** The web app writes their text from the entry's kind, so a half-filled entry cannot look real.
- **Example hours never produce a next live session.** They appear dashed and labelled.
- **The stand-in photo has fixed alt text** ("Placeholder portrait, not Rajesh") and its caption sits inside the picture.
- **Courses asks "How many hours a week do you have?"** Self-paced courses have no fixed length, so this answers the question a fixed number cannot.
- **Home requests each course's details at build time,** to draw study time per week. This needs no new API field.
- **Two fixed cuts of Bricolage Grotesque replace the variable file,** loaded with `next/font/local`. They add a condensed headline style and cut the font download from 139 KB to 64 KB.
- **No menu button on phones.** Three short links fit beside the name at 360 px.
- **The risk disclaimer on course pages sits in the price panel,** beside the price and button, and not again after the form. The Courses list relies on the footer.
- **No GSAP.** Nothing in the plan is tied to scrolling.
- **Amounts are set in Bricolage Grotesque.** Instrument Sans has no rupee sign.
- **Courses keeps its tablet layout up to 1343 px.** From 1024 px the three planned columns leave too little room: "11 weeks" ran into the price.
- **With doubled text on a phone, Rajesh's week is a written list.** The drawing has no room at that size, and the list says the same.
- **The site's security policy allows inline scripts.** Next.js needs them for static pages; blocking them would mean rendering every visit. Scripts from other sites and requests to other sites are still blocked.

## API and data

- **Site settings come with `/profile`.** The brief lists no settings endpoint, and every page needs both.
- **Filters include the wider group.** "India" also shows courses for both markets, and "Beginner" also shows "All levels" courses. Otherwise the risk course would vanish for the people it suits.
- **Filtering happens in the browser** on the full list, so the Courses page stays static. The API supports the same filters.
- **Chart replay examples live in the web code,** not the database. They are a drawing with tightly linked numbers, and the brief does not list them as editable content.
- **Rate limit is kept in memory.** This needs no extra service and stores no IP addresses, but counts reset on restart and it needs a single API process. Move it to Redis before running several.
- **The web app builds when its container starts,** after the API is healthy. Static pages need the seeded API, which does not exist while Docker images are being built. The first start is slower as a result.
- **Pages refresh every 60 seconds.** Saving in the admin refreshes them at once; a direct database edit waits for the 60 seconds.
- **Enquiries are read in the admin, and each one sends Rajesh an email** (the owner agreed on 16 December 2026). It uses any standard mail server, so no provider is tied in. The email holds the visitor's details so he can reply from his phone, which means a deletion request also covers his inbox.
- **"Set from the backend" means a small admin** at `/admin` on the API host, built with a ready-made library. The owner's other scope notes still rule out student accounts and payments for now.
- **The timetable is weekly.** The owner asked for the teacher's live times to be set from the backend. Weekly blocks with a type cover both his working day and when students can reach him live.
- **Track record excludes returns.** It shows history and documents that can be checked, in line with section 7.
- **Third-party skills:** installed and official ones only. Unreviewed skills from the internet can carry instructions or code, so any new one is read before use.
