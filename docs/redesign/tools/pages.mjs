// Builds docs/redesign/page-*.html from home-v2.html (tokens, header, footer), pages.css,
// the seed profile, courses.json (a copy of the seed courses) and the wording in copy-v2.md.
// Run: node docs/redesign/tools/pages.mjs
import fs from 'node:fs';
const here = new URL('.', import.meta.url).pathname, out = here + '../', root = here + '../../../';
const home = fs.readFileSync(out + 'home-v2.html', 'utf8'), read = (f) => fs.readFileSync(f, 'utf8');
const P = JSON.parse(read(root + 'apps/api/app/seed/profile.json')), COURSES = JSON.parse(read(here + 'courses.json'));
P.approach[0].title = 'Decide the loss first'; // copy-v2.md, section 9
const e = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '’').replace(/"([^"]*)"/g, '“$1”');
const grab = (re) => { const m = home.match(re); if (!m) throw new Error('Not found: ' + re); return m[0]; };
const css = grab(/<style>[\s\S]*?<\/style>/).slice(7, -8), logo = grab(/<a class="logo"[\s\S]*?<\/a>/).replace('href="#"', 'href="home-v2.html"');
const first = grab(/<!--first-->[\s\S]*?<!--\/first-->/), loader = grab(/<!--loader-->[\s\S]*?<!--\/loader-->/), lh = grab(/<!--loader-height-->[\s\S]*?<!--\/loader-height-->/), motionjs = grab(/\/\*motion-js\*\/[\s\S]*?\/\*\/motion-js\*\//);
const links = { Courses: 'page-courses.html', 'See the courses': 'page-courses.html', 'Market foundations': 'page-course-india.html', 'Reading price action': 'page-course.html', 'Risk and position sizing': 'page-courses.html', 'US stocks from India': 'page-course-us.html', About: 'page-about.html', 'Rajesh’s week': 'page-about.html#week', 'Ask a question': 'page-contact.html', Disclaimer: 'page-legal.html', Privacy: 'page-legal.html', Terms: 'page-legal.html', Refunds: 'page-legal.html' };
const bar = grab(/<div class="bar"[\s\S]*?<\/button><\/div>/).replace('href="#courses"', 'href="page-courses.html"');
const foot = grab(/<footer[\s\S]*?<\/footer>/).replace('<a class="logo" href="#"', '<a class="logo" href="home-v2.html"').replace(/<a href="#">([^<]+)<\/a>/g, (m, t) => `<a href="${links[t] || '#'}">${t}</a>`);
const footer = foot.replace(/<(\/?)h3>/g, '<$1h2>');
const plus = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12"/><path class="vt" d="M10 4v12"/></svg>';
const btn = (t, href, c = 'btn') => `<a class="${c}" href="${href}">${t}</a>`;
const RISK = e(P.site.short_disclaimer), MK = { india: 'India', us: 'US', both: 'India and US' }, LV = { beginner: 'Beginner', intermediate: 'Intermediate', all_levels: 'All levels' };
const DL = { recorded: 'Recorded, at your own pace', live: 'Live online, at set times', recorded_with_live: 'Recorded, with live sessions' };
const hm = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`), inr = (n) => '₹' + n.toLocaleString('en-IN');
// A panel's side: "l" is the ground of the market, "r" the page ground beside it. Both markets: day, then night.
const side = (m, k) => (m === 'us' || (m === 'both' && k === 'r') ? 'data-market="us"' : ''), cls = (m, k, c) => `class="${c}${side(m, k) ? '' : ' day'}" ${side(m, k)}`;

function page(file, { title, desc, market = 'india', load = true, now = '', body, js = '' }) {
  const cur = (n) => (now === n ? ' aria-current="page"' : '');
  const html = `<!doctype html>
<html lang="en-IN" data-market="${market === 'us' ? 'us' : 'india'}" data-chart="off"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | EduFex prototype</title>
${load ? first : ''}<meta name="description" content="${e(desc)}"><script>document.documentElement.classList.add('js')</script>
<style>${css}
${read(here + 'pages.css')}</style></head><body>
${load ? loader : ''}<a class="skip btn" href="#content">Skip to content</a>
${bar}
<header class="head"><div class="wrap">${logo}<nav aria-label="Main"><a href="page-courses.html"${cur('courses')}>Courses</a><a href="page-about.html"${cur('about')}>About</a><a class="btn" href="page-contact.html" aria-label="Ask a question"${cur('contact')}>Ask<span class="wo">&nbsp;a question</span></a></nav></div></header>
<main id="content">${body}</main>
${footer}
<script>const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
$('.bar button').onclick=()=>{$('.bar').remove();$('.head .logo').focus()};
${js}
${load ? motionjs : ''}</script>
</body></html>`;
  fs.writeFileSync(out + file, html); console.log(file, (html.length / 1024).toFixed(0) + ' KB');
}

/* Candles above one line, ending the day the price touches it. Invented, and mixed in direction. */
function candles(n, seed, path) {
  let s = seed, w = 0; const r = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  const at = (t) => { const i = Math.max(1, path.findIndex(([x]) => x >= t)), [x0, a] = path[i - 1], [x1, b] = path[i], k = (t - x0) / (x1 - x0); return a + (b - a) * (k * k * (3 - 2 * k)); };
  const c = Array.from({ length: n + 1 }, (_, i) => { w = w * 0.55 + (r() - 0.5) * 60; return at(i / n) + (i === n ? 0 : w); });
  return c.slice(0, n).map((o, i) => [o, Math.min(o, c[i + 1]) - r() * 28 - 6, Math.max(o, c[i + 1]) + r() * 28 + 6, c[i + 1]]); // open, top, bottom, close in px from the top
}
function svg(c, slots, limit) {
  let w = '', u = '', d = ''; const f = (x) => +x.toFixed(1);
  c.forEach(([o, hi, lo, cl], i) => { if (limit) { o = Math.min(o, limit - 8); if (i < c.length - 1) { cl = Math.min(cl, limit - 8); lo = Math.min(lo, limit - 12); } } const x = i * 10 + 5, t = Math.min(o, cl), b = Math.max(o, cl, t + 4); w += `M${x} ${f(Math.min(hi, t))}V${f(t)}M${x} ${f(b)}V${f(Math.max(lo, b))}`; const p = `M${x - 3} ${f(t)}h6V${f(b)}h-6z`; if (cl <= o) u += p; else d += p; });
  return `<svg class="cs" viewBox="0 0 ${slots * 10} 1000" preserveAspectRatio="none" aria-hidden="true"><path class="w" d="${w}"/><path class="u" d="${u}"/><path class="d" d="${d}"/></svg>`;
}

/* The form, shared by Contact and course pages */
const STEPS = ['You send this form. It is not an order, and you pay nothing here.', 'Rajesh reads it and replies by email. He answers your question and explains how to join, how to pay and how you get the lessons.', 'You decide. If the course does not suit you, do nothing.'];
const steps = `<ol class="steps">${STEPS.map((s, i) => `<li><b aria-hidden="true">${i + 1}</b><span>${s}</span></li>`).join('')}</ol>`;
const form = (slug = '') => `<div class="frm" id="form"><noscript><p class="box">Sending this form needs JavaScript. Turn it on in your browser, then load the page again.</p></noscript><form novalidate>
<div class="box" id="sum" tabindex="-1" hidden></div>
<div class="fld"><label for="name">Your name</label><input id="name" name="name" autocomplete="name" maxlength="100"></div>
<div class="fld"><label for="email">Email</label><span class="hp" id="email-h">Rajesh replies here.</span><input id="email" name="email" type="email" autocomplete="email" aria-describedby="email-h" maxlength="254"></div>
<div class="fld"><label for="phone">Phone (optional)</label><span class="hp" id="phone-h">You can leave this blank. Include the country code if you are outside India.</span><input id="phone" name="phone" type="tel" autocomplete="tel" aria-describedby="phone-h"></div>
<div class="fld"><label for="course">Course</label><select id="course" name="course"><option value="">I’m not sure yet</option>${COURSES.map((c) => `<option${c.slug === slug ? ' selected' : ''}>${e(c.title)}</option>`).join('')}</select></div>
<div class="fld"><label for="msg">Your question (optional)</label><span class="hp" id="msg-h">Say what you already know and what confuses you. Please do not send your PAN, bank or account details. Rajesh cannot tell you what to buy or sell.</span><textarea id="msg" name="msg" aria-describedby="msg-h msg-c"></textarea><span class="hp" id="msg-c" role="status"></span></div>
<div class="fld con"><input type="checkbox" id="ok" name="ok"><label for="ok">I agree that EduFex may store these details and use them to answer my message.</label><a class="x2" href="page-legal.html">Read the privacy policy</a></div>
<button class="btn" type="submit">Send message</button></form>
<div class="sent" tabindex="-1" hidden><h3 class="h3">Message sent</h3><p>Rajesh will reply to the email address you gave. If you do not see his reply, check your spam folder.</p><a class="tl" href="page-courses.html">Back to courses</a></div></div>`;
const formjs = `/* Prototype: nothing leaves this page. ?state=errors|sending|sent|limited|failed shows each state. */
(()=>{const f=$('#form form'),S=$('#sum'),b=$('button[type=submit]',f),icon='<svg viewBox="0 0 20 20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M10 2l8 15H2zM10 7.5v4.5M10 14.2v.3"/></svg>';let tried=false,busy=false;
const R={name:v=>v.trim().length<2&&'Enter your name, at least 2 characters.',email:v=>!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v.trim())&&'Enter an email address like name@example.com.',phone:v=>v.trim()&&!/^\\+?\\d{7,15}$/.test(v.replace(/[\\s-]/g,''))&&'Enter 7 to 15 digits, or leave this blank.',msg:v=>v.length>2000&&'Shorten this to 2,000 characters.',ok:(v,i)=>!i.checked&&'Tick the box so EduFex can keep your details and reply.'};
const check=n=>{const i=f[n],t=R[n](i.value,i),w=i.closest('.fld'),id=n+'-e';$('.err',w)?.remove();const d=(i.getAttribute('aria-describedby')||'').split(' ').filter(x=>x&&x!==id);if(t){w.insertAdjacentHTML('beforeend','<span class="err x2" id="'+id+'">'+icon+t+'</span>');d.unshift(id);i.setAttribute('aria-invalid','true')}else i.removeAttribute('aria-invalid');d.length?i.setAttribute('aria-describedby',d.join(' ')):i.removeAttribute('aria-describedby');return t};
const box=h=>{S.innerHTML=h;S.hidden=false;S.focus()},text={limited:'<h3 class="h3">Too many messages came from your network.</h3><p>Wait 10 minutes, then send again. Your answers are still here.</p>',failed:'<h3 class="h3">Your message was not sent.</h3><p>Check your connection and try again. Your answers are still here.</p>'};
const errors=()=>{tried=true;const bad=Object.keys(R).map(n=>[n,check(n)]).filter(x=>x[1]);if(bad.length)box('<h3 class="h3">Fix '+bad.length+(bad.length===1?' thing':' things')+' to send your message</h3><ul>'+bad.map(([n,t])=>'<li><a href="#'+n+'">'+t+'</a></li>').join('')+'</ul>');else S.hidden=true;return bad.length};
S.onclick=x=>{const a=x.target.closest('a');if(a){x.preventDefault();$(a.hash).focus()}};
const sending=()=>{busy=true;b.textContent='Sending message';b.setAttribute('aria-disabled','true');$$('input,textarea',f).forEach(i=>i.readOnly=true)},sent=()=>{f.hidden=true;$('.sent').hidden=false;$('.sent').focus()};
f.oninput=x=>{const n=x.target.name;if(tried&&R[n])check(n);if(n==='msg'){const l=f.msg.value.length;$('#msg-c').textContent=l>1800?l.toLocaleString('en-IN')+' of 2,000 characters':''}};
f.onsubmit=x=>{x.preventDefault();if(busy||errors())return;sending();setTimeout(sent,700)};
const s=new URLSearchParams(location.search).get('state');if(s==='errors'){f.phone.value='123';errors()}else if(s==='sending')sending();else if(s==='sent')sent();else if(text[s])box(text[s])})();`;

/* ---------- About ---------- */
{
  const [p1, ...rest] = P.story.split('\n\n'), L = 720;
  const a = candles(26, 7, [[0, 250], [0.25, 380], [0.5, 210], [0.72, 420], [1, 735]]), b = candles(22, 23, [[0, 420], [0.3, 260], [0.55, 480], [0.8, 330], [1, 735]]);
  const half = (c, n, slots, m, extra) => `<div ${cls(m, 'l', '')}>${svg(c, slots, L)}<i class="r1"></i><i class="dot" style="left:${((n - 0.5) / slots) * 100}%;top:72%"></i>${extra}</div>`;
  const H0 = 6, SP = 21, x = (h) => (((h - H0 + 24) % 24) / SP) * 100, hr = (t) => { const [h, m] = t.split(':').map(Number); return h + m / 60; };
  const t12 = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`; };
  const K = { preparation: 'pr', review: 'pr', trading: '', live_class: 'liv', live_questions: 'liv' }, W = { live_class: 'Live', live_questions: 'Live', trading: 'Trading', review: '', preparation: '' };
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const row = (d, i) => { const bl = P.schedule.filter((s) => s.weekdays.includes(i + 1)); return `<div class="ro"><b><span class="wo">${d}</span><span class="nw">${d.slice(0, 3)}</span></b>${bl.map((s) => { const a0 = x(hr(s.start)), w = x(hr(s.end)) - a0; return `<i class="${K[s.kind]}${hr(s.start) >= 18 ? ' nt' : ''}" style="left:${a0.toFixed(2)}%;width:${w.toFixed(2)}%"><span class="lb">${W[s.kind]}</span></i>`; }).join('')}</div>`; };
  const text = days.map((d, i) => { const bl = P.schedule.filter((s) => s.weekdays.includes(i + 1)).sort((q, r) => hr(q.start) - hr(r.start)); return `<li><b>${d}.</b> ${bl.length ? bl.map((s) => `${e(s.label)}, ${t12(s.start)} to ${t12(s.end)}`).join('. ') + '.' : `No hours listed for ${d}.`}</li>`; }).join('');
  const ax = [9, 12, 15, 18, 21, 0].map((h) => `<span class="${h >= 18 || !h ? 'n' : ''}" style="left:${x(h)}%${h === 18 ? ';transform:none;padding-left:.375rem' : ''}">${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}</span>`).join('');
  page('page-about.html', { title: 'About Rajesh', desc: 'Rajesh’s story, experience and method, and when students can reach him live.', now: 'about',
    body: `<section class="sky ab"><div class="wrap"><h1 class="p"><span>Two markets.</span> <span>One rule.</span></h1></div></section>
${lh}<div class="two" aria-hidden="true">${half(a, 26, 30, 'india', '<b>India</b><em>Where I will admit I was wrong</em>')}${half(b, 22, 30, 'us', '<b>US</b>')}</div>
<section class="wrap sec who top"><div class="por"><img src="assets/stand-in-teacher.webp" alt="Placeholder portrait, not Rajesh" width="960" height="1200"><span>Placeholder photo</span></div><div><h2 class="sr" id="story">His story</h2><p class="quote">${e(p1)}</p><p class="by">Rajesh, trader and teacher</p><div class="story">${rest.map((t) => `<p>${e(t)}</p>`).join('')}</div>
<nav class="lk" aria-label="On this page">${[['His story', 'story'], ['Experience and certificates', 'record'], ['How he decides', 'rules'], ['His week', 'week']].slice(1).map(([t, h]) => btn(t, '#' + h, 'tl')).join('')}</nav></div></section>
<section class="wrap sec rec" id="record" style="padding-top:0"><h2>I have traded Indian and US stocks for ${P.years_trading} years.</h2><div class="mk2">${P.markets.map((m) => `<div><h3 class="h3">${e(m.title)}</h3><p>${e(m.body)}</p></div>`).join('')}<p class="s" style="margin:0">Trading results are not shown. Past results say little about what you would make or lose.</p></div>
<div class="empty"><h3 class="h3">Not published yet</h3><p>Rajesh’s history and papers will go here. Nothing in this box is a qualification.</p><ul>${['Career history', 'Teaching history', 'Registration', 'Certificate', 'Education', 'Documents'].map((t) => `<li>${t}<span>to be added</span></li>`).join('')}</ul></div></section>
<section class="rule4 sec" id="rules"><div class="wrap"><h2>How he decides</h2><ol>${P.approach.map((a1) => `<li><h3>${e(a1.title)}</h3><p>${e(a1.body)}</p></li>`).join('')}</ol></div></section>
<section class="week" id="week" style="border-top:1.5px solid var(--ink)"><div class="wrap weekh"><div><h2>Rajesh’s week</h2></div><div class="wkn"><p>Live hours are not set yet. The week below shows example hours only. ${btn('Ask a question', 'page-contact.html', '')} and Rajesh replies by email.</p></div></div>
<div class="wrap weekin"><p class="tag">Example hours</p><div class="tt" aria-hidden="true"><div class="ax">${ax}</div><div class="mk d" style="left:${x(9.25)}%;width:${x(15.5) - x(9.25)}%;height:12.5rem"></div><div class="mk n" style="left:${x(20)}%;width:${x(2.5) - x(20)}%;height:12.5rem"></div>${days.map(row).join('')}</div></div>
<div class="weekend wrap"><div class="ky"><p class="key" aria-hidden="true"><span><i></i>His own trading</span><span><i class="pr"></i>Preparation and review</span><span><i class="liv"></i>Live with students</span></p><details class="txt"><summary>Read the whole week as text</summary><ul>${text}</ul></details></div><div><p style="margin-top:1.25rem">Live sessions are for students on a course that includes them.</p><p class="s" style="margin-top:.75rem">The shaded hours are the regular market sessions, Monday to Friday. Exchange holidays and special sessions are not shown. All times are Indian time (IST).</p></div></div></section>
<section class="dark"><div class="wrap"><div class="vm"><div><h2>Vision</h2><p>${e(P.vision)}</p></div><div class="mi"><h2>Mission</h2><p>${e(P.mission)}</p></div></div><div class="next"><div><h2>Learn the rule on a chart.</h2><p style="margin-top:1rem;color:var(--ink-soft)">Every course lists its lessons and price, so you can read before you ask.</p></div><p class="cta">${btn('See the courses', 'page-courses.html')}${btn('Ask a question', 'page-contact.html', 'tl')}</p></div></div></section>` });
}

