// Scores a lesson plan for COMPLETENESS. It checks that the parts are there and look usable.
// It cannot judge how someone teaches, and it is not Prov's score. No network, no AI: every rule is below.
(function (root) {
  const str = v => typeof v === "string" ? v.trim() : "";
  const words = s => (str(s).toLowerCase().match(/[a-z0-9'’]+/g) || []);
  const items = s => str(s).split(/\n+/).map(x => x.replace(/^[\s\-*•\d.)]+/, "").trim()).filter(x => words(x).length >= 1);
  // Real text: enough words, and not the same word over and over.
  const real = (s, n) => { const w = words(s); return w.length >= n && new Set(w).size >= Math.min(n, w.length) * 0.5 && w.filter(x => /[aeiouy]/.test(x) && x.length > 1).length >= w.length * 0.6; };
  const rows = a => (Array.isArray(a) ? a : []).filter(r => r && (str(r.t) || str(r.d) || str(r.m)));
  const mins = a => rows(a).reduce((n, r) => n + (parseFloat(r.m) || 0), 0);
  const clamp = x => Math.max(0, Math.min(1, x));

  const VERBS = "list|name|state|explain|describe|identify|demonstrate|perform|apply|compare|label|select|choose|sort|match|recite|define|show|prepare|shape|file|place|classify|recognize|arrange|complete|calculate|evaluate|create|write|sculpt|remove|set up|disinfect|clean|clean up|polish|buff|massage|execute|outline|summarize|differentiate|distinguish|assess|analyze|point out|recall|use|follow|practice|blend|trim|fit|discuss|answer|give|put|mix|cure|carry out|check|locate|draw|build|properly|correctly|safely";
  const okVerb = new RegExp("^(?:the |each |every )?(?:students?|learners?|trainees?|you|they)?\\s*(?:will|should|can|must)?\\s*(?:be able to|be prepared to)?\\s*(?:" + VERBS + ")\\b", "i");
  const condVerb = new RegExp("\\b(?:students?|learners?|trainees?)\\s+(?:will|should|can|must)\\s+(?:be able to\\s+)?(?:" + VERBS + ")\\b", "i");
  const VAGUE = /\b(understand|know|learn|appreciate|be familiar|become familiar|be aware|grasp)\b/i;
  const TEACHER = /\b(i will|i'll|i am going to|the (teacher|instructor|educator) will)\b/i;
  const ELECTRONIC = /\b(power ?points?|slide ?shows?|slides|projectors?|videos?|you ?tube|laptops?|computers?|tablets?|i-?pads?|smart ?boards?|tvs?|televisions?|phones?|smart ?watch(?:es)?|dvds?|microphones?|speakers?)\b/i;
  const NOT = /\b(no|not|never|without|avoid|don't|do not|isn't|ban(?:ned)?|instead of|allergy to)\b[^.\n;]{0,45}$/i;
  // First match of rx that is not being ruled out just before ("no sprays", "never use a razor").
  const flag = (text, rx) => { const g = new RegExp(rx.source, "gi"); let m; while ((m = g.exec(text))) if (!NOT.test(text.slice(0, m.index)) && !/^[^.\n;]{0,20}\b(not|never|banned|prohibited|illegal)\b/i.test(text.slice(m.index + m[0].length))) return m[0]; return ""; };

  // The blood exposure order from NIC's nail technology bulletin (revised Mar 1, 2026).
  const HAND = "(?:(?:clean|wash|saniti[sz]e|cleanse)\\w*\\W+(?:\\w+\\W+){0,3}hands?|hands?\\W+(?:\\w+\\W+){0,2}(?:clean|wash|saniti)\\w*|hand (?:cleanser|sanitizer|cleaner))";
  const BLOOD = [
    ["stop", "stop and avoid contact with the blood", /\b(stop|avoid|do not touch|don't touch|without touching|no contact)\b/gi],
    ["hands1", "clean your hands", new RegExp(HAND, "gi")],
    ["glovesOn", "put on gloves", /\b(?:put(?:ting)? on|wear|don|apply|get)\b(?:\W+\w+){0,4}?\W+gloves?\b|\bgloves? (?:on|up)\b/gi],
    ["cotton", "give the client cotton to press on, then have them put it in the trash", /\b(cotton|gauze)\b/gi],
    ["bandage", "cover the cut with a bandage", /\b(bandages?|band-?aids?|dressing)\b/gi],
    ["glovesOff", "take off and throw away the gloves", /\b(?:take off|remove|removing|discard|dispose of|throw away|pull off)\b(?:\W+\w+){0,4}?\W+gloves?\b|\bgloves? (?:come )?off\b/gi],
    ["contam", "put contaminated items in the right containers", /\b(contaminated|soiled|used)\b(?:\W+\w+){0,6}|\bto be disinfected\b|\bdispose\b/gi],
    ["hands2", "clean your hands again", new RegExp(HAND, "gi")]
  ];
  function blood(text) {
    const t = str(text); let pos = 0; const found = [], missing = [], late = [];
    BLOOD.forEach(([id, label, rx]) => {
      rx.lastIndex = pos; let m = rx.exec(t);
      if (m) { found.push(label); pos = m.index + Math.min(m[0].length, 6); return; }
      rx.lastIndex = 0; m = rx.exec(t);
      if (m && id !== "hands2") late.push(label); else missing.push(label);
    });
    return { found, missing, late, table: /disinfect\w*(?:\W+\w+){0,6}\W+(table|station|surface|area|desk)|(table|station|surface|area|desk)(?:\W+\w+){0,4}\W+disinfect/i.test(t) };
  }
  function overlap(a, b, n) {
    const sh = s => { const w = words(s), o = new Set(); for (let i = 0; i + n <= w.length; i++) o.add(w.slice(i, i + n).join(" ")); return o; };
    const A = sh(a), B = sh(b); if (A.size < 25) return 0; let k = 0; A.forEach(x => B.has(x) && k++); return k / A.size;
  }
  const allText = p => Object.values(p || {}).map(v => Array.isArray(v) ? v.map(r => (r.t || "") + "\n" + (r.d || "")).join("\n") : v || "").join("\n");
  const openQ = s => items(s).filter(q => /^(?:\W*)(why|how|what|when|where|which|who|tell|describe|explain|if|in what|can you (?:explain|describe|tell))\b/i.test(q) && words(q).length >= 4);

  function scorePlan(p, example) {
    p = p || {}; const out = [];
    // kind: "official" = named in the current bulletins. "coach" = good practice, not a published rule.
    const add = (part, field, line, name, max, got, msg, kind) => { got = clamp(got); out.push({ part, field, line, name, max, got: Math.round(got * max * 10) / 10, state: got >= 0.95 ? "ok" : got > 0 ? "part" : "miss", msg: got >= 0.95 ? "" : msg.filter(Boolean).join(" "), kind: kind || "official" }); };
    // The same text pasted into several boxes earns credit once.
    const seen = {}; const v = k => { const s = str(p[k]); if (words(s).length < 6) return s; const key = k[0] + words(s).join(" "); if (seen[key] && seen[key] !== k) return ""; seen[key] = k; return s; };

    const both = (x, n) => { // checks shared by the two plans; x is the prefix, n the plan name
      const L = x === "l_", w = L ? 1 : 0.5;
      const t = parseFloat(p[x + "time"]) || 0, lo = L ? 15 : 25, hi = L ? 20 : 30, tOk = t >= lo && t <= hi;
      const top = real(p.topic, 1), course = real(p[x + "course"], 1);
      add(n, !top ? "topic" : !course ? x + "course" : x + "time", "1.1", "Topic, course and time", 3 * w, (top + course + tOk) / 3, [!top && "Write the topic exactly as you were given it.", !course && "Add the course or class name.", !tOk && `Set the time between ${lo} and ${hi} minutes${t ? ", because you wrote " + t : ""}.`]);
      add(n, x + "prior", "1.1", "What students did before this", 2 * w, real(p[x + "prior"], 5) ? 1 : 0, ["Say what students should already have read, practiced or passed. The older bulletin listed this by name."], "coach");
      const ob = items(v(x + "obj")).filter(o => words(o).length >= 4), good = ob.filter(o => (okVerb.test(o) || condVerb.test(o)) && !TEACHER.test(o) && !VAGUE.test(o.split(/\W+/).slice(0, 9).join(" ")));
      const vague = ob.find(o => VAGUE.test(o)), teach = ob.find(o => TEACHER.test(o));
      add(n, x + "obj", "1.1", "Objectives you can see and measure", 8 * w, Math.min(good.length, 2) / 2 * 0.7 + (ob.length ? good.length / ob.length * 0.3 : 0), [!ob.length ? "Write two or more objectives, one on each line. Start each one with what the student will do, like list, explain or demonstrate." : good.length < 2 && "Write at least two that start with an action you could check off.", teach && `"${teach.slice(0, 60)}" is about you. Write what the student will do.`, vague && `"${vague.slice(0, 60)}" is hard to measure. Swap words like understand, know or learn for list, explain or demonstrate.`]);
      add(n, x + "why", "1.1", "Why it matters to students", 4 * w, real(v(x + "why"), 12) ? 1 : real(p[x + "why"], 4) ? 0.4 : 0, ["Write two or three sentences on why students need this. Safety, clients, the licensing exam and income are all good reasons."]);
      const rf = items(p[x + "refs"]).filter(r => words(r).length >= 2);
      add(n, x + "refs", "1.2", "References", 4 * w, rf.length / 2, [rf.length ? "Add one more source. Two or three is a safe number." : "List the textbook, rule or bulletin you used, one on each line."]);
      const q = openQ(p[x + "ask"]), qn = L ? 3 : 2;
      add(n, x + "ask", L ? "2.7" : "3.6", "Questions that get students talking", 4 * w, q.length / qn, [`Write at least ${qn} open questions, one on each line. Start with why, how or what.`, items(p[x + "ask"]).length > q.length && "Some of yours can be answered with yes or no."], "coach");
      add(n, x + "sum", "1.4", "Summary", 3 * w, real(v(x + "sum"), 12) ? 1 : real(p[x + "sum"], 4) ? 0.4 : 0, ["Write two or three sentences that repeat the main points and the safety point."]);
      const as = p[x + "assess"], asOk = real(as, 6), how = /quiz|test|ticket|rubric|checklist|demonstrat|question|score|percent|%|observe|grade|points|evaluat|return demo/i.test(str(as));
      add(n, x + "assess", "1.4", "How you will check learning", 3 * w, asOk && how ? 1 : real(as, 3) ? 0.5 : 0, ["Name the check (quiz, exit ticket, checklist or return demonstration) and the score that counts as passing."]);
      add(n, x + "assign", "1.4", "Follow-up assignment", 3 * w, real(v(x + "assign"), 6) ? 1 : real(p[x + "assign"], 3) ? 0.5 : 0, ["Give one clear task for before the next class."]);
      const sf = items(p[x + "safety"]).filter(s => words(s).length >= 3);
      add(n, x + "safety", L ? "1.2" : "3.3", "Safety for this topic", 4 * (L ? 1 : 0.75), sf.length / 3, [sf.length ? "List at least three safety points, one on each line." : "List at least three safety points for this exact service, one on each line. See the hazards list for ideas."]);
    };

    both("l_", "Lecture plan");
    const aids = items(p.l_aids).filter(a => words(a).length >= 1), el = flag(str(p.l_aids), ELECTRONIC);
    add("Lecture plan", "l_aids", "1.3", "Teaching aids", 5, (aids.length / 3) * 0.6 + (aids.length && !el ? 0.4 : 0), [aids.length < 3 && "List at least three aids, one on each line. A poster, a model, a chart and real tools all count.", el && `"${el}" is electronic, and electronics aren't allowed.`]);
    const b = blood(p.l_blood), n = BLOOD.length;
    add("Lecture plan", "l_blood", "2.4", "Blood exposure steps, in order", 11, (b.found.length + b.late.length * 0.4) / n, [!str(p.l_blood) ? "The lecture plan must include the blood exposure procedure. Write every step, in order." : "", str(p.l_blood) && b.missing.length ? "Missing or not clear: " + b.missing.join("; ") + "." : "", b.late.length ? "Out of order: " + b.late.join("; ") + ". This checks NIC's order. North Carolina's own first aid rule uses a different order, so ask Prov which one is scored." : ""]);
    const R = rows(p.l_outline), M = mins(p.l_outline), act = R.filter(r => words(r.d).length >= 3).length, bl = R.some(r => /blood/i.test((r.t || "") + (r.d || "")));
    add("Lecture plan", "l_outline", "1.2", "Outline of the lecture", 9, (Math.min(R.filter(r => words(r.t).length >= 2).length, 4) / 4) * 0.25 + (M >= 15 && M <= 20 ? 0.35 : 0) + (bl ? 0.15 : 0) + (R.length ? Math.min(1, act / Math.max(2, R.length / 2)) * 0.25 : 0), [R.length < 4 && "Break the lecture into at least four parts, in order.", !(M >= 15 && M <= 20) && (M ? `Your parts add up to ${M} minutes. ` : "Give each part its minutes. ") + "The lecture has to run 15 to 20.", !bl && "Give the blood exposure procedure its own part.", act < Math.max(2, R.length / 2) && "Add what students do in at least half of the parts."]);

    both("d_", "Demonstration plan");
    const S = str(p.d_supplies), need = [
      ["containers labeled to be disinfected, soiled linens and trash", /to be disinfected/i.test(S) && /linen/i.test(S) && /trash/i.test(S), 2],
      ["EPA-registered disinfectant wipes", /wipes?/i.test(S) && /disinfect|epa/i.test(S), 1], ["hand sanitizer", /saniti[sz]er/i.test(S), 1], ["a first aid kit", /first[- ]aid/i.test(S), 1],
      ["gloves", /gloves?/i.test(S), 1], ["paper towels", /paper towels?/i.test(S), 0.5], ["a supply kit that closes", /\bkit\b/i.test(S.replace(/first[- ]aid kit/ig, "")), 0.5], ["the tools and products for this service", items(S).length >= 9, 1]];
    const lack = need.filter(x => !x[1]);
    add("Demonstration plan", "d_supplies", "3.1", "Supply list", 8, need.reduce((a, x) => a + (x[1] ? x[2] : 0), 0) / 8, [S ? "Still missing: " + lack.map(x => x[0]).join("; ") + "." : "List everything you will bring, one item on each line. The bulletin asks for three labeled containers, disinfectant wipes, hand sanitizer, a first aid kit and more."]);
    add("Demonstration plan", "d_see", "3.4", "How everyone will see", 2, real(p.d_see, 6) ? 1 : real(p.d_see, 2) ? 0.5 : 0, ["Say where students stand and how you will make small movements visible."], "coach");
    const T = rows(p.d_steps), TM = mins(p.d_steps), rs = T.filter(r => words(r.d).length >= 4).length, tb = T.some(r => /blood/i.test((r.t || "") + (r.d || "")));
    add("Demonstration plan", "d_steps", "3.3", "Steps, each with a reason", 9, Math.min(T.filter(r => words(r.t).length >= 2).length, 8) / 8 * 0.3 + (T.length ? rs / Math.max(T.length, 6) * 0.35 : 0) + (TM >= 25 && TM <= 30 ? 0.35 : 0), [T.length < 8 && "Break the service into at least eight steps, in order.", rs < T.length && `${T.length - rs === 1 ? "One step has" : T.length - rs + " steps have"} no reason. Say what you will explain while you do it.`, !(TM >= 25 && TM <= 30) && (TM ? `Your steps add up to ${TM} minutes. ` : "Give each step its minutes. ") + "The demonstration has to run 25 to 30."]);
    add("Demonstration plan", "d_steps", "3.5", "Blood exposure acted out", 4, tb ? 1 : 0, ["Add a step where you act out the blood exposure procedure. It's scored in the demonstration too."]);
    const C = str(p.d_clean), c3 = [/disinfected/i, /linen|towel/i, /trash/i].filter(r => r.test(C)).length;
    add("Demonstration plan", "d_clean", "3.8", "Clean up: where each item goes", 3, c3 / 3 * 0.7 + (/table|station|surface|area/i.test(C) ? 0.3 : 0), ["Name what goes in to be disinfected, in soiled linens and in the trash. Then say how you clean the table."]);
    const tw = words(p.topic).filter(x => x.length > 3 && !/basic|with|over|service|procedure|application/.test(x)), hit = t => tw.some(x => t.toLowerCase().includes(x.slice(0, Math.max(4, x.length - 2))));
    const sl = hit(allText({ a: p.l_obj, b: p.l_outline, c: p.l_sum })), sd = hit(allText({ a: p.d_obj, b: p.d_steps, c: p.d_sum }));
    add("Both plans", tw.length ? (sl ? "d_obj" : "l_obj") : "topic", "2.3", "Both plans stay on your topic", 2, tw.length ? (sl + sd) / 2 : 0, [tw.length ? "Use the topic's name in the objectives, outline or summary of both plans." : "Write your topic first."]);

    // Things that can cost points on the day, whatever the score.
    const all = allText(p), flags = [], F = (f, m) => f && flags.push(m);
    if (el || flag(all, /\b(power ?point|projector|you ?tube|laptop|tablet|slide ?show)\b/i)) flags.push("No electronics of any kind are allowed, so take out the electronic aid and use a poster, chart, model or real tool.");
    F(flag(all, /\b(sprays?|aerosols?|spray bottles?)\b/i), "Disinfectant sprays and aerosols aren't allowed. Bring EPA-registered wipes.");
    F(flag(all, /\b(mma|methyl methacrylate)\b/i), "MMA is banned for nail services in North Carolina.");
    F(flag(all, /\b(credo|razor|callus shaver|blade)\b/i), "Razor-type callus shavers are banned in North Carolina. Never cut calluses.");
    F(flag(all, /\bsingle[- ]use\b/i), "You wrote \"single use.\" That's fine in a plan, but the bulletin doesn't allow it on your labels.");
    F(flag(all, /\b(simulated|pretend|fake|water) (disinfectant|sanitizer)\b/i), "Bring real disinfectant and real hand sanitizer. Simulated products aren't allowed.");
    const copy = example ? overlap(all, allText(example), 5) : 0;
    const max = out.reduce((a, x) => a + x.max, 0), got = out.reduce((a, x) => a + x.got, 0), empty = words(all).length < 5;
    let pct = empty ? 0 : Math.round(got / max * 100), copied = copy > 0.25;
    if (copied) { pct = Math.min(pct, 25); flags.unshift("Much of this matches the worked example word for word. The bulletin says a plan that is not your own may be treated as plagiarism, so the score is held at 25 until you write it your way."); }
    return { pct, items: out, flags, empty, copied, copy, blood: b, minutes: { lecture: M, demo: TM } };
  }
  root.SCORER = { scorePlan, blood, allText };
  if (typeof module !== "undefined") module.exports = root.SCORER;
})(typeof window !== "undefined" ? window : globalThis);
