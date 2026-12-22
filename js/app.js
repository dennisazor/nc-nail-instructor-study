// Views for learning, quizzes, the full practice test and the exam facts. Practical views are in practical.js.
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
  const src = ids => `<ul class="src">${ids.map(i => SOURCES[i]).map(s => `<li>${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>` : esc(s.name)}</li>`).join("")}</ul>`;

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
  let gid = 0;
  function nail(t) {
    const f = frac(t), done = topicDone(t), id = "g" + (++gid), cut = Math.round((1 - f) * 100);
    const shape = "M6 62 V26 C6 9 14 2 22 2 S38 9 38 26 V62 C38 70 31 73 22 73 S6 70 6 62Z";
    return `<svg viewBox="0 0 44 76" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--clear)"/><stop offset="${cut}%" style="stop-color:var(--clear)"/><stop offset="${cut}%" style="stop-color:var(--mid)"/><stop offset="1" style="stop-color:var(--mid)"/></linearGradient></defs><path class="p" d="${shape}" style="fill:${done ? "var(--red)" : f ? `url(#${id})` : "var(--clear)"};stroke:${done ? "var(--red)" : "var(--mid)"};stroke-width:2"/>${done ? `<path d="M13 48 V27 C13 17 16 11 20 9" style="fill:none;stroke:var(--gloss);stroke-width:3.5;stroke-linecap:round"/>` : ""}</svg>`;
  }
  const state = t => topicDone(t) ? "Polished" : topicLearned(t) ? "Quiz ready" : frac(t) ? `${t.lessons.filter(l => learned(l.id)).length} of ${t.lessons.length}` : plural(t.lessons.length, "lesson");
  const page = html => `<div class="wrap page">${html}</div>`, back = (href, text) => `<p class="small"><a href="${href}">${text}</a></p>`;

  /* ---------- Today ---------- */
  function home() {
    const n = todo(), d = daysLeft(), dn = due().length, L = FLOW.filter(l => learned(l.id)).length, T = ORDER.filter(topicDone).length, fresh = !L;
    const say = n.kind === "lesson" ? [fresh ? "Start with how students learn" : "Next lesson: " + n.l.name, n.t.step.why, fresh ? "Start the first lesson" : "Open the lesson"]
      : n.kind === "quiz" ? ["Quiz time: " + n.t.name, "You learned every lesson in this topic. Pass its quiz with 85 percent to polish the nail.", "Take the topic quiz"]
      : ["You are ready for the full test", "All 12 topics are learned and passed. Now take 85 questions in 90 minutes, like the real one.", "Go to the practice test"];
    const phase = n.kind === "test" ? 3 : n.kind === "quiz" ? 2 : 1;
    return `<section class="hero"><div class="wrap"><h1>${fresh ? "Learn it first. Then prove it." : T === 12 ? "Every nail is polished" : `${plural(T, "topic")} polished, ${12 - T} to go`}</h1>
      <p>${fresh ? "Twelve nails, twelve topics. Learn a topic, pass its quiz, and its nail turns red." : `${L} of ${FLOW.length} lessons learned.${d !== null ? " " + (d > 1 ? `Your written test is in ${d} days.` : d === 1 ? "Your written test is tomorrow." : d === 0 ? "Your written test is today. Good luck." : "") : ""}`}</p>
      <ul class="swatches" aria-label="The 12 topics">${ORDER.map(t => `<li><a href="#topic-${t.id}" aria-label="Topic ${t.n}, ${esc(t.name)}. ${state(t)}">${nail(t)}${t.n}</a></li>`).join("")}</ul>
      <div class="next"><h2>${esc(say[0])}</h2><p>${esc(say[1])}</p><a class="btn main" href="${n.href}">${say[2]}</a></div></div></section>
      <div class="wrap page">
      ${test() && testOpen() ? `<div class="panel pink"><h2>Your practice test is still open</h2><p>The clock keeps running, so go back soon.</p><a class="btn main" href="#test-run">Go back to it</a></div>` : loadRun() && !run.done ? `<div class="panel pink"><h2>You have a quiz open</h2><p>${esc(run.title)}, question ${run.i + 1} of ${run.items.length}.</p><a class="btn main" href="#quiz-run">Go back to it</a></div>` : ""}
      ${dn ? `<div class="panel"><h2>${plural(dn, "question")} to look at again</h2><p>These are ones you missed. A few minutes now makes them stick.</p><button class="btn main" data-do="review">Start the review</button></div>` : ""}
      <h2>How this works</h2><ol class="track"><li class="${phase >= 1 ? "on" : ""}"><b>Learn</b>Short lessons, then say it back</li><li class="${phase >= 2 ? "on" : ""}"><b>Topic quiz</b>Opens when the topic is learned</li><li class="${phase >= 3 ? "on" : ""}"><b>Full test</b>Opens when all 12 are passed</li></ol>
      <h2>The hands-on exam</h2><p>The practical is a separate test: a lecture and a demonstration you plan yourself. Study the finished example first, then build and score your own.</p><p><a class="btn" href="#practical">Open the practical</a></p>
      <h2>Your test date</h2><p class="hint" id="exh">Optional. Reviews get closer together in the last two weeks, and nothing is scheduled after the test.</p><input type="date" id="exam-date" aria-label="Written test date" aria-describedby="exh" value="${esc(examDate())}" style="max-width:220px"></div>`;
  }

  /* ---------- Learn ---------- */
  const POS = { "1b": [50, 0], "1a": [50, 1], "1c": [27, 2], "1d": [73, 2], "2a": [27, 3], "2e": [82, 3], "2c": [17, 4], "2d": [50, 4], "3a": [83, 4.05], "2b": [27, 5], "3c": [83, 5.05], "3b": [50, 6] };
  function map() {
    const H = 700, y = r => 40 + r * 103, now = todo().t, e = [];
    PATH.forEach(p => p.needs.forEach(k => { if (p.t === "2b" && k === "1b") return; const [a, b] = POS[k], [c, d] = POS[p.t]; e.push(`<path vector-effect="non-scaling-stroke" d="M${a} ${y(b)} C${a} ${y(b) + 60} ${c} ${y(d) - 60} ${c} ${y(d)}"/>`); }));
    return `<div class="map"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">${e.join("")}</svg>${ORDER.map(t => `<a href="#topic-${t.id}" class="${topicDone(t) ? "done" : topicLearned(t) ? "learned" : ""}${now === t ? " now" : ""}" style="left:${POS[t.id][0]}%;top:${y(POS[t.id][1])}px">${esc(t.name)}</a>`).join("")}</div>`;
  }
  let find = "";
  function search(q) {
    q = q.trim().toLowerCase(); if (q.length < 2) return "";
    const ws = q.split(/\s+/), hit = s => ws.every(w => s.toLowerCase().includes(w)), out = [];
    FLOW.forEach(l => l.terms.forEach(([t, d]) => hit(t) && out.push([0, `<li><a class="item" href="#lesson-${l.id}"><span class="grow"><b>${esc(t)}</b>${esc(d)}</span></a></li>`])));
    FLOW.forEach(l => { const s = [l.name, l.idea, ...l.points, l.nail, l.look, l.trap || ""].join(" "); if (hit(s)) out.push([hit(l.name) ? 1 : 2, `<li><a class="item" href="#lesson-${l.id}"><span class="grow"><b>${esc(l.name)}</b>${esc(l.idea)}</span></a></li>`]); });
    out.sort((a, b) => a[0] - b[0]); return out.length ? `<ul class="list">${out.slice(0, 12).map(x => x[1]).join("")}</ul>` : `<p>Nothing matches "${esc(q)}". Try one word, such as rubric or seating.</p>`;
  }
  function learn() {
    const n = todo();
    return page(`<h1>Learn</h1><p>Go in this order. Each topic rests on the ones before it, so nothing comes out of nowhere.</p>
      <label for="find">Find a word or lesson</label><input id="find" type="search" autocomplete="off" value="${esc(find)}"><div id="found">${search(find)}</div>
      <h2>Your path</h2><ol class="list">${ORDER.map(t => `<li><a class="item" href="#topic-${t.id}">${nail(t)}<span class="grow"><b>${t.n}. ${esc(t.name)}</b><span class="soft small">${esc(t.step.why)}</span></span><span class="tag ${topicDone(t) ? "ok" : n.t === t ? "go" : ""}">${state(t)}</span></a></li>`).join("")}</ol>
      <h2>How the topics connect</h2><p>Each line runs from an idea to the ones that need it. Pink means learned. Red means passed.</p>${map()}
      <p><a class="btn" href="#terms">See all the words to know</a></p>`);
  }
  function topic(id) {
    const t = TOPIC[id]; if (!t) return learn(); const L = topicLearned(t), z = quizOf(t), miss = t.step.needs.map(k => TOPIC[k]).filter(x => !topicLearned(x)), first = t.lessons.find(l => !learned(l.id));
    return page(`${back("#learn", "All topics")}<h1>${esc(t.name)}</h1><p class="lead">${esc(t.step.why)}</p>
      ${miss.length ? `<div class="panel"><p>This builds on ${miss.map(x => `<a href="#topic-${x.id}">${esc(x.name)}</a>`).join(" and ")}. It will be easier if you learn that first.</p></div>` : ""}
      <ol class="list">${t.lessons.map(l => `<li><a class="item" href="#lesson-${l.id}"><span class="grow"><b>${esc(l.name)}</b>${esc(l.idea)}</span><span class="tag ${learned(l.id) ? "ok" : l === first ? "go" : ""}">${learned(l.id) ? "Learned" : l === first ? "Next" : ""}</span></a></li>`).join("")}</ol>
      <div class="panel"><h2>Topic quiz</h2>${L ? `<p>${z.best !== undefined ? `Your best is ${z.best} percent. You need 85 to polish this nail.` : "Up to 10 questions from this topic. You need 85 percent."}</p><a class="btn main" href="#quiz-${t.id}">${z.best !== undefined ? "Take it again" : "Take the topic quiz"}</a>` : `<p>This opens after you learn ${plural(t.lessons.filter(l => !learned(l.id)).length, "more lesson")}.</p>${first ? `<a class="btn main" href="#lesson-${first.id}">${frac(t) ? "Keep learning" : "Start this topic"}</a>` : ""}`}</div>
      <h2>After this topic</h2><p>${esc(t.step.then)}</p><h2>Read next</h2><p>${esc(t.read)}.</p>
      <p class="soft small">On the official outline this is "${esc(t.official)}," part of ${esc(DOMAINS[t.dom - 1].name.toLowerCase())}, which is ${DOMAINS[t.dom - 1].pct} percent of the test.</p>`);
  }
  let told = "";
  function lesson(id) {
    const l = LESSON[id]; if (!l) return learn(); const t = TOPIC[l.t], i = t.lessons.indexOf(l), full = S.get("set.detail", "full") === "full", rc = RECALL[id], show = told === id;
    return page(`${back("#topic-" + t.id, `${esc(t.name)}, lesson ${i + 1} of ${t.lessons.length}`)}<h1>${esc(l.name)}</h1><p class="lead">${esc(l.idea)}</p>
      <div class="seg" role="group" aria-label="How much to show"><button data-do="detail" data-v="short" aria-pressed="${!full}">Key points</button><button data-do="detail" data-v="full" aria-pressed="${full}">Full lesson</button></div>
      ${full ? `<ul>${l.points.map(p => `<li>${esc(p)}</li>`).join("")}</ul><h2>In a nail classroom</h2><p>${esc(l.nail)}</p>` : ""}
      <h2>On the test</h2><p>${esc(l.look)}</p>${l.trap ? `<div class="panel pink"><h3>Careful</h3><p>${esc(l.trap)}</p></div>` : ""}
      <h2>Words to know</h2><dl>${l.terms.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>
      <div class="panel" id="recall"><h2>Say it back</h2><p class="lead">${esc(rc[0])}</p>${show ? `<p><b>A good answer:</b> ${esc(rc[1])}</p><div class="row"><button class="btn main" data-do="got" data-id="${id}">I had it</button><button data-do="notyet" data-id="${id}">Not yet</button></div>` : `<p>Answer out loud before you look.</p><button class="btn main" data-do="tell" data-id="${id}">Show the answer</button>${learned(id) ? ` <a class="btn quiet" href="${after(l).href}">${after(l).text}</a>` : ""}`}</div>
      ${l.book ? `<p class="soft small">This lesson is not a named line on the official outline. It is here because the books on the exam's reading list teach it.</p>` : ""}
      <details><summary>Where this comes from</summary>${src(l.src)}</details>`);
  }
  function after(l) { const t = TOPIC[l.t], x = t.lessons.find(y => !learned(y.id) && y !== l); return x ? { href: "#lesson-" + x.id, text: "Next: " + x.name } : { href: topicDone(t) ? "#topic-" + t.id : "#quiz-" + t.id, text: topicDone(t) ? "Back to the topic" : "Take the topic quiz" }; }
  const terms = () => page(`${back("#learn", "Learn")}<h1>Words to know</h1><p>Tap a word to check yourself.</p>${FLOW.flatMap(l => l.terms.map(x => [...x, l])).sort((a, b) => a[0].localeCompare(b[0])).map(([a, b, l]) => `<details><summary>${esc(a)}</summary><p>${esc(b)} <a href="#lesson-${l.id}">See the lesson</a></p></details>`).join("")}`);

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
    const n = todo(), dn = due().length, known = ORDER.filter(topicLearned), open = testOpen(), left = 12 - ORDER.filter(topicDone).length;
    return page(`<h1>Quiz</h1><p>Quizzes open after you learn, so every question is about something you have already seen.</p>
      ${loadRun() && !run.done ? `<div class="panel pink"><h2>Pick up where you left off</h2><p>${esc(run.title)}, question ${run.i + 1} of ${run.items.length}.</p><a class="btn main" href="#quiz-run">Go back to it</a></div>` : ""}
      <div class="panel"><h2>Review what you missed</h2><p>${dn ? `${plural(dn, "question")} ready now.` : inReview() ? "Nothing is due right now. Missed questions come back here on a schedule." : "Questions you miss will come back here until they stick."}</p>${dn ? `<button class="btn main" data-do="review">Start the review</button>` : ""}</div>
      <h2>Topic quizzes</h2><ol class="list">${ORDER.map(t => { const L = topicLearned(t), z = quizOf(t); return `<li>${L ? `<a class="item" href="#quiz-${t.id}">` : `<a class="item" href="#topic-${t.id}">`}${nail(t)}<span class="grow"><b>${esc(t.name)}</b><span class="soft small">${L ? z.best !== undefined ? `Best: ${z.best} percent` : "Ready to take" : "Learn this topic first"}</span></span><span class="tag ${topicDone(t) ? "ok" : L ? "go" : ""}">${topicDone(t) ? "Passed" : L ? "Start" : "Closed"}</span></a></li>`; }).join("")}</ol>
      ${known.length > 1 ? `<h2>Mixed practice</h2><p>20 questions from the ${known.length} topics you have learned, mixed together. Mixing makes it stick better than one topic at a time.</p><button data-do="mixed">Start mixed practice</button>` : ""}
      <h2>Full practice test</h2><p>85 questions in 90 minutes, in the same three parts as the real one.</p>${open ? `<a class="btn main" href="#test">Go to the practice test</a>` : `<p><b>Opens when all 12 topics are passed.</b> ${left} to go.</p><a class="btn" href="${n.href}">${n.kind === "quiz" ? "Take the next topic quiz" : "Go to your next lesson"}</a>`}`);
  }
  function quizStart(id) { const t = TOPIC[id]; if (!t) return quizHub(); if (!topicLearned(t)) return topic(id); start("topic", t.name, spread(t, 10), { t: id }); return ""; }
  function question(it, o) {
    const q = Q[it.id];
    return `<p class="stem" id="stem">${esc(q.q)}</p><div class="opts" role="group" aria-labelledby="stem">${it.order.map((k, n) => `<button data-do="${o.act}" data-n="${n}" ${o.show ? `disabled class="${k === 0 ? "right" : it.pick === n ? "wrong" : ""}"` : `aria-pressed="${it.pick === n}"`}>${esc(q.opts[k])}</button>`).join("")}</div>`;
  }
  function quizRun() {
    if (!loadRun()) return quizHub(); if (run.done) return quizEnd(); const it = run.items[run.i], q = Q[it.id], ans = it.pick !== null, ok = ans && it.order[it.pick] === 0;
    return page(`<p class="small soft">${esc(run.title)}, question ${run.i + 1} of ${run.items.length}</p><div class="bar" aria-hidden="true"><i style="width:${(run.i + (ans ? 1 : 0)) / run.items.length * 100}%"></i></div><h1 class="skip">Question ${run.i + 1}</h1>${question(it, { act: "answer", show: ans })}
      <div aria-live="polite">${ans ? `<div class="why ${ok ? "ok" : "no"}"><b>${ok ? "Right" : "Not quite"}</b><p>${esc(q.why)}</p></div><div class="row"><button class="btn main" id="nextq" data-do="nextq">${run.i + 1 < run.items.length ? "Next question" : "See how you did"}</button>${LESSON[q.l] ? `<a class="btn quiet" href="#lesson-${q.l}">Read the lesson</a>` : ""}</div>` : ""}</div>`);
  }
  function quizEnd() {
    const base = run.items.filter(x => !x.again), n = base.length, right = base.filter(x => x.order[x.pick] === 0).length, pct = Math.round(right / n * 100), t = run.t && TOPIC[run.t], pass = pct >= PASS, weak = [...new Set(base.filter(x => x.order[x.pick] !== 0).map(x => Q[x.id].l))].filter(l => LESSON[l]), nx = todo();
    return page(`<h1>${run.mode === "topic" ? pass ? `${esc(run.title)} is polished` : "Almost there" : "Done"}</h1><div class="score"><span class="big">${pct}%</span><span>${right} of ${n} right.${run.mode === "topic" ? pass ? " You needed 85." : " You need 85 to pass this topic." : ""}</span></div>
      ${weak.length ? `<h2>Read these again</h2><ul class="list">${weak.map(l => `<li><a class="item" href="#lesson-${l}"><span class="grow"><b>${esc(LESSON[l].name)}</b>${esc(LESSON[l].idea)}</span></a></li>`).join("")}</ul><p class="soft small" style="margin-top:12px">The ones you missed will come back in your review.</p>` : ""}
      <div class="row">${t && !pass ? `<button class="btn main" data-do="retake" data-id="${run.t}">Try the quiz again</button>` : `<a class="btn main" href="${nx.href}">${nx.kind === "lesson" ? "Next lesson" : nx.kind === "quiz" ? "Next quiz" : "Full practice test"}</a>`}<a class="btn quiet" href="#home">Back to today</a></div>`);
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
    return page(`${back("#quiz", "Quiz")}<h1>Full practice test</h1><p>85 questions in 90 minutes. You do not see answers until the end, the same as the real test. You can skip, flag and come back.</p>
      ${now ? `<div class="panel"><h2>You have a test open</h2><p>${plural(now.items.filter(x => x.p !== null).length, "question")} answered. The clock keeps running.</p><div class="row"><a class="btn main" href="#test-run">Go back to it</a><button class="btn quiet" data-do="testdrop">Throw it away</button></div></div>` : `<button class="btn main" data-do="teststart">Start the test</button>`}
      ${log.length ? `<h2>Your scores</h2><ul class="cmp">${log.map(x => `<li><b>${x.pct}%, ${x.pct >= PASS ? "a pass" : "not yet a pass"}</b><span class="small soft">${new Date(x.at).toLocaleDateString()}. ${x.right} of ${x.n} right in ${plural(x.min, "minute")}.</span></li>`).join("")}</ul>` : ""}
      <p class="soft small" style="margin-top:16px">Aim for 90 percent or more, twice in a row. After the first test some questions will repeat, so later scores can run a little high.</p>`);
  }
  let tick = 0;
  function testRun() {
    const T = test(); if (!T || !testOpen()) return testHub(); if (Date.now() >= T.end) { finish(); return ""; }
    const it = unpack(T.items[T.i]), left = T.items.filter(x => x.p === null).length;
    return page(`<div class="row" style="margin-top:0;justify-content:space-between"><span class="small soft">Question ${T.i + 1} of ${T.items.length}</span><b id="left" aria-label="Time left"></b></div><div class="bar" aria-hidden="true"><i style="width:${(T.items.length - left) / T.items.length * 100}%"></i></div><h1 class="skip">Question ${T.i + 1}</h1>${question(it, { act: "testpick" })}
      <div class="row"><button data-do="testgo" data-n="${T.i - 1}" ${T.i ? "" : "disabled"}>Back</button><button class="btn main" data-do="testgo" data-n="${T.i + 1}" ${T.i < T.items.length - 1 ? "" : "disabled"}>Next</button><button class="btn quiet" data-do="testflag">${T.items[T.i].f ? "Remove the flag" : "Flag it"}</button></div>
      <details ${T.grid ? "open" : ""} id="tgrid"><summary>All questions, ${left} left</summary><div class="grid">${T.items.map((x, n) => `<button data-do="testgo" data-n="${n}" class="${n === T.i ? "now" : x.p !== null ? "done" : ""}${x.f ? " flag" : ""}" aria-label="Question ${n + 1}${x.p !== null ? ", answered" : ""}${x.f ? ", flagged" : ""}">${n + 1}</button>`).join("")}</div></details>
      <div class="row">${ending ? `<b>${left ? `${plural(left, "question")} not answered. Finish anyway?` : "Finish and see your score?"}</b><button class="btn main" data-do="testend">Finish</button><button data-do="testkeep">Keep going</button>` : `<button data-do="testask">Finish the test</button>`}</div>`);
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
    return page(`<h1>${r.pct >= 90 ? "That is a strong pass" : r.pct >= PASS ? "That is a pass" : "Not there yet, and now you know where"}</h1><div class="score"><span class="big">${r.pct}%</span><span>${r.right} of ${r.n} right in ${plural(r.min, "minute")}. The real test needs 85.</span></div>
      <h2>By part</h2>${DOMAINS.map((d, i) => { const [a, b] = r.dom[i], p = Math.round(a / b * 100); return `<p style="margin:0"><b>${esc(d.name)}</b>: ${a} of ${b}</p><div class="bar"><i style="width:${p}%"></i></div>`; }).join("")}
      ${r.wrong.length ? `<h2>Lessons to read again</h2><ul class="list">${Object.entries(ls).sort((a, b) => b[1] - a[1]).map(([l, n]) => `<li><a class="item" href="#lesson-${l}"><span class="grow"><b>${esc(LESSON[l].name)}</b>${esc(LESSON[l].idea)}</span><span class="tag">${n} missed</span></a></li>`).join("")}</ul>
      <h2>The ones you missed</h2>${r.wrong.map(id => { const q = Q[id], x = result && result.items.find(y => y.id === id); return `<details><summary>${esc(q.q)}</summary>${x && x.pick !== null ? `<p>You chose: ${esc(q.opts[x.order[x.pick]])}</p>` : ""}<p><b>Right answer: ${esc(q.opts[0])}</b></p><p>${esc(q.why)}</p></details>`; }).join("")}` : ""}
      <div class="row"><a class="btn main" href="#quiz">Back to quizzes</a></div>`);
  }

  /* ---------- The exam ---------- */
  const facts = a => `<dl>${a.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>`;
  function exam() {
    const E = EXAM;
    return page(`<h1>What the exam is on</h1><p>Two tests, taken separately. You need 85 on each. Everything here was checked on ${E.checked}.</p>
      <h2>The written test</h2>${facts(E.written)}<h2>The practical</h2>${facts(E.practical)}
      <h2>How sure we are</h2>${E.sure.map(([k, v]) => `<div class="panel"><h3>${esc(k)}</h3><p>${esc(v)}</p></div>`).join("")}
      <h2>We compared eight outlines</h2><ul class="cmp">${E.compare.map(([a, b, , s]) => `<li><b>${esc(a)}</b>${esc(b)} <a class="small" href="${esc(SOURCES[s].url)}" target="_blank" rel="noopener noreferrer">Read it</a></li>`).join("")}</ul>
      <p style="margin-top:16px"><a class="btn" href="#coverage">See every official line and its lesson</a></p>
      <h2>What we could not confirm</h2><ul>${E.gaps.map(g => `<li>${esc(g)}</li>`).join("")}</ul>
      <h2>Books to use with this</h2><ul class="cmp">${E.books.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join("")}</ul>
      <h2>From today to test day</h2><ol>${E.steps.map(s => `<li>${esc(s[0])}</li>`).join("")}</ol>
      <ul class="list" style="margin-top:28px"><li><a class="item" href="#rules"><span class="grow"><b>North Carolina rules</b>Good to know for the job. Not on the national outline.</span></a></li><li><a class="item" href="#sources"><span class="grow"><b>Sources and credits</b>Where every fact comes from.</span></a></li><li><a class="item" href="#backup"><span class="grow"><b>Saving and backup</b>Move your progress to another phone.</span></a></li></ul>`);
  }
  const coverage = () => page(`${back("#exam", "The exam")}<h1>Every official line, covered</h1><p>These are the lines NIC publishes for the written test. Each one has its own lesson and at least seven practice questions.</p>${DOMAINS.map(d => `<h2>${esc(d.name)}, ${d.pct}%</h2>${TOPICS.filter(t => t.dom === d.id).map(t => `<h3>${esc(t.official)}</h3><ul>${TOPIC[t.id].lessons.filter(l => !l.book).map(l => `<li><a href="#lesson-${l.id}">${esc(l.name)}</a>${learned(l.id) ? " (learned)" : ""}</li>`).join("")}</ul>`).join("")}`).join("")}<h2>Added from the reading list</h2><p>These are not named lines. The exam's books teach them, so they may show up inside other questions.</p><ul>${DEEPER.map(l => `<li><a href="#lesson-${l.id}">${esc(l.name)}</a></li>`).join("")}</ul>`);
  const rules = () => page(`${back("#exam", "The exam")}<h1>North Carolina rules</h1><p>${esc(EXTRA.note)}</p><dl>${EXTRA.points.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl><button data-do="ncquiz">Quiz me on these</button><details style="margin-top:20px"><summary>Where this comes from</summary>${src([...new Set(EXTRA.points.map(p => p[2]))])}</details>`);
  const KINDS = { official: "The exam itself", rule: "Laws and safety agencies", guide: "Teaching references", retired: "Older or different exams, for cross-checking only", reported: "What people report, not official", coach: "Coaching" };
  const sources = () => page(`${back("#exam", "The exam")}<h1>Sources and credits</h1><p>Each lesson lists its own sources at the bottom. This is the full set.</p>${Object.entries(KINDS).map(([k, n]) => { const ids = Object.keys(SOURCES).filter(i => SOURCES[i].kind === k); return ids.length ? `<h2>${n}</h2>${src(ids)}` : ""; }).join("")}
    <h2>Credits</h2><p>The guided order and the map of how topics connect are ideas from <a href="https://github.com/KnowifyLab/Understand-Anything" target="_blank" rel="noopener noreferrer">Understand-Anything</a> (MIT License, copyright 2026 Yuxiang Lin and Infinite Universe, Inc.). None of its code is used here.</p><p>The review schedule is adapted from DeepTutor by HKUDS (Apache License 2.0).</p><p>This is a personal study aid. It is not made or approved by Prov, NIC, Milady or the Board.</p>`);
  const SAVE = { device: "Saved on this device", saved: "Saved", saving: "Saving", retry: "Saved on this device. Trying to sync", off: "Not saving. This browser blocks storage" };
  const backup = () => page(`${back("#exam", "The exam")}<h1>Saving and backup</h1><p>Right now: <b>${SAVE[S.status()]}</b>.</p><p>${S.status() === "device" || S.status() === "off" ? "Your progress lives in this browser. If you change phones or clear the browser, use the backup below." : "Your progress is saved to your own private space, so it follows you when you open this page on another device."}</p>
    <h2>Put it on your home screen</h2><p>On an iPhone, open the guide in Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. On Android, open it in Chrome, tap the menu, then <b>Add to Home screen</b>.</p><p>Then always open it from that icon. A phone can keep the icon's progress apart from the browser's, so pick one and stick with it.</p><h2>Make a backup</h2><p>This saves everything: lessons, scores and lesson plans. Do it once a week, and keep it somewhere safe, such as your email or files.</p><div class="row"><button class="btn main" data-do="filebackup">Save a backup file</button><button data-do="copybackup">Copy it as text</button></div><h2>Bring a backup in</h2><p>Nothing gets erased. The newest copy of each item is kept.</p><label for="restorefile">Choose the file</label><input type="file" id="restorefile" accept=".json,.txt,application/json,text/plain"><label for="restore">Or paste it here</label><textarea id="restore"></textarea><div class="row"><button data-do="restore">Add it to this device</button></div>`);

  /* ---------- Routing ---------- */
  const VIEWS = { home, learn, terms, quiz: quizHub, "quiz-run": quizRun, test: testHub, "test-run": testRun, "test-result": testResult, exam, coverage, rules, sources, backup };
  const TAB = { home: "home", learn: "learn", topic: "learn", lesson: "learn", terms: "learn", quiz: "quiz", test: "quiz", practical: "practical", prac: "practical" };
  let shown = null;
  function render() {
    const h = location.hash.slice(1) || "home", head = h.split("-")[0], arg = h.slice(head.length + 1); gid = 0; clearInterval(tick); let html;
    if (VIEWS[h]) html = VIEWS[h](); else if (head === "topic") html = topic(arg); else if (head === "lesson") { if (shown !== h) told = ""; html = lesson(arg); } else if (head === "quiz") html = quizStart(arg); else html = home();
    if (!html) return; const moved = shown !== h; app.innerHTML = html; shown = h;
    document.querySelectorAll(".tabs a").forEach(a => { const on = a.getAttribute("href") === "#" + (TAB[head] || "exam"); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); });
    const h1 = $("h1", app); document.title = (h1 && h !== "home" ? h1.textContent + " | " : "") + "Nail instructor study guide";
    if (moved) { window.scrollTo(0, 0); if (App.ready) app.focus({ preventScroll: true }); }
    if (h === "test-run") { const f = () => { const T = test(), el = $("#left"); if (!T || !el) return clearInterval(tick); const s = Math.max(0, Math.round((T.end - Date.now()) / 1000)); el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} left`; if (!s) finish(); }; f(); tick = setInterval(f, 1000); }
    (App.after || []).forEach(f => f(h));
  }
  let tt = 0; const toast = m => { const el = $("#toast"); el.textContent = m; clearTimeout(tt); tt = setTimeout(() => el.textContent = "", 3500); };
  async function copy(text, ok) { try { await navigator.clipboard.writeText(text); toast(ok); } catch (e) { const a = document.createElement("textarea"); a.value = text; document.body.append(a); a.select(); let y = false; try { y = document.execCommand("copy"); } catch (x) {} a.remove(); toast(y ? ok : "Copying is blocked in this browser."); } }

  async function saveFile(name, text, type) {
    if (window.claude && window.claude.use) { const dl = await window.claude.use("downloads"); if (!dl) throw new Error("no downloads"); return dl.save({ filename: name, data: new Blob([text], { type }) }); }
    const a = document.createElement("a"), u = URL.createObjectURL(new Blob([text], { type })); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  const bringIn = t => { try { S.restore(t.trim()); render(); toast("Your backup was added."); } catch (e) { toast("That is not a backup from this guide."); } };

  const DO = {
    detail: b => { S.set("set.detail", b.dataset.v); render(); }, tell: b => { told = b.dataset.id; render(); $("#recall").scrollIntoView({ block: "nearest" }); $("[data-do=got]").focus({ preventScroll: true }); },
    got: b => { const l = LESSON[b.dataset.id]; if (!learned(l.id)) S.set("l." + l.id, 1); told = ""; location.hash = after(l).href; },
    notyet: b => { told = ""; S.set("set.detail", "full"); render(); window.scrollTo(0, 0); toast("That is fine. Read it once more, then say it back."); },
    review: () => { const d = due().slice(0, 20); d.length ? start("review", "Review", d) : toast("Nothing is due right now."); },
    mixed: () => start("mixed", "Mixed practice", shuffle(fresh(ORDER.filter(topicLearned).flatMap(t => t.qs), 20))), ncquiz: () => start("nc", "North Carolina rules", shuffle(Object.values(Q).filter(q => q.l === "nc"))),
    retake: b => { start("topic", TOPIC[b.dataset.id].name, spread(TOPIC[b.dataset.id], 10), { t: b.dataset.id }); },
    answer: b => { const it = run.items[run.i]; if (it.pick !== null) return; it.pick = +b.dataset.n; const ok = it.order[it.pick] === 0; if (!it.again) mark(Q[it.id], ok, run.mode === "review"); if (!ok && run.mode === "review" && !it.again) run.items.push({ ...deal(Q[it.id]), again: true }); keepRun(); render(); const n = $("#nextq"); n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" }); },
    nextq: () => { if (run.i + 1 < run.items.length) { run.i++; keepRun(); } else { run.done = true; if (run.t) { const n = run.items.length, p = Math.round(run.items.filter(x => x.order[x.pick] === 0).length / n * 100), z = S.get("tq." + run.t, {}); S.set("tq." + run.t, { best: Math.max(z.best || 0, p), last: p, n: (z.n || 0) + 1 }); } } keepRun(); render(); window.scrollTo(0, 0); },
    teststart: () => { const now = Date.now(); result = null; ending = false; S.set("test.now", { start: now, end: now + TEST.min * 6e4, i: 0, items: dealTest() }); location.hash = "#test-run"; }, testdrop: () => { S.remove("test.now"); render(); },
    testpick: b => { const T = { ...test() }; T.items = T.items.map((x, n) => n === T.i ? { ...x, p: +b.dataset.n } : x); S.set("test.now", T); render(); }, testgo: b => { ending = false; const g = $("#tgrid"); S.set("test.now", { ...test(), i: +b.dataset.n, grid: false }); render(); window.scrollTo(0, 0); },
    testflag: () => { const T = { ...test() }; T.items = T.items.map((x, n) => n === T.i ? { ...x, f: x.f ? 0 : 1 } : x); S.set("test.now", T); render(); }, testask: () => { ending = true; render(); }, testkeep: () => { ending = false; render(); }, testend: finish,
    filebackup: async () => { const d = new Date(), n = `nail-study-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}.json`; try { await saveFile(n, S.backup(), "application/json"); toast("Backup saved."); } catch (e) { toast("The file could not be saved here. Copy it as text."); } },
    copybackup: () => copy(S.backup(), "Backup copied."), restore: () => bringIn($("#restore").value)
  };
  document.addEventListener("click", e => { const b = e.target.closest("[data-do]"); if (b && DO[b.dataset.do]) DO[b.dataset.do](b); const a = e.target.closest('a[href^="#quiz-"]'); if (a && a.getAttribute("href") === location.hash) render(); if (e.target.closest(".skip[href]")) app.focus(); });
  document.addEventListener("input", e => { if (e.target.id === "find") { find = e.target.value; $("#found").innerHTML = search(find); } });
  document.addEventListener("change", e => { if (e.target.id === "restorefile" && e.target.files[0]) { const r = new FileReader(); r.onload = () => bringIn(String(r.result)); r.readAsText(e.target.files[0]); } if (e.target.id === "exam-date") { S.set("set.exam", e.target.value); toast(e.target.value ? "Test date saved." : "Test date removed."); } });
  window.addEventListener("hashchange", render);
  const App = window.App = { esc, page, back, src, toast, copy, saveFile, render, VIEWS, DO, $, plural, after: [], ready: false, SAVE, _: { Q, TOPIC, FLOW, ORDER, todo, due, test, dealTest, learned, topicDone, testOpen, run: () => run } };
  const status = () => { $("#save").textContent = SAVE[S.status()]; }; S.on(s => { status(); if (s === "changed") { const a = document.activeElement; if (!(a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) && !/^#(quiz-run|test-run|prac-build|prac-rehearse)/.test(location.hash)) render(); } });
  document.addEventListener("DOMContentLoaded", () => { status(); render(); App.ready = true; S.connect(window.claude).then(ok => { status(); if (ok && location.hash === "#backup") render(); }); });
})();