/* ---------- Courses ---------- */
const info = COURSES.map((c) => { const wk = c.weeks.map((w) => w[2]), mins = wk.map((l) => l.reduce((s, x) => s + x[1], 0)); return { ...c, wk, mins, total: mins.reduce((a, b) => a + b, 0), count: wk.flat().length, live: wk.flat().some((l) => l[0] === 'live') }; });
const hrefs = { 'market-foundations': 'page-course-india.html', 'reading-price-action': 'page-course.html', 'risk-and-position-sizing': 'page-course.html', 'us-stocks-from-india': 'page-course-us.html' };
const pace = (c) => `${c.duration_weeks} weeks, about ${hm(Math.round(c.total / c.duration_weeks / 15) * 15)} a week`;
{
  const band = (c) => `<article class="band duo" data-g="${c.market}" data-level="${c.level}" data-mins="${c.mins}"${c.live ? ' data-live' : ''}><div ${cls(c.market, 'l', 'sky')}><p class="mkn">${MK[c.market]}</p><h2><a href="${hrefs[c.slug]}">${e(c.title)}</a></h2><p class="sum1">${e(c.summary)}</p><p class="buy"><span><span class="num">${inr(c.price_amount)}</span> for the full course</span>${`<a class="btn" href="${hrefs[c.slug]}">See the course<span class="sr">: ${e(c.title)}</span></a>`}</p></div>
<div ${cls(c.market, 'r', 'gr')}><div class="pace" aria-hidden="true">${Array.from({ length: 11 }, (_, i) => `<i style="--h:${((c.mins[i] || 0) / 240).toFixed(4)}"></i>`).join('')}</div><p class="pcap"><b style="font-weight:600">${pace(c)}</b>${c.live ? '<span>Live sessions keep their own times</span>' : ''}</p><dl><div><dt>Level</dt><dd>${LV[c.level]}</dd></div><div><dt>How you study</dt><dd>${DL[c.delivery]}</dd></div><div class="wide"><dt>Before you start</dt><dd>${e(c.prerequisites)}</dd></div></dl></div></article>`;
  const seg = (n, o) => `<div class="seg">${o.map(([v, t], i) => `<label><input type="radio" name="${n}" value="${v}"${i ? '' : ' checked'}>${t}</label>`).join('')}</div>`;
  page('page-courses.html', { title: 'Courses', desc: 'Every course shows its lessons, its price and what to know before you start. If you have never placed an order, choose Beginner.', now: 'courses',
    body: `<section class="duo top1"><div ${cls('both', 'l', 'sky')}><h1 class="p">Start with what you know</h1></div><div ${cls('both', 'r', 'sky')} style="display:flex;align-items:end"><p class="lead2">Every course shows its lessons, its price and what to know before you start. If you have never placed an order, choose Beginner.</p></div></section>${lh}
<div class="wrap filt day jo"><fieldset><legend>Market</legend>${seg('m', [['', 'All'], ['india', 'India'], ['us', 'US']])}</fieldset><fieldset><legend>Level</legend>${seg('l', [['', 'All'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate']])}</fieldset><fieldset class="pacef"><legend>How many hours a week do you have?</legend>${seg('h', [['', 'Suggested'], [1, '1'], [2, '2'], [3, '3'], [4, '4']])}</fieldset><div class="cnt"><span role="status" class="ct">4 courses</span><button type="button" class="clr" hidden>Clear filters</button></div><p class="note nt1" hidden>Courses for both markets or all levels are included.</p><p class="note nt2" hidden>Weeks count lesson time only. Practice on your own charts takes longer.</p></div>
<div class="bands">${info.map(band).join('\n')}</div>
<section class="wrap nores" hidden><h2>No course fits both choices.</h2><p>Try another level, or ask Rajesh where to start.</p><p class="cta"><button type="button" class="btn clr">Clear filters</button>${btn('Ask a question', 'page-contact.html', 'tl')}</p></section>
<section class="wrap unsure"><h2>Still not sure?</h2><p>Tell Rajesh what you already know. He can suggest where to start, or tell you that a course is not for you.</p><p class="cta">${btn('Ask Rajesh a question', 'page-contact.html')}</p><p class="risknote">${RISK}</p></section>`,
    js: `/* No pair of filters is empty with today's four courses; ?nomatch shows that state. */
const B=$$('.band'),val=n=>$('[name='+n+']:checked').value,hd=$$('.top1>div'),Q=new URLSearchParams(location.search);
[['m','market'],['l','level'],['h','hours']].forEach(([n,q])=>{const i=$('[name='+n+'][value="'+(Q.get(q)||'')+'"]');if(i)i.checked=true});
function ground(el,us){el.classList.toggle('day',!us);us?el.dataset.market='us':delete el.dataset.market}
const hm=m=>m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'');
function run(){const m=val('m'),l=val('l'),h=+val('h');let n=0;
 B.forEach(b=>{const g=b.dataset.g,v=b.dataset.level,on=!Q.has('nomatch')&&(!m||g===m||g==='both')&&(!l||v===l||v==='all_levels');b.hidden=!on;n+=on;
  const w=b.dataset.mins.split(',').map(Number),t=w.reduce((a,c)=>a+c,0),k=h?Math.ceil(t/(h*60)):w.length,bars=h?Array.from({length:k},(_,i)=>Math.min(h*60,t-i*h*60)):w;
  $$('.pace i',b).forEach((i,x)=>i.style.setProperty('--h',((bars[x]||0)/240).toFixed(4)));
  $('.pcap b',b).textContent=k+(k===1?' week':' weeks')+(h?' at '+h+(h===1?' hour':' hours')+' a week':', about '+hm(Math.round(t/k/15)*15)+' a week')});
 ground(hd[0],m==='us');ground(hd[1],m!=='india');root.dataset.market=m==='us'?'us':'india';
 $('.ct').textContent=n+(n===1?' course':' courses');$('.filt .clr').hidden=!(m||l||!n);$('.nt1').hidden=!(m||l)||!n;$('.nt2').hidden=!h;$('.nores').hidden=!!n;
 const u=new URLSearchParams();m&&u.set('market',m);l&&u.set('level',l);h&&u.set('hours',h);try{history.replaceState(null,'',location.pathname+(u+''?'?'+u:''))}catch{}}
$$('.filt input').forEach(i=>i.onchange=run);$$('.clr').forEach(b=>b.onclick=()=>{Q.delete('nomatch');$('[name=m][value=""]').checked=$('[name=l][value=""]').checked=true;run();$('[name=m]:checked').focus()});run();` });
}

