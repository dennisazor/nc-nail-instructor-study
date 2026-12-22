// Saves on this device right away. When the page is opened as a private Claude page, it also saves to the
// viewer's own private space there, so progress follows her between devices. Every item carries the time it
// was changed, and the newest copy of each item wins, so two devices never wipe each other out.
(function () {
  const KEY = "ncnail.v1", GROUPS = ["progress", "plans"], group = k => k.startsWith("plan.") ? "plans" : "progress";
  let data = {}, local = true, cloud = null, status = "device", timer = 0, busy = false, again = false; const dirty = new Set(), subs = [];
  try { data = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { data = {}; }
  const tell = s => { status = s; subs.forEach(f => f(s)); };
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(data)); local = true; } catch (e) { local = false; } }
  function merge(other) {
    let changed = false;
    Object.entries(other || {}).forEach(([k, x]) => { if (x && typeof x.t === "number" && (!data[k] || x.t > data[k].t)) { data[k] = { v: x.v, t: x.t }; changed = true; } });
    return changed;
  }
  const pick = g => { const o = {}; Object.keys(data).forEach(k => { if (group(k) === g) o[k] = data[k]; }); return o; };
  const parse = snap => { try { return snap.exists ? JSON.parse(snap.data().json || "{}") : {}; } catch (e) { return {}; } };
  const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("timeout")), ms))]);
  async function read(g) {
    const snap = await limit(cloud.doc(g).get(), 10000);
    // A cached "nothing here" is not proof that nothing is stored, so never save on top of it.
    if (!snap.exists && snap.metadata && snap.metadata.fromCache) throw new Error("cached");
    return parse(snap);
  }
  async function flush() {
    if (!cloud || !dirty.size) return; if (busy) { again = true; return; }
    busy = true; tell("saving");
    try {
      for (const g of [...dirty]) {
        const before = await read(g); if (merge(before)) { keep(); tell("changed"); }
        dirty.delete(g);
        try { await limit(cloud.doc(g).set({ json: JSON.stringify(pick(g)) }), 15000); } catch (e) { dirty.add(g); throw e; }
      }
      tell("saved");
    } catch (e) { tell("retry"); clearTimeout(timer); timer = setTimeout(flush, 15000); }
    busy = false; if (again) { again = false; flush(); }
  }
  async function pull() { if (!cloud) return; for (const g of GROUPS) { try { if (merge(await read(g))) { keep(); tell("changed"); } if (JSON.stringify(pick(g)) !== "{}") dirty.add(g); } catch (e) { dirty.add(g); tell("retry"); } } flush(); }
  const Store = {
    get: (k, d) => data[k] && data[k].v !== null && data[k].v !== undefined ? data[k].v : d,
    set(k, v) { data[k] = { v, t: Math.max(Date.now(), (data[k] ? data[k].t : 0) + 1) }; keep(); dirty.add(group(k)); if (cloud) { clearTimeout(timer); timer = setTimeout(flush, 1200); } else tell(local ? "device" : "off"); },
    remove(k) { Store.set(k, null); },
    keys: p => Object.keys(data).filter(k => k.startsWith(p) && data[k].v !== null),
    status: () => cloud ? status : local ? "device" : "off",
    on: f => subs.push(f), backup: () => JSON.stringify(data),
    restore(text) { const o = JSON.parse(text); if (!o || typeof o !== "object" || Array.isArray(o)) throw new Error("not a backup"); const ok = Object.values(o).some(x => x && typeof x.t === "number" && "v" in x); if (!ok) throw new Error("not a backup"); merge(o); keep(); GROUPS.forEach(g => dirty.add(g)); flush(); },
    async connect(claude) {
      if (!claude || !claude.use) return false;
      try {
        const [db, user] = await Promise.all([claude.use("db"), claude.use("user")]); if (!db || !user) return false;
        const id = await user.id(); if (!id) return false;
        cloud = db.collection("data/users/" + id); await pull(); return true;
      } catch (e) { cloud = null; tell(local ? "device" : "off"); return false; }
    },
    flush, pull
  };
  keep(); window.Store = Store;
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") pull(); else flush(); });
})();
