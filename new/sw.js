// Keeps a full copy of the guide on the phone, so it opens right away and works without a connection.
// Every file comes from the same version. When STAMP changes, the phone fetches the whole new set in the
// background and switches over in one go. Run "node tests/stamp.js" after any change to set it.
// It looks after this folder only. The first version, one folder up, has its own worker and its own cache.
// Saved progress lives in localStorage and is never touched here.
const STAMP = "443f78f95e", MINE = "nail-guide-2-", CACHE = MINE + STAMP, HOME = new URL("./", location).pathname;
const FILES = ["index.html", "manifest.webmanifest", "css/app.css", "data/sources.js", "data/lessons.js", "data/questions.js", "data/more-questions.js", "data/path.js", "data/practical.js", "data/exam.js", "js/store.js", "js/review.js", "js/scorer.js", "js/main.js", "js/practice.js", "js/install.js", "js/bottle.js", "icons/book-180.png", "icons/book-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(async f => {
  const r = await fetch(new Request(f + "?v=" + STAMP, { cache: "reload" })); if (!r.ok) throw new Error(f); await c.put(f, r);
}))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(MINE) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(u.pathname === HOME ? "index.html" : e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