/* ---------- Course ---------- */
const KIND = { video: ['', 'Video'], exercise: ['ex', 'Exercise'], reading: ['re', 'Reading'], live: ['li', 'Live'] };
function course(file, c) {
  const all = c.wk.flat(), max = Math.max(...all.map((l) => l[1])), step = max <= 40 ? 10 : max <= 75 ? 15 : 30, top = Math.ceil(max / step) * step;
  const li = (t, p) => `<li><svg viewBox="0 0 18 18" aria-hidden="true"><path d="${p}"/></svg>${e(t)}</li>`, [d1, ...d2] = c.description.split('\n\n');
  const kinds = Object.keys(KIND).filter((k) => all.some((l) => l[0] === k)), busy = c.mins.indexOf(Math.max(...c.mins));
  page(file, { title: e(c.title), desc: c.summary, market: c.market, now: 'courses',
    body: `<section class="duo hero2"><div ${cls(c.market, 'l', 'sky')}><a class="back" href="page-courses.html"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8H3M7 4L3 8l4 4"/></svg>All courses</a><h1 class="p">${e(c.title)}</h1><p class="lead2">${e(d1)}</p>${d2.map((t) => `<p class="more">${e(t)}</p>`).join('')}</div>
<div ${cls(c.market, 'r', 'gr')}><p><span class="num price">${inr(c.price_amount)}</span> for the full course</p><a class="btn" href="#ask">Ask about this course</a><p class="q2">You pay nothing on this site.</p><dl><div class="wide"><dt>Suggested pace</dt><dd>${pace(c)}</dd></div><div class="wide"><dt>How you study</dt><dd>${DL[c.delivery]}</dd></div><div><dt>Level</dt><dd>${LV[c.level]}</dd></div><div><dt>Market</dt><dd>${MK[c.market]}</dd></div></dl><p class="risknote">${RISK}</p></div></section>${lh}
<section class="wrap sec fit"><h2>Is this course for you?</h2><div class="yes"><h3 class="h3">It suits you if</h3><ul>${c.who_for.map((t) => li(t, 'M2 9.5l4.5 4.5L16 4')).join('')}</ul></div><div class="no1"><h3 class="h3">It does not suit you if</h3><ul>${c.who_not_for.map((t) => li(t, 'M3 3l12 12M15 3L3 15')).join('')}</ul></div><div class="bef"><h3 class="h3">Before you start</h3><p>${e(c.prerequisites)}</p></div></section>
<section class="wrap sec learn"><h2>What you will learn to do</h2><ul>${c.outcomes.map((t) => `<li>${e(t)}</li>`).join('')}</ul></section>
<section class="dark sec wall" id="lessons"><div class="wrap"><div class="top"><h2>${c.count} lessons, ${hm(c.total)}</h2><p>Each bar is one lesson, and its height is its length. Choose a week to read its lessons.</p></div>
<div class="lw"><div class="wks" aria-hidden="true">${Array.from({ length: top / step }, (_, i) => `<div class="ax" style="top:${(i / (top / step)) * 100}%;right:-3.25rem"><span>${top - i * step} min</span></div>`).join('')}${c.wk.map((w, i) => `<span style="--c:${w.length}" data-w="${i + 1}">${w.map((l) => `<i class="${KIND[l[0]][0]}" style="--h:${((l[1] / top) * 100).toFixed(1)}%"></i>`).join('')}</span>`).join('')}</div>
<nav class="wbt" aria-label="Weeks">${c.wk.map((w, i) => `<a href="#w${i + 1}" style="--c:${w.length}" aria-label="Week ${i + 1}, ${w.length} lessons, ${hm(c.mins[i])}"><span><span class="wo">Week </span>${i + 1}</span></a>`).join('')}</nav></div>
<p class="key" aria-hidden="true">${kinds.map((k) => `<span><i class="${KIND[k][0]}"></i>${KIND[k][1]}</span>`).join('')}<span class="busy" style="color:var(--ink-soft)">Busiest week: week ${busy + 1}, ${hm(c.mins[busy])}</span></p>
<div class="lst2">${c.weeks.map((w, i) => `<details class="wk" id="w${i + 1}"><summary><span>Week ${i + 1}</span><b>${e(w[0])}</b><span class="ln2">${c.wk[i].length} lessons, ${hm(c.mins[i])}</span>${plus}</summary><ol>${c.wk[i].map((l) => `<li><em>${l[1]} min</em><div><b>${e(l[2])}</b><p>${KIND[l[0]][1]}. ${e(l[3])}${l[0] === 'live' ? ' Rajesh confirms the date by email.' : ''}</p>${l[4] ? `<p class="ck"><b style="display:inline">Check first:</b> ${e(l[4])}</p>` : ''}</div></li>`).join('')}</ol></details>`).join('')}</div><button class="allb jo" type="button">Open all weeks</button></div></section>
<section class="study"><div class="wrap"><h2>How you study</h2><div><p class="fm">${e(c.format)}</p><ul style="margin-top:1rem">${c.format_details.map((t) => `<li>${e(t)}</li>`).join('')}</ul></div></div></section>
<section class="wrap sec faq"><h2>Questions about this course</h2><div>${c.faqs.map((q, i) => `<details${i ? '' : ' open'}><summary><span>${e(q[0])}</span>${plus}</summary><p>${e(q[1])}</p></details>`).join('')}</div></section>
<section class="duo" id="ask" style="border-top:1.5px solid var(--ink)"><div ${cls(c.market, 'l', 'sky')}><h2>Ask about this course</h2>${steps}<p class="risknote" style="margin-top:1.5rem">${RISK}</p></div>${form(c.slug)}</section>`,
    js: `const W=$$('.wk'),A=$('.allb'),bz=$('.busy'),was=bz.textContent,lab=()=>A.textContent=W.every(w=>w.open)?'Close all weeks':'Open all weeks';
W.forEach(w=>w.ontoggle=lab);A.onclick=()=>{const o=!W.every(w=>w.open);W.forEach(w=>w.open=o)};
$$('.wbt a').forEach((a,i)=>{const g=$('.wks [data-w="'+(i+1)+'"]'),on=v=>{g.classList.toggle('on',v);bz.textContent=v?a.getAttribute('aria-label'):was};a.onmouseenter=a.onfocus=()=>on(true);a.onmouseleave=a.onblur=()=>on(false);a.onclick=()=>{W[i].open=true;setTimeout(()=>$('summary',W[i]).focus({preventScroll:true}),0)}});
${formjs}` });
}
course('page-course.html', info[1]); course('page-course-india.html', info[0]); course('page-course-us.html', info[3]);

