// Run: node tests/check-data.js   Checks coverage and question quality.
global.window = {}; for (const f of ["sources","lessons","questions","more-questions","path","practical"]) require("../data/" + f + ".js");
const W = window, bad = [], per = {};
W.LESSONS.push(...W.DEEPER); W.QUESTIONS.push(...W.DEEPER_QUESTIONS, ...W.MORE_QUESTIONS);
W.LESSONS.forEach(l => { per[l.id] = 0; l.src.forEach(s => W.SOURCES[s] || bad.push(l.id + " bad source " + s)); });
let longest = 0; const seen = new Set();
W.QUESTIONS.forEach((q, i) => {
  const [id, stem, ok, no, why] = q;
  if (!(id in per)) bad.push("q" + i + " unknown lesson " + id); else per[id]++;
  if (no.length !== 3 || !why) bad.push("q" + i + " shape");
  if (new Set([ok, ...no]).size !== 4) bad.push("q" + i + " duplicate option");
  if (seen.has(stem)) bad.push("q" + i + " duplicate stem"); seen.add(stem);
  if (ok.length > Math.max(...no.map(x => x.length))) longest++;
});
Object.entries(per).forEach(([k, n]) => n < (k.includes("x") ? 4 : 7) && bad.push(k + " only " + n + " questions"));
W.LESSONS.forEach(l => (W.RECALL[l.id] || []).length === 2 || bad.push(l.id + " has no recall prompt"));
const done = new Set(); W.PATH.forEach(p => { p.needs.forEach(n => done.has(n) || bad.push(p.t + " comes before " + n)); done.add(p.t); });
W.TOPICS.forEach(t => done.has(t.id) || bad.push(t.id + " missing from path"));
const dom = {}; W.QUESTIONS.forEach(q => dom[q[0][0]] = (dom[q[0][0]] || 0) + 1);
console.log("lessons", W.LESSONS.length, "questions", W.QUESTIONS.length, "by domain", dom, "right answer is longest:", Math.round(100 * longest / W.QUESTIONS.length) + "%");
console.log(bad.length ? bad.join("\n") : "data OK"); if (bad.length) process.exit(1);
{ const v = require("./stamp.js"), html = require("fs").readFileSync(require("path").join(__dirname, "..", "index.html"), "utf8"), used = [...html.matchAll(/(?:src|href)="((?:css|js|data|icons)\/[^"]+)"/g)].map(m => m[1]);
  const lost = used.filter(f => !v.files.includes(f)); if (lost.length) { console.error("FAIL not kept offline:", lost.join(", ")); process.exit(1); }
  if (v.stamp !== v.now) { console.error("FAIL run node tests/stamp.js before you push"); process.exit(1); } console.log("version", v.now); }
