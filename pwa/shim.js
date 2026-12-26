// Telefon uygulaması: popup.js'in beklediği chrome.* işlevlerini tarayıcıda karşılar.
(() => {
  const P = "mp:";
  const read = (k) => { try { const v = localStorage.getItem(P + k); return v === null ? undefined : JSON.parse(v); } catch (e) { return undefined; } };
  const allKeys = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith(P)).map((k) => k.slice(P.length)); } catch (e) { return []; } };
  window.chrome = window.chrome || {};
  window.chrome.storage = { local: {
    async get(keys) {
      const list = keys == null ? allKeys() : [].concat(keys);
      const out = {};
      for (const k of list) { const v = read(k); if (v !== undefined) out[k] = v; }
      return out;
    },
    async set(obj) { for (const [k, v] of Object.entries(obj)) localStorage.setItem(P + k, JSON.stringify(v)); },
    async remove(keys) { for (const k of [].concat(keys)) localStorage.removeItem(P + k); }
  } };
  // Web sayfasında eklenti izni yoktur; yedek kaynak doğrudan denenir
  window.chrome.permissions = { contains: async () => true, request: async () => true };
  window.chrome.runtime = { getManifest: () => ({ version: window.APP_VERSION }) };
  window.FD_LOCAL = "data/";

  // Uygulama arka planda uzun kaldıysa açılışta tazele (gün değişmiş olabilir)
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 5 * 60000) location.reload();
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
})();