/* ---------- New York hours, for Contact and 404 ---------- */
const ny = `const wall=(t,z)=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:z,hourCycle:'h23',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric'}).formatToParts(t).map(x=>[x.type,+x.value]));return Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute)},T=Math.floor(Date.now()/6e4)*6e4,gap=(wall(T,'Asia/Kolkata')-wall(T,'America/New_York'))/6e4,fmt=m=>{m%=1440;const h=Math.floor(m/60),n=m%60;return(h%12||12)+(n?':'+String(n).padStart(2,'0'):'')+(h<12?' am':' pm')},OPEN=570+gap,SHUT=960+gap;`;

/* ---------- Contact ---------- */
{
  const x = (h) => ((h - 6) / 24) * 100;
  page('page-contact.html', { title: 'Ask Rajesh a question', desc: 'Tell Rajesh what you already know and what confuses you. He replies by email.', now: 'contact',
    body: `<section class="sky con1"><div class="wrap"><h1 class="p">Ask Rajesh a question</h1><p class="lead2" style="align-self:end">Write at any hour. Tell Rajesh what you already know and what confuses you. He replies by email.</p></div></section>${lh}
<div class="day24" aria-hidden="true"><span style="left:var(--side)">6 am</span><span style="left:50%;padding-left:.625rem" class="w">6 pm</span><i class="d" style="left:${x(9.25)}%;width:${x(15.5) - x(9.25)}%">Mumbai</i><i class="n" style="left:${x(20)}%;width:${(6.5 / 24) * 100}%">New York</i><u>This form</u></div>
<section class="duo"><div class="sky day"><h2 style="font-size:clamp(2rem,1.4rem + 1.8vw,3rem)">What happens next</h2>${steps}</div>${form()}</section>`,
    js: `${ny}const N=$('.day24 .n');N.style.left=(OPEN-360)/14.4+'%';\n${formjs}` });
}

