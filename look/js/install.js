// Home-screen use: works offline, and asks the browser not to clear saved progress.
(function () {
  const inClaude = () => !!(window.claude && window.claude.use);
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !inClaude()) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  if (navigator.storage && navigator.storage.persist) document.addEventListener("click", () => navigator.storage.persist().catch(() => {}), { once: true });
})();
