// Views for learning, quizzes, the full practice test and the exam facts. Practical views are in practice.js.
(function () {
  const S = window.Store, R = window.REVIEW, $ = (q, el) => (el || document).querySelector(q), app = $("#app");
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s"), shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  /* ---------- Content ---------- */
  const TOPIC = {}, LESSON = {}, Q = {}; TOPICS.forEach(t => TOPIC[t.id] = { ...t, lessons: [], qs: [] });
  [...LESSONS, ...DEEPER].forEach(l => { LESSON[l.id] = l; TOPIC[l.t].lessons.push(l); });
  const count = {}; [...QUESTIONS, ...DEEPER_QUESTIONS, ...MORE_QUESTIONS].forEach(([l, q, a, no, why]) => { const id = l + "-" + (count[l] = (count[l] || 0) + 1); Q[id] = { id, l, t: LESSON[l].t, dom: TOPIC[LESSON[l].t].dom, q, opts: [a, ...no], why }; TOPIC[LESSON[l].t].qs.push(Q[id]); });
  EXTRA_QUESTIONS.forEach(([l, q, a, no, why], i) => { const id = "nc-" + (i + 1); Q[id] = { id, l: "nc", t: "nc", dom: 0, q, opts: [a, ...no], why }; });
  const ORDER = PATH.map(p => TOPIC[p.t]); PATH.forEach((p, i) => Object.assign(TOPIC[p.t], { n: i + 1, step: p }));
  const FLOW = ORDER.flatMap(t => t.lessons), PASS = 85;
  const src = ids => `<ul class="src small">${ids.map(i => SOURCES[i]).map(s => `<li>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>` : esc(s.name)}</li>`).join("")}</ul>`;

  /* ---------- Progress ---------- */
  const learned = id => !!S.get("l." + id), topicLearned = t => t.lessons.every(l => learned(l.id));
  const quizOf = t => S.get("tq." + t.id, {}), topicDone = t => topicLearned(t) && (quizOf(t).best || 0) >= PASS;
  const frac = t => t.lessons.filter(l => learned(l.id)).length / t.lessons.length;
  const testOpen = () => ORDER.every(topicDone);
  const examDate = () => S.get("set.exam", "");
  const daysLeft = () => { const d = examDate(); if (!d) return null; const n = new Date(); return Math.round((new Date(d + "T00:00") - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); };
  const plan = () => { const d = daysLeft(); return R.PLANS[d !== null && d >= 0 && d <= 14 ? "cram" : "steady"]; };
  const due = () => Object.values(Q).filter(q => { const s = S.get("q." + q.id); return s && s.due && s.due <= Date.now() && (s.miss || s.last === false); }).sort((a, b) => S.get("q." + a.id).due - S.get("q." + b.id).due);
  const inReview = () => Object.values(Q).filter(q => { const s = S.get("q." + q.id); return s && s.miss; }).length;
  function mark(q, right, review) {
    const now = Date.now(), old = S.get("q." + q.id, {}), nx = review ? R.next(old, right ? "good" : "again", now, plan(), examDate()) : R.first(old, right, now, plan());
    S.set("q." + q.id, { ...nx, miss: (nx.miss || 0) + (review && !right ? 1 : 0), last: right, at: now });
  }
  const nextLesson = () => FLOW.find(l => !learned(l.id));
  // What to do next: finish a topic's lessons, then its quiz, then the next topic. The full test comes last.
  function todo() {
    for (const t of ORDER) {
      const l = t.lessons.find(x => !learned(x.id)); if (l) return { kind: "lesson", t, l, href: "#lesson-" + l.id };
      if (!topicDone(t)) return { kind: "quiz", t, href: "#quiz-" + t.id };
    }
    return { kind: "test", href: "#test" };
  }

  /* ---------- Drawing ---------- */
  const ICON = { back: '<path d="M15 5l-7 7 7 7"/>', check: '<path d="M6 12.6l4 4 8-9"/>', x: '<path d="M7 7l10 10M17 7L7 17"/>', lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.4"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>', find: '<circle cx="10.8" cy="10.8" r="6.3"/><path d="M15.5 15.5L20 20"/>', warn: '<path d="M12 4.2 21 19.4H3L12 4.2ZM12 10v4.2M12 16.8v.1"/>', info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11.2v5M12 7.9v.1"/>' };
  const ico = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  // Small progress mark: an empty ring, a part-filled ring, or a filled circle with a check.
  const ring = (f, done) => done ? `<svg class="ring done" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11"/><path d="M7.4 12.5l3 3 6.2-6.8"/></svg>`
    : `<svg class="ring" viewBox="0 0 24 24" aria-hidden="true"><circle class="t" cx="12" cy="12" r="9.6"/>${f ? `<circle class="v" cx="12" cy="12" r="9.6" pathLength="100" stroke-dasharray="${Math.round(f * 100)} 100" transform="rotate(-90 12 12)"/>` : ""}</svg>`;
  const dial = (n, good, unit = "%") => `<div class="dial ${good ? "ok" : ""}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="54"/>${n > 0 ? `<circle class="v" cx="60" cy="60" r="54" pathLength="100" stroke-dasharray="${n} 100" data-dial="${n}"/>` : ""}</svg><span class="big">${n}${unit ? `<small>${unit}</small>` : ""}</span></div>`;
  const line = (f, key) => `<div class="line" aria-hidden="true"><i data-line="${key}" data-to="${f}" style="transform:scaleX(${f})"></i></div>`;
  // One row of a grouped list. It is a link, a button, or plain text when there is nothing to open.
  const row = ({ href, act, data = "", lead = "", title, sub = "", end = "", go }) => {
    const inner = `${lead}<span class="grow"><b>${title}</b>${sub ? `<span class="sub">${sub}</span>` : ""}</span>${end ? `<span class="end${go ? " go" : ""}">${end}</span>` : ""}`;
    return `<li>${href ? `<a class="item" href="${href}">${inner}</a>` : act ? `<button class="item" data-do="${act}" ${data}>${inner}</button>` : `<div class="item">${inner}</div>`}</li>`;
  };
  const list = (rows, cls = "", tag = "ul") => `<${tag} class="list ${cls}">${rows.join("")}</${tag}>`;
  const next = ({ over, title, text, href, act, btn }) => `<section class="next">${over ? `<p class="eyebrow">${over}</p>` : ""}<h2>${title}</h2><p>${text}</p>${href ? `<a class="btn main" href="${href}">${btn}</a>` : `<button class="btn main" data-do="${act}">${btn}</button>`}</section>`;
  const note = (html, icon = "info") => `<div class="note">${ico(icon)}<span>${html}</span></div>`;
  // Text for the bars around a screen. Every screen sets its own while it draws.
  let chrome = {};
  const page = html => `<div class="page">${html}</div>`, back = (href, text) => { chrome.back = [href, text]; return ""; };
  const task = (title, href, text) => { Object.assign(chrome, { task: true, title, back: [href, text] }); return ""; }, foot = html => { chrome.foot = html; return ""; };
  const doneIn = t => t.lessons.filter(l => learned(l.id)).length;
  const state = t => topicLearned(t) ? "Quiz ready" : doneIn(t) ? `${doneIn(t)} of ${t.lessons.length}` : "";
  const topicRow = (t, sub) => row({ href: "#topic-" + t.id, lead: ring(frac(t), topicDone(t)), title: esc(t.name) + (topicDone(t) ? `<span class="vh">, passed</span>` : ""), sub, end: topicDone(t) ? "" : state(t), go: topicLearned(t) && !topicDone(t) });

  /* ---------- Today ---------- */
  // The bottle fills as topics are passed. This flat drawing shows at once. The 3D one replaces it after the page has
  // settled, and if it can't run, the drawing simply stays.
  const flask = f => { const y = 150 - Math.round(f * 58), body = "M47 86v4c0 7-37 7-37 25v32c0 8 3 10 11 10h70c8 0 11-2 11-10v-32c0-18-37-18-37-25v-4z"; return `<svg viewBox="0 0 112 168"><clipPath id="flask"><path d="${body}"/></clipPath><path class="glass" d="${body}"/>${f ? `<rect class="polish" x="0" y="${y}" width="112" height="${150 - y}" clip-path="url(#flask)"/>` : ""}<path class="cap" d="M37 83 39 13c0-3 2-4 5-4h24c3 0 5 1 5 4l2 70z"/></svg>`; };
  let bottle = null, asked = false;
  function pour() {
    const el = $(".bottle", app); if (!el) return;
    if (bottle) { el.append(bottle.canvas); bottle.level(+el.dataset.level); el.classList.add("on"); return; }
    if (asked || !window.IntersectionObserver || !window.ResizeObserver || (navigator.connection || {}).saveData) return; asked = true;
    const get = () => { const s = document.createElement("script"); s.src = "js/bottle.js?v=1797946874"; s.onload = () => { try { bottle = Bottle.start({ lost() { bottle.canvas.remove(); bottle = null; const b = $(".bottle", app); if (b) b.classList.remove("on"); } }); if (bottle) pour(); } catch (e) { bottle = null; } }; document.head.append(s); };
    const idle = () => window.requestIdleCallback ? requestIdleCallback(get, { timeout: 3000 }) : setTimeout(get, 400);
    document.readyState === "complete" ? idle() : window.addEventListener("load", idle);
  }
  function home() {
    const n = todo(), d = daysLeft(), dn = due().length, L = FLOW.filter(l => learned(l.id)).length, T = ORDER.filter(topicDone).length, fresh = !L;
    const quizOpen = loadRun() && !run.done, testOn = test() && testOpen();
    const card = testOn ? { over: "Practice test", title: "Your practice test is still open", text: "The clock keeps running while you're away.", href: "#test-run", btn: "Go back to the test" }
      : quizOpen ? { over: "Unfinished quiz", title: esc(run.title), text: `You stopped at question ${run.i + 1} of ${run.items.length}. Your answers are saved.`, href: "#quiz-run", btn: "Continue the quiz" }
      : n.kind === "lesson" ? { over: fresh ? "Start here" : `Next lesson, in ${esc(n.t.name)}`, title: esc(n.l.name), text: esc(n.l.idea), href: n.href, btn: fresh ? "Start the first lesson" : "Open the lesson" }
      : n.kind === "quiz" ? { over: "Topic quiz", title: esc(n.t.name), text: "You've learned every lesson in this topic. Score 85 percent or more on its quiz to pass it.", href: n.href, btn: "Take the quiz" }
      : { over: "Every topic passed", title: "Take the full practice test", text: "It's 85 questions in 90 minutes, like the real one.", href: n.href, btn: "Go to the practice test" };
    const when = d === null || d < 0 ? "" : d > 1 ? `Your written test is in ${d} days.` : d === 1 ? "Your written test is tomorrow." : "Your written test is today. Good luck.";
    return page(`<header class="hero"><div><h1>NC Nail Instructor Exam</h1><p class="intro">Written and practical</p>${when ? `<p class="intro">${when}</p>` : ""}</div><div class="bottle" data-level="${T / 12}" aria-hidden="true">${flask(T / 12)}</div></header>${fresh && !when ? `<p class="intro">Learn a topic first. Its quiz opens once you have.</p>` : ""}
      ${next(card)}
      ${dn ? list([row({ act: "review", title: "Review what you missed", end: plural(dn, "question") })]) : ""}
      <h2>Topics</h2><p class="count">${T} of 12 passed, ${L} of ${FLOW.length} lessons learned</p>${line(L / FLOW.length, "home")}
      ${list(ORDER.map(t => topicRow(t)), "rings", "ol")}
      ${list([row({ href: "#practical", title: "The practical", sub: "A separate test where you teach a lecture and a demonstration" }), `<li><div class="item"><label class="grow" for="exam-date" style="margin:0;font-size:1rem;font-weight:500">Written test date</label><input type="date" id="exam-date" aria-describedby="exh" value="${esc(examDate())}"></div></li>`])}
      <p class="after" id="exh">The date is optional. With one set, reviews come closer together in the last two weeks.</p><p class="after">${SAVE[S.status()]}.</p>`);
  }

  /* ---------- Learn ---------- */
  const POS = { "1b": [50, 0], "1a": [50, 1], "1c": [27, 2], "1d": [73, 2], "2a": [27, 3], "2e": [82, 3], "2c": [17, 4], "2d": [50, 4], "3a": [83, 4.05], "2b": [27, 5], "3c": [83, 5.05], "3b": [50, 6] };
  function map() {
    const H = 700, y = r => 40 + r * 103, e = [];
    PATH.forEach(p => p.needs.forEach(k => { if (p.t === "2b" && k === "1b") return; const [a, b] = POS[k], [c, d] = POS[p.t]; e.push(`<path vector-effect="non-scaling-stroke" d="M${a} ${y(b)} C${a} ${y(b) + 60} ${c} ${y(d) - 60} ${c} ${y(d)}"/>`); }));
    return page(`${back("#learn", "Learn")}<h1>How the topics connect</h1><p class="intro">Each line runs from a topic to the ones that build on it. An outline means you've learned it, and a filled box means you've passed its quiz.</p>
      <div class="map"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">${e.join("")}</svg>${ORDER.map(t => `<a href="#topic-${t.id}" class="${topicDone(t) ? "done" : topicLearned(t) ? "learned" : ""}" style="left:${POS[t.id][0]}%;top:${y(POS[t.id][1])}px">${esc(t.name)}<span class="vh">${topicDone(t) ? ", passed" : topicLearned(t) ? ", learned" : ""}</span></a>`).join("")}</div>`);
  }
  let find = "";
  function search(q) {
    q = q.trim().toLowerCase(); if (q.length < 2) return "";
    const ws = q.split(/\s+/), hit = s => ws.every(w => s.toLowerCase().includes(w)), out = [];
    FLOW.forEach(l => l.terms.forEach(([t, d]) => hit(t) && out.push([0, row({ href: "#lesson-" + l.id, title: esc(t), sub: esc(d) })])));
    FLOW.forEach(l => { const s = [l.name, l.idea, ...l.points, l.nail, l.look, l.trap || ""].join(" "); if (hit(s)) out.push([hit(l.name) ? 1 : 2, row({ href: "#lesson-" + l.id, title: esc(l.name), sub: esc(l.idea) })]); });
    out.sort((a, b) => a[0] - b[0]); return out.length ? list(out.slice(0, 12).map(x => x[1])) : `<p class="soft">Nothing found for "${esc(q)}". Try a single word, like rubric or seating.</p>`;
  }
  function learn() {
    return page(`<h1>Learn</h1><div class="search">${ico("find")}<input id="find" type="search" autocomplete="off" placeholder="Search words and lessons" aria-label="Search words and lessons" value="${esc(find)}"></div><div id="found">${search(find)}</div>
      <p class="soft">Go from top to bottom. Each topic uses what you learned in the ones above it.</p>
      ${list(ORDER.map(t => topicRow(t, esc(t.step.why))), "rings", "ol")}
      <h2>Look things up</h2>${list([row({ href: "#terms", title: "Words to know" }), row({ href: "#map", title: "How the topics connect" })])}`);
  }
  function topic(id) {
    const t = TOPIC[id]; if (!t) return learn(); const L = topicLearned(t), z = quizOf(t), miss = t.step.needs.map(k => TOPIC[k]).filter(x => !topicLearned(x)), first = t.lessons.find(l => !learned(l.id)), left = t.lessons.length - doneIn(t);
    return page(`${back("#learn", "Learn")}<h1>${esc(t.name)}</h1><p class="intro">${esc(t.step.why)}</p>
      ${first ? `<a class="btn main" href="#lesson-${first.id}">${doneIn(t) ? "Continue the lessons" : "Start this topic"}</a>` : `<a class="btn ${topicDone(t) ? "" : "main"}" href="#quiz-${t.id}">${z.best !== undefined ? "Take the quiz again" : "Take the topic quiz"}</a>`}
      ${miss.length ? `<p class="after" style="margin:.75rem 0 0">This topic is easier after ${miss.map(x => `<a href="#topic-${x.id}">${esc(x.name)}</a>`).join(" and ")}.</p>` : ""}
      <h2>Lessons</h2>${list(t.lessons.map(l => row({ href: "#lesson-" + l.id, lead: ring(0, learned(l.id)), title: esc(l.name) + (learned(l.id) ? `<span class="vh">, learned</span>` : ""), sub: esc(l.idea) })), "rings", "ol")}
      <h2>Quiz</h2>${list([row({ href: L ? "#quiz-" + t.id : "", lead: L ? ring(0, topicDone(t)) : "", title: "Topic quiz", sub: L ? z.best !== undefined ? `Your best is ${z.best} percent. You need 85 to pass.` : "Up to 10 questions. You need 85 percent to pass." : `Opens after you learn ${plural(left, "more lesson")}`, end: L ? "" : ico("lock") })], "rings")}
      <h2>After this topic</h2><p>${esc(t.step.then)}</p><p>To go deeper, read ${esc(t.read)}.</p>
      <p class="fine">The official outline calls this "${esc(t.official)}." It's part of ${esc(DOMAINS[t.dom - 1].name.toLowerCase())}, which is ${DOMAINS[t.dom - 1].pct} percent of the test.</p>`);
  }
  let told = "";
  const defs = a => `<dl class="defs">${a.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>`;
  function lesson(id) {
    const l = LESSON[id]; if (!l) return learn(); const t = TOPIC[l.t], i = t.lessons.indexOf(l), full = S.get("set.detail", "full") === "full", rc = RECALL[id], show = told === id, go = after(l); chrome.plain = true;
    return page(`${back("#topic-" + t.id, esc(t.name))}<p class="eyebrow">Lesson ${i + 1} of ${t.lessons.length}</p><h1>${esc(l.name)}</h1><p class="lead">${esc(l.idea)}</p>
      <div class="seg" role="group" aria-label="How much to show"><button data-do="detail" data-v="full" aria-pressed="${full}"><span>Full lesson</span></button><button data-do="detail" data-v="short" aria-pressed="${!full}"><span>Short version</span></button></div>
      ${full ? `<ul class="points">${l.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul><h2>In a nail classroom</h2><p>${esc(l.nail)}</p>` : ""}
      <h2>On the test</h2><p>${esc(l.look)}</p>${l.trap ? note(`<b>Careful.</b> ${esc(l.trap)}`, "warn") : ""}
      <h2>Words to know</h2>${defs(l.terms)}
      <section class="ask" id="recall"><h2>Say it back</h2><p>${esc(rc[0])}</p>${show ? `<p><b>A good answer</b><br>${esc(rc[1])}</p><div class="btns two"><button class="btn" data-do="notyet" data-id="${id}">Not yet</button><button class="btn main" data-do="got" data-id="${id}">I had it</button></div>` : `<p class="soft small">Answer out loud before you look.</p><button class="btn ${learned(id) ? "" : "main"}" data-do="tell" data-id="${id}">Show the answer</button>`}</section>
      ${learned(id) && !show ? `<a class="btn main" href="${go.href}">${go.text}</a>` : ""}
      ${l.book ? `<p class="fine" style="margin-top:1rem">The official outline doesn't name this lesson. It's here because the books on the exam's reading list teach it.</p>` : ""}
      <details><summary>Where this comes from</summary>${src(l.src)}</details>`);
  }
  function after(l) { const t = TOPIC[l.t], x = t.lessons.find(y => !learned(y.id) && y !== l); return x ? { href: "#lesson-" + x.id, text: "Next: " + esc(x.name) } : { href: topicDone(t) ? "#topic-" + t.id : "#quiz-" + t.id, text: topicDone(t) ? "Back to the topic" : "Take the topic quiz" }; }
  const terms = () => page(`${back("#learn", "Learn")}<h1>Words to know</h1><p class="intro">Say what a word means, then tap it to check.</p><div class="list">${FLOW.flatMap(l => l.terms.map(x => [...x, l])).sort((a, b) => a[0].localeCompare(b[0])).map(([a, b, l]) => `<details><summary>${esc(a)}</summary><p>${esc(b)} <a href="#lesson-${l.id}">See the lesson</a></p></details>`).join("")}</div>`);

  /* ---------- Quizzes ---------- */
  let run = null;
  // A quiz in progress is saved after every tap, so closing the app does not lose it.
  const keepRun = () => S.set("quiz.now", run && !run.done ? { ...run, at: Date.now() } : null);
  const loadRun = () => { const r = S.get("quiz.now"); if (!run && r && r.items && r.items.every(x => Q[x.id]) && r.items[r.i]) run = r; return run; };
  const fresh = (qs, n) => shuffle(qs).sort((a, b) => { const s = q => { const r = S.get("q." + q.id); return !r || !r.at ? 0 : r.last === false ? 1 : 2; }; return s(a) - s(b) || ((S.get("q." + a.id) || {}).at || 0) - ((S.get("q." + b.id) || {}).at || 0); }).slice(0, n);
  const deal = q => ({ id: q.id, order: shuffle([0, 1, 2, 3]), pick: null });
  // Spread a topic quiz across its lessons, so one quiz cannot skip a lesson.
  function spread(t, n) { const by = t.lessons.map(l => fresh(t.qs.filter(q => q.l === l.id), 99)), out = []; for (let k = 0; out.length < n && k < 20; k++) by.forEach(b => b[k] && out.length < n && out.push(b[k])); return shuffle(out); }
  function start(mode, title, qs, extra) { run = { mode, title, items: qs.map(deal), i: 0, right: 0, done: false, ...extra }; keepRun(); location.hash === "#quiz-run" ? render() : /^#quiz-/.test(location.hash) ? location.replace("#quiz-run") : location.hash = "#quiz-run"; }
  function quizHub() {
    const n = todo(), dn = due().length, known = ORDER.filter(topicLearned), open = testOpen(), left = 12 - ORDER.filter(topicDone).length, on = loadRun() && !run.done;
    const card = on ? { over: "Unfinished quiz", title: esc(run.title), text: `You stopped at question ${run.i + 1} of ${run.items.length}. Your answers are saved.`, href: "#quiz-run", btn: "Continue the quiz" }
      : dn ? { over: "Review", title: `${plural(dn, "question")} to look at again`, text: "You missed these earlier, and they're due for another try.", act: "review", btn: "Start the review" }
      : n.kind === "quiz" ? { over: "Ready to take", title: esc(n.t.name), text: "Up to 10 questions. You need 85 percent to pass.", href: n.href, btn: "Take the quiz" }
      : n.kind === "test" ? { over: "Every topic passed", title: "Full practice test", text: "85 questions in 90 minutes, in the same three parts as the real one.", href: n.href, btn: "Go to the practice test" }
      : { over: "No quiz is waiting", title: `Finish ${esc(n.t.name)}`, text: `Its quiz opens after ${plural(n.t.lessons.length - doneIn(n.t), "more lesson")}.`, href: n.href, btn: "Go to the next lesson" };
    return page(`<h1>Quiz</h1>${next(card)}
      <h2>Topic quizzes</h2>${list(ORDER.map(t => { const L = topicLearned(t), z = quizOf(t); return row({ href: (L ? "#quiz-" : "#topic-") + t.id, lead: ring(frac(t), topicDone(t)), title: esc(t.name), end: L ? z.best !== undefined ? `${z.best}%` : "Ready" : ico("lock") + `<span class="vh">Closed</span>`, go: L && !topicDone(t) }); }), "rings", "ol")}<p class="after">A quiz opens when you've learned every lesson in its topic. 85 percent passes.</p>
      <h2>More practice</h2>${list([
        dn && !on ? "" : row({ act: dn ? "review" : "", title: "Review what you missed", sub: dn ? `${plural(dn, "question")} ready now` : inReview() ? "Nothing is due right now. Missed questions come back here on a schedule." : "Questions you miss come back here until you get them right" }),
        row({ act: known.length > 1 ? "mixed" : "", title: "Mixed practice", sub: known.length > 1 ? `20 questions from the ${known.length} topics you've learned` : "Opens when you've learned two topics", end: known.length > 1 ? "" : ico("lock") }),
        row({ href: open ? "#test" : "", title: "Full practice test", sub: open ? "85 questions, 90 minutes" : `Opens when all 12 topics are passed. ${left} to go.`, end: open ? "" : ico("lock") })])}`);
  }
  function quizStart(id) { const t = TOPIC[id]; if (!t) return quizHub(); if (!topicLearned(t)) return topic(id); start("topic", t.name, spread(t, 10), { t: id }); return ""; }
  function question(it, o) {
    const q = Q[it.id];
    return `<p class="stem" id="stem">${esc(q.q)}</p><div class="opts" role="group" aria-labelledby="stem">${it.order.map((k, n) => { const c = !o.show ? "" : k === 0 ? "right" : it.pick === n ? "wrong" : "off"; return `<button class="opt ${c}" data-do="${o.act}" data-n="${n}" ${o.show ? "disabled" : `aria-pressed="${it.pick === n}"`}><span class="mark">${ico(c === "wrong" ? "x" : "check")}</span><span>${esc(q.opts[k])}${c === "right" ? `<small>${it.pick === n ? "Your answer, correct" : "Correct answer"}</small>` : c === "wrong" ? "<small>Your answer</small>" : ""}</span></button>`; }).join("")}</div>`;
  }
  function quizRun() {
    if (!loadRun()) return quizHub(); if (run.done) return quizEnd(); const it = run.items[run.i], q = Q[it.id], ans = it.pick !== null, ok = ans && it.order[it.pick] === 0;
    if (ans) foot(`<button class="btn main" id="nextq" data-do="nextq">${run.i + 1 < run.items.length ? "Next question" : "See how you did"}</button>`);
    return page(`${task(`${run.i + 1} of ${run.items.length}`, "#quiz", "Quiz")}<h1 class="vh">${esc(run.title)}, question ${run.i + 1} of ${run.items.length}</h1>${line((run.i + (ans ? 1 : 0)) / run.items.length, "quiz")}${question(it, { act: "answer", show: ans })}
      <div aria-live="polite">${ans ? `<div class="why ${ok ? "ok" : "no"}"><b>${ok ? "Correct" : "Not quite"}</b><p>${esc(q.why)}</p>${LESSON[q.l] ? `<p class="small"><a href="#lesson-${q.l}">Read the lesson</a></p>` : ""}</div>` : ""}</div>`);
  }
  function quizEnd() {
    const base = run.items.filter(x => !x.again), n = base.length, right = base.filter(x => x.order[x.pick] === 0).length, pct = Math.round(right / n * 100), t = run.t && TOPIC[run.t], pass = pct >= PASS, weak = [...new Set(base.filter(x => x.order[x.pick] !== 0).map(x => Q[x.id].l))].filter(l => LESSON[l]), nx = todo();
    return page(`${back("#quiz", "Quiz")}<p class="eyebrow">${esc(run.title)}</p><h1>${t ? pass ? "Topic passed" : "Not passed yet" : "Done"}</h1><div class="score">${dial(pct, pass)}<p>${right} of ${n} right.${t && !pass ? " You need 85 percent to pass this topic." : ""}</p></div>
      <div class="btns">${t && !pass ? `<button class="btn main" data-do="retake" data-id="${run.t}">Try the quiz again</button>` : `<a class="btn main" href="${nx.href}">${nx.kind === "lesson" ? "Next lesson" : nx.kind === "quiz" ? "Next quiz" : "Full practice test"}</a>`}</div>
      ${weak.length ? `<h2>Read these again</h2>${list(weak.map(l => row({ href: "#lesson-" + l, title: esc(LESSON[l].name), sub: esc(LESSON[l].idea) })))}<p class="after">The questions you missed will come up again in your review.</p>` : ""}`);
  }

  /* ---------- Full practice test ---------- */
  const TEST = { n: 85, min: 90, mix: { 1: 28, 2: 28, 3: 29 } };
  // If an update ever removes a question, an open test goes on without it.
  const test = () => { const T = S.get("test.now", null); if (!T || !Array.isArray(T.items)) return null; const items = T.items.filter(x => Q[x.id]); return items.length ? { ...T, items, i: Math.min(T.i, items.length - 1) } : null; };
  function dealTest() {
    const out = []; [1, 2, 3].forEach(d => { const ls = shuffle(FLOW.filter(l => TOPIC[l.t].dom === d)), by = ls.map(l => fresh(TOPIC[l.t].qs.filter(q => q.l === l.id), 99).slice(0, l.book ? 1 : 9)), got = []; for (let k = 0; got.length < TEST.mix[d] && k < 20; k++) by.forEach(b => b[k] && got.length < TEST.mix[d] && got.push(b[k])); out.push(...got); });
    return shuffle(out).map(deal).map(x => ({ id: x.id, o: x.order.join(""), p: null }));
  }
  const unpack = x => ({ id: x.id, order: [...x.o].map(Number), pick: x.p });
  function testHub() {
    if (!testOpen()) return quizHub(); const now = test(), log = S.keys("test.log.").map(k => S.get(k)).sort((a, b) => b.at - a.at);
    return page(`${back("#quiz", "Quiz")}<h1>Full practice test</h1><p class="intro">85 questions in 90 minutes. As on the real test, you won't see any answers until the end. You can skip questions, flag them and come back.</p>
      ${now ? `${next({ over: "In progress", title: `${now.items.filter(x => x.p !== null).length} of ${now.items.length} answered`, text: "The clock keeps running while you're away.", href: "#test-run", btn: "Go back to the test" })}<button class="btn text" data-do="testdrop">Throw this test away</button>` : `<button class="btn main" data-do="teststart">Start the test</button>`}
      ${log.length ? `<h2>Your scores</h2>${list(log.map(x => row({ title: `${x.pct} percent, ${x.pct >= PASS ? "a pass" : "not a pass yet"}`, sub: `${new Date(x.at).toLocaleDateString()}. ${x.right} of ${x.n} right in ${plural(x.min, "minute")}.` })))}` : ""}
      <p class="fine" style="margin-top:1.25rem">Aim for 90 percent or more, twice in a row. Some questions will repeat after your first test, so later scores can run a little high.</p>`);
  }
  let tick = 0;
  function testRun() {
    const T = test(); if (!T || !testOpen()) return testHub(); if (Date.now() >= T.end) { finish(); return ""; }
    const it = unpack(T.items[T.i]), left = T.items.filter(x => x.p === null).length;
    foot(ending ? `<button class="btn ${left ? "main" : ""}" data-do="testkeep">Keep going</button><button class="btn ${left ? "" : "main"}" data-do="testend">Finish</button>` : `<button class="btn slim" data-do="testgo" data-n="${T.i - 1}" ${T.i ? "" : "disabled"}>Back</button><button class="btn slim" data-do="testflag" aria-pressed="${!!T.items[T.i].f}">${T.items[T.i].f ? "Unflag" : "Flag"}</button>${T.i < T.items.length - 1 ? `<button class="btn main" data-do="testgo" data-n="${T.i + 1}">Next</button>` : `<button class="btn main" data-do="testask">Finish</button>`}`);
    return page(`${task(`<b id="left"></b>`, "#test", "Test")}<h1 class="vh">Question ${T.i + 1}</h1>${line((T.items.length - left) / T.items.length, "test")}
      ${ending ? `<section class="ask" id="ending" tabindex="-1" style="margin-top:.5rem"><h2>Finish the test?</h2><p>${left ? `You haven't answered ${plural(left, "question")}. A blank counts as wrong.` : "You've answered every question. You'll see your score next."}</p></section>` : `<p class="eyebrow">Question ${T.i + 1} of ${T.items.length}${T.items[T.i].f ? ", flagged" : ""}</p>${question(it, { act: "testpick" })}`}
      <div class="list"><details ${T.grid ? "open" : ""} id="tgrid"><summary>All questions<span class="soft small">${left} left</span></summary><div class="grid">${T.items.map((x, n) => `<button data-do="testgo" data-n="${n}" class="${x.p !== null ? "done" : ""}${n === T.i ? " now" : ""}${x.f ? " flag" : ""}" aria-label="Question ${n + 1}${x.p !== null ? ", answered" : ""}${x.f ? ", flagged" : ""}">${n + 1}</button>`).join("")}</div></details></div>
      ${ending ? "" : T.i < T.items.length - 1 ? `<button class="btn text" data-do="testask">Finish the test now</button>` : ""}`);
  }
  let ending = false, result = null;
  function finish() {
    const T = test(); if (!T) return; const items = T.items.map(unpack), ok = x => x.pick !== null && x.order[x.pick] === 0, right = items.filter(ok).length, at = Date.now();
    items.forEach(x => mark(Q[x.id], ok(x), false)); const dom = [1, 2, 3].map(d => { const a = items.filter(x => Q[x.id].dom === d); return [a.filter(ok).length, a.length]; });
    const rec = { at, right, n: items.length, pct: Math.round(right / items.length * 100), min: Math.max(1, Math.round((Math.min(at, T.end) - T.start) / 6e4)), dom, wrong: items.filter(x => !ok(x)).map(x => x.id) };
    S.set("test.log." + at, rec); S.remove("test.now"); ending = false; result = { ...rec, items }; location.hash = "#test-result";
  }
  function testResult() {
    const last = S.keys("test.log.").sort().pop(); let r = result || (last && S.get(last)); if (!r) return testHub(); const ls = {}; r = { ...r, wrong: r.wrong.filter(id => Q[id]) }; r.wrong.forEach(id => ls[Q[id].l] = (ls[Q[id].l] || 0) + 1);
    return page(`${back("#quiz", "Quiz")}<p class="eyebrow">Full practice test</p><h1>${r.pct >= 90 ? "A strong pass" : r.pct >= PASS ? "That's a pass" : "Not a pass yet"}</h1><div class="score">${dial(r.pct, r.pct >= PASS)}<p>${r.right} of ${r.n} right in ${plural(r.min, "minute")}. The real test needs 85 percent.</p></div>
      <h2>By part</h2><ul class="list">${DOMAINS.map((d, i) => { const [a, b] = r.dom[i]; return `<li class="block"><span class="headline"><span>${esc(d.name)}</span><span class="soft">${a} of ${b}</span></span>${line(b ? a / b : 0, "dom" + i)}</li>`; }).join("")}</ul>
      ${r.wrong.length ? `<h2>Lessons to read again</h2>${list(Object.entries(ls).sort((a, b) => b[1] - a[1]).map(([l, n]) => row({ href: "#lesson-" + l, title: esc(LESSON[l].name), end: `${n} missed` })))}
      <h2>The ones you missed</h2><div class="list">${r.wrong.map(id => { const q = Q[id], x = result && result.items.find(y => y.id === id); return `<details><summary>${esc(q.q)}</summary>${x && x.pick !== null ? `<p class="soft">You chose: ${esc(q.opts[x.order[x.pick]])}</p>` : ""}<p><b>Right answer:</b> ${esc(q.opts[0])}</p><p>${esc(q.why)}</p></details>`; }).join("")}</div>` : ""}`);
  }

  /* ---------- The exam ---------- */
  const facts = a => `<ul class="list">${a.map(([k, v]) => `<li class="block"><span class="k">${esc(k)}</span>${esc(v)}</li>`).join("")}</ul>`, ext = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
  function exam() {
    const E = EXAM;
    return page(`<h1>The exam</h1><p class="intro">There are two tests, taken separately, and you need 85 on each. Checked on ${E.checked}.</p>
      <h2>Written test</h2>${facts(E.written)}<h2>Practical</h2>${facts(E.practical)}
      <h2>From today to test day</h2><ol class="points">${E.steps.map(s => `<li>${esc(s[0])}</li>`).join("")}</ol>
      <h2>More</h2>${list([row({ href: "#sure", title: "How sure we are", sub: "The sources we compared, and what nobody publishes" }), row({ href: "#coverage", title: "Every official line", sub: "All 38, each with its lesson" }), row({ href: "#books", title: "Books" }), row({ href: "#rules", title: "North Carolina rules", sub: "For the job. They aren't on the national outline." }), row({ href: "#sources", title: "Sources and credits" }), row({ href: "#backup", title: "Saving and backup" })])}`);
  }
  const sure = () => page(`${back("#exam", "The exam")}<h1>How sure we are</h1>${EXAM.sure.map(([k, v]) => `<h2>${esc(k)}</h2><p>${esc(v)}</p>`).join("")}
    <h2>What we couldn't confirm</h2><ul class="points">${EXAM.gaps.map(g => `<li>${esc(g)}</li>`).join("")}</ul>
    <h2>The eight outlines we compared</h2><ul class="list">${EXAM.compare.map(([a, b, , s]) => `<li class="block"><b>${esc(a)}</b><p>${esc(b)}</p><p class="small">${ext(SOURCES[s].url, "Read it")}</p></li>`).join("")}</ul>`);
  const books = () => page(`${back("#exam", "The exam")}<h1>Books</h1><p class="intro">Use one of these alongside the lessons.</p><ul class="list">${EXAM.books.map(([a, b]) => `<li class="block"><b>${esc(a)}</b><p>${esc(b)}</p></li>`).join("")}</ul>`);
  const lrow = l => row({ href: "#lesson-" + l.id, lead: ring(0, learned(l.id)), title: esc(l.name) + (learned(l.id) ? `<span class="vh">, learned</span>` : "") });
  const coverage = () => page(`${back("#exam", "The exam")}<h1>Every official line</h1><p class="intro">NIC publishes these 38 lines for the written test. Each has its own lesson and at least seven practice questions.</p>${DOMAINS.map(d => `<h2>${esc(d.name)}, ${d.pct}%</h2>${TOPICS.filter(t => t.dom === d.id).map(t => `<h3>${esc(t.official)}</h3>${list(TOPIC[t.id].lessons.filter(l => !l.book).map(lrow), "rings")}`).join("")}`).join("")}<h2>From the reading list</h2><p>The outline doesn't name these, but the exam's books teach them, so they may turn up inside other questions.</p>${list(DEEPER.map(lrow), "rings")}`);
  const rules = () => page(`${back("#exam", "The exam")}<h1>North Carolina rules</h1><p class="intro">${esc(EXTRA.note)}</p>${facts(EXTRA.points)}<button class="btn" data-do="ncquiz">Quiz me on these</button><details style="margin-top:1rem"><summary>Where this comes from</summary>${src([...new Set(EXTRA.points.map(p => p[2]))])}</details>`);
  const KINDS = { official: "The exam itself", rule: "Laws and safety agencies", guide: "Teaching references", retired: "Older or different exams, for cross-checking only", reported: "What people report, not official", coach: "Coaching" };
  const sources = () => page(`${back("#exam", "The exam")}<h1>Sources and credits</h1><p class="intro">This is the full set. Each lesson also lists its own sources at the bottom.</p>${Object.entries(KINDS).map(([k, n]) => { const ids = Object.keys(SOURCES).filter(i => SOURCES[i].kind === k); return ids.length ? `<h2>${n}</h2>${src(ids)}` : ""; }).join("")}
    <h2>Credits</h2><p>The guided order and the map of how topics connect are ideas from ${ext("https://github.com/KnowifyLab/Understand-Anything", "Understand-Anything")} (MIT License, copyright 2026 Yuxiang Lin and Infinite Universe, Inc.). None of its code is used here.</p><p>The review schedule is adapted from DeepTutor by HKUDS (Apache License 2.0).</p><p>This is a personal study aid. It is not made or approved by Prov, NIC, Milady or the Board.</p>`);
  const SAVE = { device: "Saved on this device", saved: "Saved", saving: "Saving", retry: "Saved on this device. Trying to sync", off: "Not saving. This browser blocks storage" };
  const backup = () => page(`${back("#exam", "The exam")}<h1>Saving and backup</h1><p class="intro">${S.status() === "off" ? "This browser is blocking storage, so nothing will be kept when you close it." : S.status() === "device" ? "Your progress is saved on this device only. If you change phones or clear the browser, you'll need a backup to get it back." : "Your progress is saved to your own private space, so it's there when you open this page on another device."}</p>
    <h2>Make a backup</h2><p>One file holds your lessons, scores and lesson plans. Do this once a week, and keep it in your email or files.</p><div class="btns"><button class="btn main" data-do="filebackup">Save a backup file</button><button class="btn" data-do="copybackup">Copy it as text</button></div>
    <h2>Bring a backup in</h2><p>Nothing gets erased. If an item is in both places, the newer one is kept.</p><label for="restorefile">Choose the file</label><input type="file" id="restorefile" accept=".json,.txt,application/json,text/plain"><label for="restore">Or paste it here</label><textarea id="restore"></textarea><div class="btns"><button class="btn" data-do="restore">Add it to this device</button></div>
    <h2>Put it on your home screen</h2><p>On an iPhone, open the guide in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. On Android, open it in Chrome, tap the menu, then <b>Add to Home screen</b>.</p><p>After that, always open it from the icon. A phone can keep the icon's progress apart from the browser's. Deleting the icon can delete its progress too, so make a backup first.</p>`);

  /* ---------- Routing ---------- */
  const VIEWS = { home, learn, terms, map, quiz: quizHub, "quiz-run": quizRun, test: testHub, "test-run": testRun, "test-result": testResult, exam, sure, books, coverage, rules, sources, backup };
  const TAB = { home: "home", learn: "learn", topic: "learn", lesson: "learn", terms: "learn", map: "learn", quiz: "quiz", test: "quiz", practical: "practical", prac: "practical" };
  const depth = h => /^(home|learn|quiz|practical|exam)$/.test(h) ? 0 : /^(lesson|quiz-|test-)/.test(h) ? 2 : 1;
  let shown = null; const was = {};
  const still = () => !window.matchMedia || matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Motion only where it says something: which way you moved, and how far a bar or a score has come.
  // Each one starts after the new screen is already in place, so a tap never has to wait for it.
  function move(from, to) {
    if (still() || !app.animate) return;
    if (from && from !== to && depth(from) !== depth(to)) app.firstElementChild.animate([{ opacity: 0, transform: `translateX(${depth(to) > depth(from) ? 28 : -28}px)` }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.22,1,.36,1)" });
    document.querySelectorAll("[data-line]").forEach(el => { const a = was[el.dataset.line], b = +el.dataset.to; if (a !== undefined && a !== b) el.animate([{ transform: `scaleX(${a})` }, { transform: `scaleX(${b})` }], { duration: 380, easing: "cubic-bezier(.22,1,.36,1)" }); was[el.dataset.line] = b; });
    if (from !== to || /-run$/.test(to)) document.querySelectorAll("[data-dial]").forEach(el => el.animate([{ strokeDasharray: "0 100" }, { strokeDasharray: el.dataset.dial + " 100" }], { duration: 700, easing: "cubic-bezier(.22,1,.36,1)" }));
  }
  function edges() { const h1 = $("h1", app); document.body.classList.toggle("under", window.scrollY > 6); document.body.classList.toggle("titled", !!h1 && h1.getBoundingClientRect().bottom < 52); }
  function render() {
    const h = location.hash.slice(1) || "home", head = h.split("-")[0], arg = h.slice(head.length + 1); chrome = {}; clearInterval(tick); let html;
    if (VIEWS[h]) html = VIEWS[h](); else if (head === "topic") html = topic(arg); else if (head === "lesson") { if (shown !== h) told = ""; html = lesson(arg); } else if (head === "quiz") html = quizStart(arg); else html = home();
    if (!html) return; const moved = shown !== h, from = shown, c = chrome; app.innerHTML = html; shown = h;
    const h1 = $("h1", app), name = h1 ? h1.textContent : "", B = document.body.classList; B.toggle("task", !!c.task); B.toggle("plain", !!c.plain);
    $("#lead").innerHTML = c.back ? `<a class="navback" href="${c.back[0]}">${ico("back")}<span>${c.back[1]}</span></a>` : ""; $("#title").innerHTML = c.title || esc(name); $("#foot").innerHTML = c.foot ? `<div class="in">${c.foot}</div>` : "";
    document.querySelectorAll(".tabs a").forEach(a => { const on = a.getAttribute("href") === "#" + (TAB[head] || "exam"); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
    document.title = (h1 && h !== "home" ? name + " | " : "") + "NC Nail Instructor Exam";
    if (moved) { window.scrollTo(0, 0); if (App.ready) app.focus({ preventScroll: true }); }
    if (h === "test-run") { const f = () => { const T = test(), el = $("#left"); if (!T || !el) return clearInterval(tick); const s = Math.max(0, Math.round((T.end - Date.now()) / 1000)); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} left`; if (!s) finish(); }; f(); tick = setInterval(f, 1000); }
    (App.after || []).forEach(f => f(h)); pour(); move(from, h); edges();
  }
  window.addEventListener("scroll", edges, { passive: true }); document.addEventListener("touchstart", () => {}, { passive: true }); // the second one lets buttons react to a finger on iPhone
  let tt = 0; const toast = m => { const el = $("#toast"); el.textContent = m; clearTimeout(tt); tt = setTimeout(() => el.textContent = "", 3500); };
  async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch (e) { const a = document.createElement("textarea"); a.value = text; document.body.append(a); a.select(); let y = false; try { y = document.execCommand("copy"); } catch (x) {} a.remove(); toast(y ? ok : "Copying is blocked in this browser."); } }

  async function saveFile(name, text, type) {
    if (window.claude && window.claude.use) { const dl = await window.claude.use("downloads"); if (!dl) throw new Error("no downloads"); return dl.save({ filename: name, data: new Blob([text], { type }) }); }
    const a = document.createElement("a"), u = URL.createObjectURL(new Blob([text], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  const bringIn = t => { try { S.restore(t.trim()); render(); toast("Your backup was added."); } catch (e) { toast("That isn't a backup from this guide."); } };

  const DO = {
    detail: b => { S.set("set.detail", b.dataset.v); render(); }, tell: b => { told = b.dataset.id; render(); $("#recall").scrollIntoView({ block: "nearest" }); $("[data-do=got]").focus({ preventScroll: true }); },
    got: b => { const l = LESSON[b.dataset.id]; if (!learned(l.id)) S.set("l." + l.id, 1); told = ""; location.hash = after(l).href; },
    notyet: b => { told = ""; S.set("set.detail", "full"); render(); window.scrollTo(0, 0); toast("Read it once more, then try again."); },
    review: () => { const d = due().slice(0, 20); d.length ? start("review", "Review", d) : toast("Nothing is due right now."); },
    mixed: () => start("mixed", "Mixed practice", shuffle(fresh(ORDER.filter(topicLearned).flatMap(t => t.qs), 20))), ncquiz: () => start("nc", "North Carolina rules", shuffle(Object.values(Q).filter(q => q.l === "nc"))),
    retake: b => { start("topic", TOPIC[b.dataset.id].name, spread(TOPIC[b.dataset.id], 10), { t: b.dataset.id }); },
    answer: b => { const it = run.items[run.i]; if (it.pick !== null) return; it.pick = +b.dataset.n; const ok = it.order[it.pick] === 0; if (!it.again) mark(Q[it.id], ok, run.mode === "review"); if (!ok && run.mode === "review" && !it.again) run.items.push({ ...deal(Q[it.id]), again: true }); keepRun(); render(); const n = $("#nextq"); n.focus({ preventScroll: true }); $(".why").scrollIntoView({ block: "nearest" }); },
    nextq: () => { if (run.i + 1 < run.items.length) { run.i++; keepRun(); } else { run.done = true; if (run.t) { const n = run.items.length, p = Math.round(run.items.filter(x => x.order[x.pick] === 0).length / n * 100), z = S.get("tq." + run.t, {}); S.set("tq." + run.t, { best: Math.max(z.best || 0, p), last: p, n: (z.n || 0) + 1 }); } } keepRun(); render(); window.scrollTo(0, 0); },
    teststart: () => { const now = Date.now(); result = null; ending = false; S.set("test.now", { start: now, end: now + TEST.min * 6e4, i: 0, items: dealTest() }); location.hash = "#test-run"; }, testdrop: () => { S.remove("test.now"); render(); },
    testpick: b => { const T = { ...test() }; T.items = T.items.map((x, n) => n === T.i ? { ...x, p: +b.dataset.n } : x); S.set("test.now", T); render(); }, testgo: b => { ending = false; const g = $("#tgrid"); S.set("test.now", { ...test(), i: +b.dataset.n, grid: false }); render(); window.scrollTo(0, 0); },
    testflag: () => { const T = { ...test() }; T.items = T.items.map((x, n) => n === T.i ? { ...x, f: x.f ? 0 : 1 } : x); S.set("test.now", T); render(); }, testask: () => { ending = true; render(); window.scrollTo(0, 0); $("#ending").focus({ preventScroll: true }); }, testkeep: () => { ending = false; render(); }, testend: finish,
    filebackup: async () => { const d = new Date(), n = `nail-study-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`; try { await saveFile(n, S.backup(), "application/json"); toast("Backup saved."); } catch (e) { toast("The file couldn't be saved here. Copy it as text."); } },
    copybackup: () => copy(S.backup(), "Backup copied."), restore: () => bringIn($("#restore").value)
  };
  document.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b && DO[b.dataset.do]) DO[b.dataset.do](b); const a = e.target.closest('a[href^="#quiz-"]'); if (a && a.getAttribute("href") === location.hash) render(); if (e.target.closest(".skip[href]")) app.focus(); });
  document.addEventListener("input", e => { if (e.target.id === "find") { find = e.target.value; $("#found").innerHTML = search(find); } });
  document.addEventListener("change", e => { if (e.target.id === "restorefile" && e.target.files[0]) { const r = new FileReader(); r.onload = () => bringIn(String(r.result)); r.readAsText(e.target.files[0]); } if (e.target.id === "exam-date") { S.set("set.exam", e.target.value); toast(e.target.value ? "Test date saved." : "Test date removed."); } });
  window.addEventListener("hashchange", render);
  const App = window.App = { esc, page, back, task, foot, plain: () => { chrome.plain = true; }, row, list, next, note, ring, dial, ico, ext, src, toast, copy, saveFile, render, VIEWS, DO, $, plural, after: [], ready: false, SAVE, _: { Q, TOPIC, FLOW, ORDER, todo, due, test, dealTest, learned, topicDone, testOpen, run: () => run } };
  const status = () => { const el = $("#save"); el.textContent = SAVE[S.status()]; el.classList.toggle("fine-now", !/off|retry/.test(S.status())); }; // shown in the bar only when something is wrong
  S.on(s => { status(); if (s === "changed") { const a = document.activeElement; if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && !/^#(quiz-run|test-run|prac-build|prac-rehearse)/.test(location.hash)) render(); } });
  document.addEventListener("DOMContentLoaded", () => { status(); render(); App.ready = true; S.connect(window.claude).then(ok => { status(); if (ok && location.hash === "#backup") render(); }); });
})();