/* ---------- 404, error, legal ---------- */
page('page-404.html', { title: 'This page is missing', desc: 'This page is missing.', load: false,
  body: `<section class="gap"><div class="s1" aria-hidden="true">${svg(candles(16, 5, [[0, 420], [0.3, 250], [0.6, 480], [1, 380]]), 16)}<b>3:30 pm</b></div><div class="m"><h1>This page is missing</h1><p>The address may be wrong, or the page may have moved.</p><p class="cta">${btn('See the courses', 'page-courses.html')}${btn('Go to the home page', 'home-v2.html', 'tl')}</p><p class="cap">Mumbai has closed and New York has not opened. Neither regular session is running.</p></div><div class="s3" aria-hidden="true"><b>8 pm</b></div></section>`,
  js: `${ny}$('.s3 b').textContent=fmt(OPEN);` });
page('page-error.html', { title: 'This page did not load', desc: 'This page did not load.', load: false,
  body: `<section class="wrap err1"><svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true"><path class="st" pathLength="1" d="M0 120L60 96L110 128L170 70L220 104L280 84L330 140L390 112L440 132L500 92L560 118"/></svg><h1>This page did not load</h1><p>The problem may be your connection or this site. Try again in a moment.</p><p class="cta"><button class="btn" type="button" onclick="location.reload()">Try again</button>${btn('Go to the home page', 'home-v2.html', 'tl')}</p></section>` });
{
  const md = read(root + 'docs/legal-copy.md').split('## Privacy (needs legal review)')[1].split('## Terms')[0];
  const html = md.trim().split(/\n\n+/).map((b) => (b.startsWith('### ') ? `<h2>${e(b.slice(4))}</h2>` : b.startsWith('- ') ? `<ul>${b.split('\n').map((l) => `<li>${e(l.slice(2))}</li>`).join('')}</ul>` : `<p>${e(b)}</p>`)).join('');
  page('page-legal.html', { title: 'Privacy', desc: 'What EduFex stores when you send a message, and why.', load: false, body: `<section class="wrap leg"><h1>Privacy</h1><div class="tx"><p class="box">Draft text. Needs legal review before this site goes live.</p>${html}</div></section>` });
}
