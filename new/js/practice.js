// The practical: how it runs, the worked example, the plan builder and scorer, the rehearsal timer and day-of list.
(function () {
  const { esc, page, back, task, foot, row, list, next, note, ring, dial, ico, ext, src, toast, copy, saveFile, render, VIEWS, DO, $, plural } = window.App, S = window.Store, P = window.PRACTICAL, EX = P.example.plan, LINE = {};
  P.lines.forEach(l => LINE[l.id] = l);
  // [field, label, type, what to write, scored line, why it earns points]
  const FIELDS = {
    l: ["Lecture plan", [
      ["l_course", "Course and class", "text", "Name the course and say who the students are.", "1.1", "The examiner can tell who you're teaching, so the level of the lesson makes sense."],
      ["l_time", "Minutes for the lecture", "num", "Between 15 and 20.", "1.1", "Eighteen gives you some room either way. If you finish under 15, you haven't met the minimum."],
      ["l_prior", "What students did before this", "area", "What they have already read, practiced or passed.", "1.1", "It shows this lesson is part of a course."],
      ["l_obj", "Objectives", "area", "Put one on each line. Start with what the student will do, like list, explain, name or demonstrate.", "1.1", "Every objective starts with something you could watch a student do and check off."],
      ["l_why", "Why it matters", "area", "Two or three sentences. Think of safety, clients, the licensing exam and income.", "1.1", "Students want to know what they'll get out of the lesson, and this tells them."],
      ["l_refs", "References", "area", "Put one on each line. Use the current edition of a book, and the rules you followed.", "1.2", "The examiner can see that what you're teaching is correct and current."],
      ["l_aids", "Teaching aids", "area", "Put one on each line. Posters, models, charts and real tools are fine. Nothing electronic.", "1.3", "Each aid is listed by name, and the script uses all of them."],
      ["l_safety", "Safety for this topic", "area", "Put one on each line. Think about what could hurt someone in this exact service.", "1.2", "These hazards belong to a manicure. A general safety list wouldn't show you'd thought about the service."],
      ["l_blood", "Blood exposure procedure", "area", "Every step, in order, one on each line. The lecture plan has to have this.", "2.4", "The bulletin requires it in this plan, and the steps are in NIC's order."],
      ["l_outline", "Outline", "rows", "Your lecture in order. Give each part its minutes. They should add up to 15 to 20.", "1.2", "The minutes add up, and students have something to do in almost every part."],
      ["l_ask", "Questions you will ask", "area", "Put one on each line. Start with why, how or what.", "2.7", "Nobody can answer these with yes or no, and each one checks an objective."],
      ["l_sum", "Summary", "area", "The main points again, in two or three sentences.", "1.4", "Students hear the objectives one more time before they leave."],
      ["l_assess", "How you will check learning", "area", "A quiz, exit ticket or checklist, and the score that passes.", "1.4", "It says what the test is and what score passes."],
      ["l_assign", "Follow-up assignment", "area", "One clear task before the next class.", "1.4", "Students will need this work for the demonstration."]]],
    d: ["Demonstration plan", [
      ["d_course", "Course and class", "text", "Name the course and say who the students are.", "1.1", "The examiner reads this plan separately, so the details go here again."],
      ["d_time", "Minutes for the demonstration", "num", "Between 25 and 30.", "1.1", "At 28 minutes you can finish before you're stopped."],
      ["d_prior", "What students did before this", "area", "What they have already read, practiced or passed.", "1.1", "It picks up from your own lecture."],
      ["d_obj", "Objectives", "area", "Put one on each line. This time the actions are skills, like perform, demonstrate or place.", "1.1", "The lesson is hands-on, so the objectives are things students do with their hands."],
      ["d_why", "Why it matters", "area", "Two or three sentences. Don't repeat the ones from the lecture.", "1.1", "It gives reasons for learning the skill itself."],
      ["d_refs", "References", "area", "One on each line.", "1.2", "The sources are listed again because this plan is read separately."],
      ["d_supplies", "Supplies", "area", "One on each line. Include the three labeled containers, wipes, sanitizer, first aid kit, gloves, towels and a kit that closes.", "3.1", "Everything the bulletin asks for is on the list, along with every tool the steps need."],
      ["d_see", "How everyone will see", "area", "Where students stand, and how you make small movements visible.", "3.4", "The examiner has to be able to see your hands too."],
      ["d_safety", "Safety while you work", "area", "One on each line.", "3.3", "You'll actually do each of these in front of the examiner."],
      ["d_steps", "Steps", "rows", "Each step, its minutes and the reason you'll give. Include acting out blood exposure. Aim for 25 to 30 minutes.", "3.3", "With a reason written beside every step, you always have something to say while your hands are busy."],
      ["d_ask", "Questions you will ask", "area", "Put one on each line. Start with why, how or what.", "3.6", "You can ask these without stopping work."],
      ["d_sum", "Summary", "area", "The steps again, in two or three sentences.", "1.4", "Beginners lose the order of the steps first, so you go over it again."],
      ["d_assess", "How you will check learning", "area", "Usually a return demonstration scored with a checklist.", "1.4", "The objective is a skill, so students have to be tested doing it."],
      ["d_assign", "Follow-up assignment", "area", "Practice they can do before the next class.", "1.4", "It says how much to practice, and you can check whether they did it."],
      ["d_clean", "Clean up", "area", "What goes in to be disinfected, in soiled linens and in the trash, and how you clean the table.", "3.8", "You've already decided where every item goes before exam day."]]]
  };
  const ROWS = { l_outline: ["What you teach", "What students do", "Add a part"], d_steps: ["Step", "The reason you will give", "Add a step"] };
  const total = a => (a || []).reduce((n, r) => n + (parseFloat(r.m) || 0), 0), lines = t => { const a = String(t || "").split("\n").filter(Boolean); return a.length > 1 ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p>${esc(a[0] || "")}</p>`; };
  const seg = (name, now, opts, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, t]) => `<button data-do="${name}" data-v="${v}" aria-pressed="${now === v}"><span>${t}</span></button>`).join("")}</div>`;
  const plans = () => S.keys("plan.").map(k => ({ id: k, ...S.get(k) })).sort((a, b) => a.made - b.made);
  const timed = (min, title, sub, tail = "") => `<li><div class="item top"><span class="when">${esc(min)} min</span><span class="grow"><b>${title}</b>${sub ? `<span class="sub">${sub}</span>` : ""}</span>${tail}</div></li>`;
  const folds = a => `<div class="list">${a.map(([t, h]) => `<details><summary>${t}</summary>${h}</details>`).join("")}</div>`;

  /* ---------- Hub ---------- */
  function hub() {
    const ps = plans(), best = ps.map(p => ({ p, s: SCORER.scorePlan(p.data, EX) })).sort((a, b) => b.s.pct - a.s.pct)[0], rh = S.keys("reh.").length, ck = S.get("day", {}), all = dayList().length, on = dayList().filter((x, i) => ck[i]).length;
    const steps = [
      ["prac-run", "How the day runs", "The timing, the 21 scored lines and what isn't allowed", !!S.get("read.run"), "", "See how the day runs"],
      ["prac-example", "Study a finished example", "Two complete plans and both scripts, with notes on why each part scores", !!S.get("read.example"), "", "Open the example"],
      ["prac-build", "Build and score your own", "Write your plans and see what's missing", !!best && best.s.pct >= 95, best ? best.s.pct + "%" : "", best ? "Go on with your plan" : "Start your plan"],
      ["prac-rehearse", "Rehearse with the timer", "Each stage timed like the real thing, then a check on your delivery", rh >= 3, rh ? plural(rh, "time") : "", "Open the timer"],
      ["prac-day", "Pack and check", "What to bring and what to leave at home", on === all, on ? `${on} of ${all}` : "", "Open the checklist"]];
    const now = steps.find(s => !s[3]);
    return page(`<h1>The practical</h1><p class="intro">You teach one topic twice, first as a lecture and then as a demonstration. You write both plans yourself.</p>
      ${now ? next({ over: `Step ${steps.indexOf(now) + 1} of 5`, title: now[1], text: now[2] + ".", href: "#" + now[0], btn: now[5] }) : ""}
      <h2>All steps</h2>${list(steps.map(([h, n, d, done, tag]) => row({ href: "#" + h, lead: ring(0, done), title: n + (done ? `<span class="vh">, done</span>` : ""), end: tag })), "rings", "ol")}
      ${note(`<b>Don't draw your topic yet.</b> Prov only lets you draw once. Learn the format and practice on two or three topics first, then draw when you're ready to write.`, "warn")}
      ${list([row({ href: "#prac-ask", title: "Questions for Prov", sub: "Eight things the bulletin leaves open" })])}`);
  }
  function runDay() {
    if (!S.get("read.run")) setTimeout(() => S.set("read.run", 1), 4000);
    const part = { plan: "Your written plans", lecture: "The lecture", demo: "The demonstration" };
    return page(`${back("#practical", "Practical")}<h1>How the day runs</h1><p class="intro">Prov lists 90 minutes in all, and the timed parts add up to 80. Someone tells you when each part starts.</p>
      <ul class="list">${P.stages.map(s => timed(s.min, esc(s.name), esc(s.note))).join("")}</ul>
      <h2>What you must do</h2><ul class="points">${P.must.map(m => `<li>${esc(m[0])}</li>`).join("")}</ul><h2>What isn't allowed</h2><ul class="points">${P.never.map(m => `<li>${esc(m[0])}</li>`).join("")}</ul>
      <h2>The 21 lines you're scored on</h2><p>The names are NIC's. Some of the detail under each comes from an older NIC bulletin that's no longer in use, so treat it as coaching.</p>
      ${Object.entries(part).map(([k, n]) => `<h3>${n}</h3>${folds(P.lines.filter(l => l.part === k).map(l => [`${l.id} ${esc(l.name)}`, `<p>${esc(l.detail)}</p><p class="soft">${esc(l.tip)}</p>`]))}`).join("")}
      <h2>Hazards by topic</h2><p>Your plans need the hazards of the exact service you draw. We don't know the official topic list, so these are the nail services NIC tests.</p>${folds(P.topics.map(([a, b]) => [esc(a), `<p>${esc(b)}</p>`]))}
      <h2>What people report</h2><p>One exam coach says you teach an imaginary class while one examiner watches, and that you may look at your plan while you teach. The coach also says nerves make people talk too fast and finish early. That's one person's account, so don't take it as a rule. ${ext(SOURCES.cosmot.url, "Read it")}</p>
      <div class="btns"><a class="btn main" href="#prac-example">Next: the finished example</a></div><details><summary>Where this comes from</summary>${src(["nicp", "prov", "old", "cosmot"])}</details>`);
  }

  /* ---------- Worked example ---------- */
  let exTab = "l";
  const outline = (k, rows) => `<ul class="list">${rows.map(r => timed(r.m, esc(r.t), (k === "l_outline" ? "Students: " : "You say: ") + esc(r.d))).join("")}</ul><p class="after">Adds up to ${total(rows)} minutes.</p>`;
  function example() {
    if (!S.get("read.example")) setTimeout(() => S.set("read.example", 1), 8000);
    const demo = exTab[0] === "d", script = exTab.length > 1, k = exTab[0]; plainPage();
    const plan = () => FIELDS[k][1].map(([f, label, type, , ln, why]) => `<h2>${esc(label)}</h2>${type === "rows" ? outline(f, EX[f]) : type === "num" ? `<p>${esc(EX[f])} minutes</p>` : lines(EX[f])}<p class="scorewhy"><b>Line ${LINE[ln].id}, ${esc(LINE[ln].name.toLowerCase())}.</b> ${esc(why)}</p>`).join("");
    const speak = a => `<p>Read it aloud once with a timer. After that, close it and teach it in your own words. Nobody expects a script word for word.</p>${a.map(s => `<h2>${s.at} <span class="soft small">${s.mins} min</span></h2>${s.say.map(x => `<p class="say">${esc(x)}</p>`).join("")}${note(`<b>What to do.</b> ${esc(s.cue)}`)}<p class="scorewhy">${esc(s.why)} Lines ${s.lines.map(i => `${i} ${esc(LINE[i].name.toLowerCase())}`).join(", ")}.</p>`).join("")}${demo ? `<h2>Clean up <span class="soft small">5 min</span></h2><dl class="defs">${P.example.cleanup.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}`;
    const go = { l: ["ls", "Next: the lecture script"], ls: ["d", "Next: the demonstration plan"], d: ["ds", "Next: the demonstration script"] }[exTab];
    return page(`${back("#practical", "Practical")}<p class="eyebrow">Finished example</p><h1>${esc(EX.topic)}</h1><p class="intro">${esc(P.example.topicNote)}</p>
      ${seg("extab", k + (script ? "s" : ""), [["l" + (script ? "s" : ""), "Lecture"], ["d" + (script ? "s" : ""), "Demonstration"]], "Which part")}${seg("extab", exTab, [[k, "Written plan"], [k + "s", "What you say"]], "Plan or script")}
      ${script ? speak(demo ? P.example.demo : P.example.lecture) : plan()}
      <div class="btns">${go ? `<button class="btn main" data-do="extab" data-v="${go[0]}">${go[1]}</button>` : `<a class="btn main" href="#prac-build">Now build your own</a>`}</div>`);
  }
  const plainPage = () => window.App.plain();

  /* ---------- Builder ---------- */
  let tab = "l", scored = null, gone = null;
  const cur = () => { const ps = plans(); return ps.find(p => p.id === S.get("plancur")) || ps[0]; };
  function save(p, data) { S.set(p.id, { made: p.made, data }); }
  const nameOf = (p, i) => (p.data.topic || "").trim() || "Untitled plan " + (i + 1);
  function field([f, label, type, hint], d) {
    const v = d[f];
    if (type === "rows") {
      const [a, b, add] = ROWS[f], rs = v && v.length ? v : [{ m: "", t: "", d: "" }];
      return `<div id="box-${f}"><h2 style="margin-bottom:.1rem">${label}</h2><p class="hint">${hint}</p>${rs.map((r, i) => `<div class="rowbox"><div class="r1"><div><label for="${f}-${i}-m">Minutes</label><input id="${f}-${i}-m" inputmode="decimal" data-row="${f}" data-i="${i}" data-c="m" value="${esc(r.m)}"></div><div><label for="${f}-${i}-t">${a}</label><input id="${f}-${i}-t" data-row="${f}" data-i="${i}" data-c="t" value="${esc(r.t)}"></div></div><label for="${f}-${i}-d">${b}</label><textarea id="${f}-${i}-d" data-row="${f}" data-i="${i}" data-c="d">${esc(r.d)}</textarea><div class="links"><button class="btn text" data-do="rowup" data-f="${f}" data-n="${i}" ${i ? "" : "disabled"}>Move up</button><button class="btn text" data-do="rowdel" data-f="${f}" data-n="${i}">Remove</button></div></div>`).join("")}<button class="btn" data-do="rowadd" data-f="${f}">${add}</button><p class="after" style="margin-top:.6rem" id="sum-${f}">${total(rs)} minutes so far</p></div>`;
    }
    return `<label for="${f}">${label}</label><p class="hint" id="h-${f}">${hint}</p>${type === "area" ? `<textarea id="${f}" data-f="${f}" aria-describedby="h-${f}">${esc(v || "")}</textarea>` : `<input id="${f}" data-f="${f}" aria-describedby="h-${f}" ${type === "num" ? 'inputmode="numeric" class="short"' : ""} value="${esc(v || "")}">`}`;
  }
  const hazard = t => { const w = String(t || "").toLowerCase(), k = [["manicure", 0], ["pedicure", 1], ["electric", 6], ["e-file", 6], ["massage", 7], ["gel", 5], ["sculpt", 3], ["form", 3], ["acrylic", 4], ["overlay", 4], ["tip", 2], ["infection", 8], ["sanit", 8], ["disinfect", 8]].find(x => w.includes(x[0])); return k ? P.topics[k[1]] : null; };
  const hazHtml = t => { const h = hazard(t); return h ? `<b>Hazards to cover.</b> ${esc(h[1])}` : `Not sure what the hazards are? <a href="#prac-run">See the list by topic.</a>`; };
  function build() {
    const p = cur();
    if (!p) return page(`${back("#practical", "Practical")}<h1>Your plans</h1><p class="intro">Write both plans here in your own words. The score shows what's missing and which scored line it counts toward. Everything saves as you type.</p><button class="btn main" data-do="plannew">Start a plan</button><p class="after" style="margin-top:1rem">You can keep several plans, so practice on a few topics before you draw your real one. The score only checks that the parts are there. It isn't Prov's score.</p>`);
    const ps = plans(), d = p.data, r = scored === p.id ? SCORER.scorePlan(d, EX) : null;
    return page(`${back("#practical", "Practical")}<h1>Your plans</h1>
      <div class="pick"><select id="pick" aria-label="Choose a plan">${ps.map((x, i) => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(nameOf(x, i))}</option>`).join("")}</select></div>
      <div class="links"><button class="btn text" data-do="plannew">New plan</button><button class="btn text" data-do="plandel">Delete this plan</button>${gone ? `<button class="btn text" data-do="planundo">Undo delete</button>` : ""}</div>
      ${r ? report(r) : list([row({ act: "score", title: "Score my plans", sub: "See what's there and what's missing" })])}
      <label for="topic">Topic</label><p class="hint">Write it exactly as you were given it.</p><input id="topic" data-f="topic" value="${esc(d.topic || "")}"><p class="hint" id="haz" style="margin:.5rem 0 1.5rem">${hazHtml(d.topic)}</p>
      ${seg("btab", tab, [["l", "Lecture plan"], ["d", "Demonstration plan"]], "Which plan")}${FIELDS[tab][1].map(f => field(f, d)).join("")}
      <div class="btns" style="margin-top:2rem"><button class="btn main" data-do="score">Score my plans</button>${tab === "l" ? `<button class="btn" data-do="btab" data-v="d">Go to the demonstration plan</button>` : ""}</div>
      <h2>Print them</h2><p>Your plans must be typed and printed, three copies of each. Proofread them in Word before you email them.</p><div class="btns two"><button class="btn" data-do="word">Save for Word</button><button class="btn" data-do="copyplan">Copy as text</button></div>`);
  }
  const fix = i => `<li class="block fix"><span class="pts">${Math.floor(i.got)} of ${i.max}</span><b>${esc(i.name)}</b><p>${esc(i.msg)}</p><p class="fine">${esc(i.part)}. ${i.kind === "official" ? `Counts toward line ${i.line}, ${esc(LINE[i.line].name.toLowerCase())}.` : `Good practice for line ${i.line}. The bulletin doesn't spell this one out.`}</p><button data-do="jump" data-f="${i.field}" aria-label="Fix ${esc(i.name.toLowerCase())}, ${esc(i.part.toLowerCase())}">Fix this</button></li>`;
  function report(r) {
    const need = r.items.filter(i => i.state !== "ok").sort((a, b) => (b.max - b.got) - (a.max - a.got)), ok = r.items.filter(i => i.state === "ok"), more = need.slice(5);
    return `<section id="report" tabindex="-1"><h2>${r.empty ? "Nothing to score yet" : r.pct >= 95 && !r.flags.length ? "Every part is here" : r.pct >= 85 ? "Nearly complete" : r.pct >= 50 ? "About halfway there" : "Just started"}</h2><div class="score">${dial(r.pct, r.pct >= 95 && !r.flags.length, "")}<p>out of 100 for completeness</p></div>
      ${r.empty ? `<p>Start with the topic, two objectives and the blood exposure steps. Then score it again.</p>` : `${r.flags.length ? `<h3>Fix these first</h3>${r.flags.map(f => note(esc(f), "warn")).join("")}` : ""}
      ${need.length ? `<h3>What's missing, biggest first</h3><ul class="list">${need.slice(0, 5).map(fix).join("")}</ul>${more.length ? `<details><summary>Show ${more.length} more</summary><ul class="list">${more.map(fix).join("")}</ul></details>` : ""}` : ""}
      ${ok.length ? `<details><summary>${plural(ok.length, "part")} complete</summary><ul>${ok.map(i => `<li>${esc(i.name)}, ${esc(i.part.toLowerCase())}</li>`).join("")}</ul></details>` : ""}`}
      <p class="fine">This score checks that each part is there and looks usable. It can't tell whether your facts are right, and it can't hear you teach, which is most of what the examiner scores. Prov doesn't publish its points, so these are ours.</p></section>`;
  }
  const planText = (d, html) => ["l", "d"].map(k => {
    const [title, fs] = FIELDS[k], H = (t, b) => html ? `<h2>${esc(t)}</h2>${b}` : t.toUpperCase() + "\n" + b + "\n";
    return (html ? `<h1${k === "d" ? ' style="page-break-before:always"' : ""}>${title}: ${esc(d.topic || "")}</h1>` : `${title}: ${d.topic || ""}\n\n`) + fs.map(([f, label, type]) => type === "rows" ? H(label, html ? `<table border="1" cellspacing="0" cellpadding="6" width="100%"><tr><th>Minutes</th><th>${ROWS[f][0]}</th><th>${ROWS[f][1]}</th></tr>${(d[f] || []).map(r => `<tr><td>${esc(r.m)}</td><td>${esc(r.t)}</td><td>${esc(r.d)}</td></tr>`).join("")}</table>` : (d[f] || []).map((r, i) => `${i + 1}. (${r.m || "?"} min) ${r.t || ""}\n   ${ROWS[f][1]}: ${r.d || ""}`).join("\n")) : H(label, html ? lines(d[f]) : String(d[f] || ""))).join(html ? "" : "\n");
  }).join(html ? "" : "\n\n----------\n\n");
  async function word() {
    const d = cur().data, name = (d.topic || "lesson").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "lesson";
    const doc = `<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Lesson plans</title><style>body{font:12pt Calibri,Arial,sans-serif}h1{font-size:18pt}h2{font-size:13pt;margin:14pt 0 4pt}td,th{vertical-align:top;text-align:left}</style></head><body>${planText(d, true)}</body></html>`;
    try { await saveFile(name + "-plans.doc", "\ufeff" + doc, "application/msword"); toast("Saved. Open it in Word to print it."); } catch (e) { toast("The file couldn't be saved here. Use Copy as text."); }
  }
  const upd = fn => { const p = cur(), d = { ...p.data }; fn(d); save(p, d); }, rowsOf = (d, f) => (d[f] && d[f].length ? d[f] : [{ m: "", t: "", d: "" }]).map(r => ({ ...r }));

  /* ---------- Rehearsal ---------- */
  let T = S.get("timer.now", null), iv = 0; const CHECK = P.lines.filter(l => l.part !== "plan");
  const elapsed = () => T ? T.used + (T.on ? (Date.now() - T.from) / 1000 : 0) : 0;
  function rehearse() {
    S.set("timer.now", T); // the clock goes on if the app is closed in the middle
    if (T && !T.check && !P.stages[T.n]) T = null;
    if (T && T.check) return checkView();
    const log = S.keys("reh.").map(k => S.get(k)).sort((a, b) => b.at - a.at);
    if (!T) return page(`${back("#practical", "Practical")}<h1>Rehearse out loud</h1><p class="intro">Set up a table, print your plan and teach to an empty chair or someone at home. You can't have a phone or a watch on the day, so put this screen across the room.</p>
      <div class="btns"><button class="btn main" data-do="tstart" data-n="0">Start from the beginning</button></div>
      <h2>Or start at one part</h2><ul class="list">${P.stages.map((s, i) => `<li><button class="item" data-do="tstart" data-n="${i}"><span class="when">${s.min} min</span><span class="grow"><b>${esc(s.name)}</b></span></button></li>`).join("")}</ul>
      ${log.length ? `<h2>Your rehearsals</h2>${list(log.slice(0, 8).map(x => row({ title: `${new Date(x.at).toLocaleDateString()}, ${x.pct}% of delivery points`, sub: `${x.lect ? `Lecture ${x.lect} min. ` : ""}${x.demo ? `Demonstration ${x.demo} min. ` : ""}${x.low.length ? "Work on " + x.low.map(i => esc(LINE[i].name.toLowerCase())).join(", ") + "." : ""}` })))}` : ""}<button class="btn text" data-do="tcheck">Skip to the delivery check</button>`);
    const s = P.stages[T.n];
    foot(`<button class="btn" data-do="tpause">${T.on ? "Pause" : "Resume"}</button><button class="btn main" data-do="tnext">${T.n < P.stages.length - 1 ? "Next part" : "Finish"}</button>`);
    return page(`${task(`Part ${T.n + 1} of ${P.stages.length}`, "#practical", "Practical")}<h1>${esc(s.name)}</h1><p class="intro">${esc(s.note)}</p><div class="clockface" id="face"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="57"/><circle class="v" id="sweep" cx="60" cy="60" r="57" pathLength="100" stroke-dasharray="100 100"/></svg><div class="clock" id="clock" role="timer"></div></div><p id="cue" class="cue" aria-live="polite"></p><button class="btn text" style="margin:0 auto" data-do="tstop">Stop the rehearsal</button>`);
  }
  function paint() {
    const c = $("#clock"); if (!c || !T) return clearInterval(iv); const s = P.stages[T.n], e = elapsed(), left = Math.round(s.min * 60 - e), a = Math.abs(left), warn = s.warn && left <= s.warn * 60 && left > 0;
    c.textContent = (left < 0 ? "+" : "") + Math.floor(a / 60) + ":" + String(a % 60).padStart(2, "0"); const red = left <= 0 || !!warn; c.classList.toggle("warn", red); $("#face").classList.toggle("warnring", red); $("#sweep").setAttribute("stroke-dasharray", `${left <= 0 ? 100 : Math.max(.01, left / (s.min * 60) * 100).toFixed(2)} 100`);
    const cue = left <= 0 ? "Time's up. On the day, this is where you'd be stopped." : warn ? `${s.warn} minute warning.` : s.floor && e < s.floor * 60 ? `Keep teaching. You need at least ${s.floor} minutes.` : s.floor ? `You're past ${s.floor} minutes. Sum up, then say "I'm finished."` : ""; if ($("#cue").textContent !== cue) $("#cue").textContent = cue;
  }
  let marks = S.get("timer.marks", {});
  const checkView = () => page(`${back("#practical", "Practical")}<h1>How was the delivery?</h1><p class="intro">The app can't hear you, so mark this yourself or ask whoever watched. It's easier if you record a rehearsal on your phone and mark it while you watch.</p>${CHECK.map(l => `<div role="group" aria-label="${esc(l.name)}"><h3>${esc(l.name)}</h3><p class="hint">${esc(l.detail)}</p><div class="seg">${[["2", "Yes"], ["1", "Partly"], ["0", "No"]].map(([v, t]) => `<button data-do="tmark" data-id="${l.id}" data-v="${v}" aria-pressed="${marks[l.id] === v}"><span>${t}</span></button>`).join("")}</div></div>`).join("")}<div class="btns"><button class="btn main" data-do="tsave">Save this rehearsal</button><button class="btn text" data-do="tstop">Leave without saving</button></div>`);
  const go = n => { T = { ...(T || { times: {} }), n, used: 0, on: true, from: Date.now(), check: false }; }, bank = () => { if (T && P.stages[T.n]) T.times[P.stages[T.n].id] = elapsed(); };

  /* ---------- Day-of list and questions ---------- */
  const dayList = () => [
    ["A week before", "Draft both plans, score them, and fix what is missing"], ["A week before", "Send Prov your questions"], ["A week before", "Rehearse the lecture and demonstration aloud, at least three times"],
    ["At least a day before", "Email both plans to Prov, at the address in section 5.7 of its bulletin"], ["At least a day before", "Print three copies of the lecture plan and three of the demonstration plan"], ["At least a day before", "Check the ID, arrival time and address in your confirmation"],
    ["In the kit", "A kit that closes, clean inside"], ["In the kit", "Three containers labeled to be disinfected, soiled linens and trash"], ["In the kit", "EPA-registered disinfectant wipes, in the maker's package. No sprays"], ["In the kit", "Hand sanitizer with the maker's label"], ["In the kit", "First aid kit: cotton, bandages, gloves"], ["In the kit", "Extra disposable gloves and paper towels"], ["In the kit", "Every tool and product on your supply list, cleaned and labeled"], ["In the kit", "Teaching aids: posters, models, cards. Nothing electronic"], ["In the kit", "Clean towels"],
    ["Leave at home or in the car", "Phone, any kind of watch, tablet and laptop"], ["Leave at home or in the car", "Handwritten notes and labels that number your steps"]];
  function day() { const c = S.get("day", {}), g = {}; dayList().forEach(([h, t], i) => (g[h] = g[h] || []).push(`<li><label class="check"><input type="checkbox" data-day="${i}" ${c[i] ? "checked" : ""}><span>${esc(t)}</span></label></li>`)); return page(`${back("#practical", "Practical")}<h1>Pack and check</h1>${Object.entries(g).map(([h, a]) => `<h2>${h}</h2><ul class="list">${a.join("")}</ul>`).join("")}<button class="btn text" data-do="dayclear">Clear the ticks</button><details><summary>Where this comes from</summary>${src(["nicp", "prov", "coach"])}</details>`); }
  const ask = () => page(`${back("#practical", "Practical")}<h1>Questions for Prov</h1><p class="intro">The bulletin doesn't settle these, so email Prov before you go. Its contact details are on its North Carolina page.</p><ol class="points">${P.ask.map(a => `<li>${esc(a)}</li>`).join("")}</ol><div class="btns"><button class="btn main" data-do="copyask">Copy the questions</button><a class="btn" href="${esc(SOURCES.provpg.url)}" target="_blank" rel="noopener noreferrer">Open Prov's page</a></div>`);

  Object.assign(VIEWS, { practical: hub, "prac-run": runDay, "prac-example": example, "prac-build": build, "prac-rehearse": rehearse, "prac-day": day, "prac-ask": ask });
  Object.assign(DO, {
    extab: b => { exTab = b.dataset.v; render(); window.scrollTo(0, 0); }, btab: b => { tab = b.dataset.v; render(); $(".seg").scrollIntoView({ block: "start" }); },
    plannew: () => { const id = "plan." + Date.now().toString(36); S.set(id, { made: Date.now(), data: {} }); S.set("plancur", id); scored = null; tab = "l"; render(); $("#topic").focus(); },
    plandel: () => { const p = cur(); gone = { id: p.id, v: { made: p.made, data: p.data } }; S.remove(p.id); scored = null; const n = plans()[0]; if (n) S.set("plancur", n.id); render(); toast(n ? "Plan deleted. You can undo it." : "Plan deleted."); },
    planundo: () => { S.set(gone.id, gone.v); S.set("plancur", gone.id); gone = null; render(); toast("Your plan is back."); },
    rowadd: b => { const f = b.dataset.f; upd(d => { d[f] = [...rowsOf(d, f), { m: "", t: "", d: "" }]; }); render(); const n = cur().data[f].length - 1; $(`#${f}-${n}-m`).focus(); },
    rowdel: b => { const f = b.dataset.f, n = +b.dataset.n; upd(d => { d[f] = rowsOf(d, f).filter((r, i) => i !== n); }); render(); }, rowup: b => { const f = b.dataset.f, n = +b.dataset.n; upd(d => { const a = rowsOf(d, f); [a[n - 1], a[n]] = [a[n], a[n - 1]]; d[f] = a; }); render(); },
    score: () => { scored = cur().id; render(); const r = $("#report"); r.scrollIntoView({ block: "start" }); r.focus({ preventScroll: true }); },
    jump: b => { const f = b.dataset.f; if (f !== "topic") tab = f[0]; render(); const el = $("#" + f) || $("#box-" + f); el.scrollIntoView({ block: "center" }); (el.matches("input,textarea") ? el : el.querySelector("input")).focus({ preventScroll: true }); },
    copyplan: () => copy(planText(cur().data), "Both plans copied."), word, copyask: () => copy(P.ask.map((a, i) => i + 1 + ". " + a).join("\n"), "Questions copied."),
    tstart: b => { T = null; marks = {}; S.set("timer.marks", {}); go(+b.dataset.n); render(); }, tpause: () => { if (T.on) { T.used = elapsed(); T.on = false; } else { T.on = true; T.from = Date.now(); } render(); },
    tnext: () => { bank(); if (T.n < P.stages.length - 1) go(T.n + 1); else T.check = true; render(); window.scrollTo(0, 0); }, tstop: () => { T = null; marks = {}; S.set("timer.marks", {}); render(); window.scrollTo(0, 0); }, tcheck: () => { T = { times: {}, check: true }; render(); window.scrollTo(0, 0); },
    tmark: b => { marks = { ...marks, [b.dataset.id]: b.dataset.v }; S.set("timer.marks", marks); const y = window.scrollY; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); window.scrollTo(0, y); },
    tsave: () => { const k = Object.keys(marks); if (k.length < CHECK.length) return toast(`${CHECK.length - k.length} left to mark.`); const m = s => s ? Math.round(s / 60) : 0, at = Date.now(); S.set("reh." + at, { at, pct: Math.round(k.reduce((n, i) => n + +marks[i], 0) / (CHECK.length * 2) * 100), low: k.filter(i => marks[i] !== "2"), lect: m(T.times.lect), demo: m(T.times.demo) }); T = null; marks = {}; S.set("timer.marks", {}); render(); window.scrollTo(0, 0); toast("Rehearsal saved."); },
    dayclear: () => { S.set("day", {}); render(); }
  });
  document.addEventListener("input", e => {
    const el = e.target, f = el.dataset && el.dataset.f; if (!cur() || !el.dataset) return;
    if (f) { upd(d => { d[f] = el.value; }); if (f === "topic") { $("#haz").innerHTML = hazHtml(el.value); const o = $("#pick").selectedOptions[0]; if (o) o.textContent = el.value.trim() || "Untitled plan"; } }
    else if (el.dataset.row) { const k = el.dataset.row; upd(d => { const a = rowsOf(d, k); a[+el.dataset.i][el.dataset.c] = el.value; d[k] = a; }); $("#sum-" + k).textContent = total(cur().data[k]) + " minutes so far"; }
  });
  document.addEventListener("change", e => { if (e.target.id === "pick") { S.set("plancur", e.target.value); scored = null; render(); } if (e.target.dataset && e.target.dataset.day) { const c = { ...S.get("day", {}) }; c[e.target.dataset.day] = e.target.checked ? 1 : 0; S.set("day", c); } });
  window.App.after.push(h => { clearInterval(iv); if (h === "prac-rehearse" && T && !T.check) { paint(); iv = setInterval(paint, 500); } });
})();
