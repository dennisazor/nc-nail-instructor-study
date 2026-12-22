// The practical: how it runs, the worked example, the plan builder and scorer, the rehearsal timer and day-of list.
(function () {
  const { esc, page, back, src, toast, copy, render, VIEWS, DO, $, plural } = window.App, S = window.Store, P = window.PRACTICAL, EX = P.example.plan, LINE = {};
  P.lines.forEach(l => LINE[l.id] = l);
  // [field, label, type, what to write, scored line, why it earns points]
  const FIELDS = {
    l: ["Lecture plan", [
      ["l_course", "Course and class", "text", "Name the course and who the students are.", "1.1", "It tells the examiner who you are teaching, so the level makes sense."],
      ["l_time", "Minutes for the lecture", "num", "Between 15 and 20.", "1.1", "Eighteen leaves room on both sides. Under 15 and you have not met the minimum."],
      ["l_prior", "What students did before this", "area", "What they have already read, practiced or passed.", "1.1", "It shows the lesson fits into a course and does not stand alone."],
      ["l_obj", "Objectives", "area", "One on each line. Start with what the student will do: list, explain, name, demonstrate.", "1.1", "Each one starts with an action you could check off, and says how well."],
      ["l_why", "Why it matters", "area", "Two or three sentences. Safety, clients, the licensing exam, income.", "1.1", "It answers the question every student has: what is in this for me?"],
      ["l_refs", "References", "area", "One on each line. Use the current edition of a book and the rules you followed.", "1.2", "Sources show that the content is correct and current."],
      ["l_aids", "Teaching aids", "area", "One on each line. Posters, models, charts, real tools. Nothing electronic.", "1.3", "Every aid is named, and every one is used in the script."],
      ["l_safety", "Safety for this topic", "area", "One on each line. Think about what could hurt someone in this exact service.", "1.2", "These are the hazards of this service, not a general list."],
      ["l_blood", "Blood exposure procedure", "area", "Every step, in order, one on each line. This is required in the lecture plan.", "2.4", "The bulletin requires it here. It follows NIC's order, step by step."],
      ["l_outline", "Outline", "rows", "Your lecture in order. Give each part its minutes. They should add up to 15 to 20.", "1.2", "The minutes add up, and almost every part has students doing something."],
      ["l_ask", "Questions you will ask", "area", "One on each line. Start with why, how or what.", "2.7", "Open questions get answers longer than yes, and each checks one objective."],
      ["l_sum", "Summary", "area", "The main points again, in two or three sentences.", "1.4", "It repeats the objectives, so students hear them a last time."],
      ["l_assess", "How you will check learning", "area", "A quiz, exit ticket or checklist, and the score that passes.", "1.4", "It names the tool and the passing score."],
      ["l_assign", "Follow-up assignment", "area", "One clear task before the next class.", "1.4", "It leads into the demonstration."]]],
    d: ["Demonstration plan", [
      ["d_course", "Course and class", "text", "Name the course and who the students are.", "1.1", "This plan has to stand on its own."],
      ["d_time", "Minutes for the demonstration", "num", "Between 25 and 30.", "1.1", "Twenty-eight leaves time to finish before you are stopped."],
      ["d_prior", "What students did before this", "area", "What they have already read, practiced or passed.", "1.1", "It connects to your own lecture."],
      ["d_obj", "Objectives", "area", "One on each line. This time the actions are skills: perform, demonstrate, place.", "1.1", "Hands-on objectives for a hands-on lesson."],
      ["d_why", "Why it matters", "area", "Two or three sentences, not the same ones as the lecture.", "1.1", "It gives reasons for the skill, not only the facts."],
      ["d_refs", "References", "area", "One on each line.", "1.2", "The same kind of sources, listed again on this plan."],
      ["d_supplies", "Supplies", "area", "One on each line. Include the three labeled containers, wipes, sanitizer, first aid kit, gloves, towels and a kit that closes.", "3.1", "Everything the bulletin asks for is here, and so is every tool in the steps."],
      ["d_see", "How everyone will see", "area", "Where students stand, and how you make small movements visible.", "3.4", "The examiner has to see your hands too."],
      ["d_safety", "Safety while you work", "area", "One on each line.", "3.3", "Each point is something you will really do in front of them."],
      ["d_steps", "Steps", "rows", "Each step, its minutes and the reason you will give. Include acting out blood exposure. Aim for 25 to 30 minutes.", "3.3", "Every step has a reason, so your mouth keeps moving while your hands do."],
      ["d_ask", "Questions you will ask", "area", "One on each line. Start with why, how or what.", "3.6", "You can ask these while your hands are busy."],
      ["d_sum", "Summary", "area", "The steps again, in two or three sentences.", "1.4", "It repeats the order, which is what students forget first."],
      ["d_assess", "How you will check learning", "area", "Usually a return demonstration scored with a checklist.", "1.4", "A skill objective needs a skill test."],
      ["d_assign", "Follow-up assignment", "area", "Practice they can do before the next class.", "1.4", "It is specific, and easy to check."],
      ["d_clean", "Clean up", "area", "What goes in to be disinfected, in soiled linens and in the trash, and how you clean the table.", "3.8", "Every item has a place before the day comes."]]]
  };
  const ROWS = { l_outline: ["What you teach", "What students do", "Add a part"], d_steps: ["Step", "The reason you will give", "Add a step"] };
  const total = a => (a || []).reduce((n, r) => n + (parseFloat(r.m) || 0), 0), list = t => { const a = String(t || "").split("\n").filter(Boolean); return a.length > 1 ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p>${esc(a[0] || "")}</p>`; };
  const seg = (name, now, opts) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-do="${name}" data-v="${v}" aria-pressed="${now === v}">${t}</button>`).join("")}</div>`;
  const read = () => S.keys("read."), plans = () => S.keys("plan.").map(k => ({ id: k, ...S.get(k) })).sort((a, b) => a.made - b.made);

  /* ---------- Hub ---------- */
  function hub() {
    const ps = plans(), best = ps.map(p => ({ p, s: SCORER.scorePlan(p.data, EX) })).sort((a, b) => b.s.pct - a.s.pct)[0], rh = S.keys("reh.").length, ck = S.get("day", {}), all = dayList().length, on = dayList().filter((x, i) => ck[i]).length;
    const item = (h, n, d, tag) => `<li><a class="item" href="#${h}"><span class="grow"><b>${n}</b>${d}</span><span class="tag">${tag || ""}</span></a></li>`;
    return page(`<h1>The practical</h1><p>You teach one topic two ways: a lecture, then a demonstration. You write both plans yourself. Work through these in order.</p>
      <ol class="list">${item("prac-run", "1. How the day runs", "Timing, the 21 scored lines, and what is not allowed.", S.get("read.run") ? "Read" : "")}
      ${item("prac-example", "2. Study a finished example", "Two complete plans and the full scripts, with notes on why each part earns points.", S.get("read.example") ? "Read" : "")}
      ${item("prac-build", "3. Build and score your own", "Fill it in, and see what is missing and why.", best ? best.s.pct + "%" : "")}
      ${item("prac-rehearse", "4. Rehearse with the timer", "Every stage, timed like the real thing, then a check on your delivery.", rh ? plural(rh, "time") : "")}
      ${item("prac-day", "5. Pack and check", "What to bring, and what to leave at home.", on ? `${on} of ${all}` : "")}
      ${item("prac-ask", "6. Ask Prov before you go", "Eight things the bulletin leaves open.")}</ol>
      <div class="panel pink"><h2>Do not draw your topic yet</h2><p>Prov lets you select a topic only once. Learn the format first, practice on two or three topics, and draw yours when you are ready to write.</p></div>`);
  }
  function runDay() {
    if (!S.get("read.run")) setTimeout(() => S.set("read.run", 1), 4000);
    const part = { plan: "Your written plans", lecture: "The lecture", demo: "The demonstration" };
    return page(`${back("#practical", "The practical")}<h1>How the day runs</h1><p>90 minutes in all. You are told when each part starts.</p>
      <ul class="steps">${P.stages.map(s => `<li><span class="m">${s.min} min</span><span><b>${esc(s.name)}</b><br>${esc(s.note)}</span></li>`).join("")}</ul>
      <h2>What you must do</h2><ul>${P.must.map(m => `<li>${esc(m[0])}</li>`).join("")}</ul><h2>What is not allowed</h2><ul>${P.never.map(m => `<li>${esc(m[0])}</li>`).join("")}</ul>
      <h2>The 21 lines you are scored on</h2><p>The names are NIC's. The detail under each comes partly from an older NIC bulletin that is no longer in use, so treat it as coaching.</p>
      ${Object.entries(part).map(([k, n]) => `<h3>${n}</h3>${P.lines.filter(l => l.part === k).map(l => `<details><summary>${l.id} ${esc(l.name)}</summary><p>${esc(l.detail)}</p><p><b>Tip:</b> ${esc(l.tip)}</p></details>`).join("")}`).join("")}
      <h2>Hazards by topic</h2><p>Whatever you draw, your plans need the hazards of that exact service. We do not know the official topic list. These are the nail services NIC tests.</p><dl>${P.topics.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>
      <h2>What people report</h2><p>An exam coach says you teach an imaginary class while one examiner watches, that you may look at your plan while you teach, and that nerves make people talk too fast and finish early. This is one person's account, not a rule. <a href="${esc(SOURCES.cosmot.url)}" target="_blank" rel="noopener noreferrer">Read it</a></p>
      <a class="btn main" href="#prac-example">Next: the finished example</a><details style="margin-top:20px"><summary>Where this comes from</summary>${src(["nicp", "prov", "old", "cosmot"])}</details>`);
  }

  /* ---------- Worked example ---------- */
  let exTab = "l";
  const outline = (k, rows) => `<ul class="steps">${rows.map(r => `<li><span class="m">${esc(r.m)} min</span><span><b>${esc(r.t)}</b><br>${k === "l_outline" ? "Students: " : "You say: "}${esc(r.d)}</span></li>`).join("")}</ul><p class="small soft">Adds up to ${total(rows)} minutes.</p>`;
  function example() {
    if (!S.get("read.example")) setTimeout(() => S.set("read.example", 1), 8000);
    const plan = k => FIELDS[k][1].map(([f, label, type, , line, why]) => `<h3>${esc(label)}</h3>${type === "rows" ? outline(f, EX[f]) : type === "num" ? `<p>${esc(EX[f])} minutes</p>` : list(EX[f])}<div class="panel small"><p><b>Why it earns points</b> (${LINE[line].id} ${esc(LINE[line].name)}): ${esc(why)}</p></div>`).join("");
    const script = (a, part) => `<p>Read it aloud once with a timer. Then close it and teach it in your own words. Nobody expects a script word for word.</p>${a.map(s => `<h2>${s.at} <span class="soft small">(${s.mins} min)</span></h2>${s.say.map(x => `<p class="say">${esc(x)}</p>`).join("")}<div class="panel small"><p><b>What to do:</b> ${esc(s.cue)}</p><p><b>Why it earns points:</b> ${esc(s.why)}</p><p class="soft">Lines ${s.lines.map(i => `${i} ${esc(LINE[i].name)}`).join(", ")}</p></div>`).join("")}${part === "d" ? `<h2>Clean up, 5 minutes</h2><dl>${P.example.cleanup.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>` : ""}`;
    return page(`${back("#practical", "The practical")}<h1>${esc(EX.topic)}, start to finish</h1><div class="panel pink"><p>${esc(P.example.topicNote)}</p></div>
      ${seg("extab", exTab, [["l", "Lecture plan"], ["d", "Demo plan"], ["ls", "Lecture script"], ["ds", "Demo script"]])}
      ${exTab === "l" || exTab === "d" ? plan(exTab) : exTab === "ls" ? script(P.example.lecture, "l") : script(P.example.demo, "d")}
      <div class="row">${{ l: `<button class="btn main" data-do="extab" data-v="d">Next: the demo plan</button>`, d: `<button class="btn main" data-do="extab" data-v="ls">Next: the lecture script</button>`, ls: `<button class="btn main" data-do="extab" data-v="ds">Next: the demo script</button>`, ds: `<a class="btn main" href="#prac-build">Now build your own</a>` }[exTab]}</div>`);
  }

  /* ---------- Builder ---------- */
  let tab = "l", scored = null, gone = null;
  const cur = () => { const ps = plans(); return ps.find(p => p.id === S.get("plancur")) || ps[0]; };
  function save(p, data) { S.set(p.id, { made: p.made, data }); }
  const nameOf = (p, i) => (p.data.topic || "").trim() || "Untitled plan " + (i + 1);
  function field([f, label, type, hint], d) {
    const v = d[f];
    if (type === "rows") {
      const [a, b, add] = ROWS[f], rs = v && v.length ? v : [{ m: "", t: "", d: "" }];
      return `<div id="box-${f}"><h2 style="margin-bottom:4px">${label}</h2><p class="hint">${hint}</p>${rs.map((r, i) => `<div class="rowbox"><div class="r1"><div><label for="${f}-${i}-m">Minutes</label><input id="${f}-${i}-m" inputmode="decimal" data-row="${f}" data-i="${i}" data-c="m" value="${esc(r.m)}"></div><div><label for="${f}-${i}-t">${a}</label><input id="${f}-${i}-t" data-row="${f}" data-i="${i}" data-c="t" value="${esc(r.t)}"></div></div><label for="${f}-${i}-d">${b}</label><textarea id="${f}-${i}-d" data-row="${f}" data-i="${i}" data-c="d">${esc(r.d)}</textarea><div class="row" style="margin:8px 0 0"><button class="btn quiet" data-do="rowup" data-f="${f}" data-n="${i}" ${i ? "" : "disabled"}>Move up</button><button class="btn quiet" data-do="rowdel" data-f="${f}" data-n="${i}">Remove</button></div></div>`).join("")}<div class="row"><button data-do="rowadd" data-f="${f}">${add}</button><b id="sum-${f}">${total(rs)} minutes so far</b></div></div>`;
    }
    return `<label for="${f}">${label}</label><p class="hint" id="h-${f}">${hint}</p>${type === "area" ? `<textarea id="${f}" data-f="${f}" aria-describedby="h-${f}">${esc(v || "")}</textarea>` : `<input id="${f}" data-f="${f}" aria-describedby="h-${f}" ${type === "num" ? 'inputmode="numeric" style="max-width:120px"' : ""} value="${esc(v || "")}">`}`;
  }
  const hazard = t => { const w = String(t || "").toLowerCase(), k = [["manicure", 0], ["pedicure", 1], ["electric", 6], ["e-file", 6], ["massage", 7], ["gel", 5], ["sculpt", 3], ["form", 3], ["acrylic", 4], ["overlay", 4], ["tip", 2], ["infection", 8], ["sanit", 8], ["disinfect", 8]].find(x => w.includes(x[0])); return k ? P.topics[k[1]] : null; };
  const hazHtml = t => { const h = hazard(t); return h ? `<b>Hazards to cover:</b> ${esc(h[1])}` : `Not sure what the hazards are? <a href="#prac-run">See the list by topic.</a>`; };
  function build() {
    const p = cur();
    if (!p) return page(`${back("#practical", "The practical")}<h1>Build and score your own</h1><p>Fill in both plans here, in your own words. You get a completeness score that says what is missing and why it matters. It saves as you type.</p><p>You can keep several plans, so practice on a few topics before you draw your real one.</p><button class="btn main" data-do="plannew">Start a plan</button><p class="soft small" style="margin-top:20px">The score checks that the parts are there. It cannot tell how well you teach, and it is not Prov's score.</p>`);
    const ps = plans(), d = p.data, r = scored === p.id ? SCORER.scorePlan(d, EX) : null;
    return page(`${back("#practical", "The practical")}<h1>Build and score your own</h1>
      <label for="pick" style="margin-top:0">Your plans</label><select id="pick">${ps.map((x, i) => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${esc(nameOf(x, i))}</option>`).join("")}</select>
      <div class="row"><button class="btn quiet" data-do="plannew">New plan</button><button class="btn quiet" data-do="plandel">Delete this plan</button>${gone ? `<button class="btn quiet" data-do="planundo">Undo delete</button>` : ""}</div>
      ${r ? report(r) : ""}
      <label for="topic">Topic</label><p class="hint">Write it exactly as you were given it.</p><input id="topic" data-f="topic" value="${esc(d.topic || "")}"><p class="hint" id="haz" style="margin-top:8px">${hazHtml(d.topic)}</p>
      ${seg("btab", tab, [["l", "Lecture plan"], ["d", "Demonstration plan"]])}${FIELDS[tab][1].map(f => field(f, d)).join("")}
      <div class="row" style="margin-top:28px">${tab === "l" ? `<button data-do="btab" data-v="d">Go to the demonstration plan</button>` : ""}<button class="btn main" data-do="score">Score my plans</button></div>
      <h2>Take it with you</h2><p>Your plans must be typed and printed, three copies of each. Proofread them in Word before you email them.</p><div class="row"><button data-do="word">Save as a Word file</button><button data-do="copyplan">Copy as text</button></div>`);
  }
  function report(r) {
    const need = r.items.filter(i => i.state !== "ok").sort((a, b) => (b.max - b.got) - (a.max - a.got)), ok = r.items.filter(i => i.state === "ok"), first = r.empty;
    return `<section id="report" tabindex="-1" class="panel"><h2>${first ? "Nothing to score yet" : r.pct >= 95 && !r.flags.length ? "This plan is complete" : r.pct >= 85 ? "Nearly complete" : r.pct >= 50 ? "A good start, with gaps" : "Just getting going"}</h2><div class="score"><span class="big">${r.pct}</span><span>out of 100 for completeness</span></div>
      ${first ? `<p>Start with three things: the topic, two objectives, and the blood exposure steps. Then score it again.</p>` : `${r.flags.length ? `<div class="flags"><b>Fix these first</b><ul>${r.flags.map(f => `<li>${esc(f)}</li>`).join("")}</ul></div>` : ""}
      ${need.length ? `<h3>What is missing, biggest first</h3><ul class="need">${need.map(i => `<li><span class="pts">${i.got} of ${i.max}</span><b>${esc(i.name)}</b><p>${esc(i.msg)}</p><p class="small soft">${esc(i.part)}. ${i.kind === "official" ? `Counts toward scored line ${i.line}, ${esc(LINE[i.line].name.toLowerCase())}.` : `Good practice for line ${i.line}. The bulletin does not spell this one out.`}</p><button class="btn quiet" style="min-height:44px;padding-left:0" data-do="jump" data-f="${i.field}">Go fix it</button></li>`).join("")}</ul>` : ""}
      ${ok.length ? `<details><summary>${plural(ok.length, "part")} complete</summary><ul>${ok.map(i => `<li>${esc(i.name)} (${esc(i.part.toLowerCase())})</li>`).join("")}</ul></details>` : ""}`}
      <h3>What this score cannot tell you</h3><p>It checks that the parts are there and look usable. It does not check that your facts are right, and it cannot hear your voice, your eye contact or how you hold a class. Most of the exam is scored on that, so rehearse out loud. Prov does not publish its points, so these are ours.</p></section>`;
  }
  const planText = (d, html) => ["l", "d"].map(k => {
    const [title, fs] = FIELDS[k], H = (t, b) => html ? `<h2>${esc(t)}</h2>${b}` : t.toUpperCase() + "\n" + b + "\n";
    return (html ? `<h1${k === "d" ? ' style="page-break-before:always"' : ""}>${title}: ${esc(d.topic || "")}</h1>` : `${title}: ${d.topic || ""}\n\n`) + fs.map(([f, label, type]) => type === "rows" ? H(label, html ? `<table border="1" cellspacing="0" cellpadding="6" width="100%"><tr><th>Minutes</th><th>${ROWS[f][0]}</th><th>${ROWS[f][1]}</th></tr>${(d[f] || []).map(r => `<tr><td>${esc(r.m)}</td><td>${esc(r.t)}</td><td>${esc(r.d)}</td></tr>`).join("")}</table>` : (d[f] || []).map((r, i) => `${i + 1}. (${r.m || "?"} min) ${r.t || ""}\n   ${ROWS[f][1]}: ${r.d || ""}`).join("\n")) : H(label, html ? list(d[f]) : String(d[f] || ""))).join(html ? "" : "\n");
  }).join(html ? "" : "\n\n----------\n\n");
  async function word() {
    const d = cur().data, name = (d.topic || "lesson").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "lesson";
    const doc = `<html xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Lesson plans</title><style>body{font:12pt Calibri,Arial,sans-serif}h1{font-size:18pt}h2{font-size:13pt;margin:14pt 0 4pt}td,th{vertical-align:top;text-align:left}</style></head><body>${planText(d, true)}</body></html>`;
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null;
      if (dl) { await dl.save({ filename: name + "-plans.doc", data: new Blob([doc], { type: "application/msword" }) }); toast("Saved. Open it in Word to print."); return; }
      if (window.claude && window.claude.use) throw new Error("no downloads");
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + doc], { type: "application/msword" })); a.download = name + "-plans.doc"; document.body.append(a); a.click(); a.remove(); toast("Saved. Open it in Word to print.");
    } catch (e) { toast("The file could not be saved here. Use Copy as text."); }
  }
  const upd = fn => { const p = cur(), d = { ...p.data }; fn(d); save(p, d); }, rowsOf = (d, f) => (d[f] && d[f].length ? d[f] : [{ m: "", t: "", d: "" }]).map(r => ({ ...r }));

  /* ---------- Rehearsal ---------- */
  let T = null, iv = 0; const CHECK = P.lines.filter(l => l.part !== "plan");
  const elapsed = () => T ? T.used + (T.on ? (Date.now() - T.from) / 1000 : 0) : 0;
  function rehearse() {
    if (T && T.check) return checkView();
    const log = S.keys("reh.").map(k => S.get(k)).sort((a, b) => b.at - a.at);
    if (!T) return page(`${back("#practical", "The practical")}<h1>Rehearse out loud</h1><p>Set up a table, print your plan, and teach to an empty chair or a family member. Watches and phones are not allowed on the day, so put this screen across the room and get used to a clock you do not control.</p>
      <ul class="steps">${P.stages.map((s, i) => `<li><span class="m">${s.min} min</span><span class="grow" style="flex:1"><b>${esc(s.name)}</b><br>${esc(s.note)}</span><button data-do="tstart" data-n="${i}" aria-label="Start from ${esc(s.name)}">Start</button></li>`).join("")}</ul>
      ${log.length ? `<h2>Your rehearsals</h2><ul class="cmp">${log.slice(0, 8).map(x => `<li><b>${new Date(x.at).toLocaleDateString()}: ${x.pct}% of delivery points</b>${x.lect ? `Lecture ${x.lect} min. ` : ""}${x.demo ? `Demonstration ${x.demo} min. ` : ""}${x.low.length ? "Work on: " + x.low.map(i => LINE[i].name.toLowerCase()).join(", ") + "." : ""}</li>`).join("")}</ul>` : ""}<p style="margin-top:16px"><button data-do="tcheck">Skip to the delivery check</button></p>`);
    const s = P.stages[T.n];
    return page(`<h1>${esc(s.name)}</h1><p>${esc(s.note)}</p><div class="clock" id="clock" role="timer"></div><p id="cue" class="lead" aria-live="polite"></p><div class="row"><button class="btn main" data-do="tpause">${T.on ? "Pause" : "Go on"}</button><button data-do="tnext">${T.n < P.stages.length - 1 ? "I'm finished, next part" : "I'm finished"}</button><button class="btn quiet" data-do="tstop">Stop</button></div>`);
  }
  function paint() {
    const c = $("#clock"); if (!c || !T) return clearInterval(iv); const s = P.stages[T.n], e = elapsed(), left = Math.round(s.min * 60 - e), a = Math.abs(left), warn = s.warn && left <= s.warn * 60 && left > 0;
    c.textContent = (left < 0 ? "+" : "") + Math.floor(a / 60) + ":" + String(a % 60).padStart(2, "0"); c.classList.toggle("warn", left <= 0 || !!warn);
    const cue = left <= 0 ? "Time. On the day you are stopped here." : warn ? `${s.warn} minute warning.` : s.floor && e < s.floor * 60 ? `Keep teaching. You need at least ${s.floor} minutes.` : s.floor ? `You are past ${s.floor} minutes. Close well, then say "I'm finished."` : ""; if ($("#cue").textContent !== cue) $("#cue").textContent = cue;
  }
  let marks = {};
  const checkView = () => page(`<h1>How was the delivery?</h1><p>No app can hear this for you. Be honest, or ask whoever watched. Better still, record a rehearsal on your phone and mark this while you watch.</p>${CHECK.map(l => `<div role="group" aria-label="${esc(l.name)}"><h3>${esc(l.name)}</h3><p class="hint">${esc(l.detail)}</p><div class="seg">${[["2", "Yes"], ["1", "Partly"], ["0", "No"]].map(([v, t]) => `<button data-do="tmark" data-id="${l.id}" data-v="${v}" aria-pressed="${marks[l.id] === v}">${t}</button>`).join("")}</div></div>`).join("")}<div class="row"><button class="btn main" data-do="tsave">Save this rehearsal</button><button class="btn quiet" data-do="tstop">Leave without saving</button></div>`);
  const go = n => { T = { ...(T || { times: {} }), n, used: 0, on: true, from: Date.now(), check: false }; }, bank = () => { if (T && P.stages[T.n]) T.times[P.stages[T.n].id] = elapsed(); };

  /* ---------- Day-of list and questions ---------- */
  const dayList = () => [
    ["A week before", "Draft both plans, score them, and fix what is missing"], ["A week before", "Send Prov your questions"], ["A week before", "Rehearse the lecture and demonstration aloud, at least three times"],
    ["At least a day before", "Email both plans to Prov, at the address in section 5.7 of its bulletin"], ["At least a day before", "Print three copies of the lecture plan and three of the demonstration plan"], ["At least a day before", "Check the ID, arrival time and address in your confirmation"],
    ["In the kit", "A kit that closes, clean inside"], ["In the kit", "Three containers labeled to be disinfected, soiled linens and trash"], ["In the kit", "EPA-registered disinfectant wipes, in the maker's package. No sprays"], ["In the kit", "Hand sanitizer with the maker's label"], ["In the kit", "First aid kit: cotton, bandages, gloves"], ["In the kit", "Extra disposable gloves and paper towels"], ["In the kit", "Every tool and product on your supply list, cleaned and labeled"], ["In the kit", "Teaching aids: posters, models, cards. Nothing electronic"], ["In the kit", "Clean towels"],
    ["Leave at home or in the car", "Phone, any kind of watch, tablet and laptop"], ["Leave at home or in the car", "Handwritten notes and labels that number your steps"]];
  function day() { const c = S.get("day", {}); let g = ""; return page(`${back("#practical", "The practical")}<h1>Pack and check</h1><p>Tick these off as you go. Your ticks are saved.</p>${dayList().map(([h, t], i) => `${h !== g ? `<h2>${g = h}</h2>` : ""}<label class="check"><input type="checkbox" data-day="${i}" ${c[i] ? "checked" : ""}><span>${esc(t)}</span></label>`).join("")}<div class="row" style="margin-top:20px"><button class="btn quiet" data-do="dayclear">Clear the ticks</button></div><details><summary>Where this comes from</summary>${src(["nicp", "prov", "coach"])}</details>`); }
  const ask = () => page(`${back("#practical", "The practical")}<h1>Ask Prov before you go</h1><p>The bulletin does not settle these. A short email now is easier than a surprise on the day. Prov's contact details are on its North Carolina page.</p><ol>${P.ask.map(a => `<li>${esc(a)}</li>`).join("")}</ol><div class="row"><button class="btn main" data-do="copyask">Copy the questions</button><a class="btn" href="${esc(SOURCES.provpg.url)}" target="_blank" rel="noopener noreferrer">Open Prov's page</a></div>`);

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
    tstart: b => { T = null; marks = {}; go(+b.dataset.n); render(); }, tpause: () => { if (T.on) { T.used = elapsed(); T.on = false; } else { T.on = true; T.from = Date.now(); } render(); },
    tnext: () => { bank(); if (T.n < P.stages.length - 1) go(T.n + 1); else T.check = true; render(); window.scrollTo(0, 0); }, tstop: () => { T = null; marks = {}; render(); window.scrollTo(0, 0); }, tcheck: () => { T = { times: {}, check: true }; render(); window.scrollTo(0, 0); },
    tmark: b => { marks[b.dataset.id] = b.dataset.v; const y = window.scrollY; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); window.scrollTo(0, y); },
    tsave: () => { const k = Object.keys(marks); if (k.length < CHECK.length) return toast(`${CHECK.length - k.length} left to mark.`); const m = s => s ? Math.round(s / 60) : 0, at = Date.now(); S.set("reh." + at, { at, pct: Math.round(k.reduce((n, i) => n + +marks[i], 0) / (CHECK.length * 2) * 100), low: k.filter(i => marks[i] !== "2"), lect: m(T.times.lect), demo: m(T.times.demo) }); T = null; marks = {}; render(); window.scrollTo(0, 0); toast("Rehearsal saved."); },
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
