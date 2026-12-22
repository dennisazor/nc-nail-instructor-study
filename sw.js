// Keeps a copy of the guide on the phone so that it opens without a connection.
// It always tries the network first, so an update shows up the next time the guide is opened online.
// It never touches saved progress, which lives in localStorage.
const CACHE = "nail-study-1", FILES = ["./", "index.html", "manifest.webmanifest", "css/style.css", "data/sources.js", "data/lessons.js", "data/questions.js", "data/more-questions.js", "data/path.js", "data/practical.js", "data/exam.js", "js/store.js", "js/review.js", "js/scorer.js", "js/app.js", "js/practical.js", "js/install.js", "icons/icon-180.png", "icons/icon-192.png"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("nail-study-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), font = /^fonts\.(googleapis|gstatic)\.com$/.test(u.host);
  if (e.request.method !== "GET" || (u.origin !== location.origin && !font)) return;
  e.respondWith((async () => {
    const c = await caches.open(CACHE), old = await c.match(e.request, { ignoreSearch: !font });
    const net = fetch(e.request, font ? {} : { cache: "no-cache" }).then(r => { if (r.ok || r.type === "opaque") c.put(e.request, r.clone()); return r; });
    if (font && old) { net.catch(() => {}); return old; }
    if (!old) return net;
    // On a weak signal, stop waiting after four seconds and open the saved copy.
    return Promise.race([net, new Promise(r => setTimeout(() => r(old), 4000))]).then(r => r.ok ? r : old, () => old);
  })());
});
