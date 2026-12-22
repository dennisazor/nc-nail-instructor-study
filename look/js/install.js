// Home-screen use: works offline, picks up new versions, and asks the browser not to clear saved progress.
(function () {
  const inClaude = () => !!(window.claude && window.claude.use); let touched = false;
  ["pointerdown", "keydown"].forEach(t => document.addEventListener(t, () => { touched = true; }, { once: true }));
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !inClaude()) {
    // The first version's worker may be in charge the first time this opens. That isn't an update to this one.
    const now = navigator.serviceWorker.controller, had = !!now && now.scriptURL === new URL("sw.js", location.href).href; let done = false;
    // A new version has just arrived. Show it now if nobody has started using this page, or the next time it opens.
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (had && !touched && !done) { done = true; location.reload(); } });
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {}));
  }
  if (navigator.storage && navigator.storage.persist) document.addEventListener("click", () => navigator.storage.persist().catch(() => {}), { once: true });
})();
