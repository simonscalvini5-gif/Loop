/* ==========================================================================
   LOOP — loader.js
   Écran de chargement entre les pages : le logo LOOP en gris, parcouru par
   un trait blanc qui tourne dans la boucle.
   - Chargé dans le <head> de chaque page (fichier autonome : il apporte
     son propre style, il fonctionne aussi sur les pages de démo).
   - Au clic sur un lien vers une autre page du site : l'écran apparaît
     en fondu, la page floutée derrière, puis la page suivante s'ouvre.
   - À l'arrivée sur la page : l'écran s'efface dès qu'elle est prête.
   - Première visite : il remplace l'ancien écran d'introduction.
   - Rien n'est joué si le visiteur a demandé moins d'animations.
   ========================================================================== */
(function () {
  var root = document.documentElement;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var NAV = "loop-nav", SEEN = "loop-seen";
  var store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };

  // Logo : il se dessine par le centre (la boucle), puis le L et le P,
  // reste affiché un instant, s'efface et recommence (cycle de 2,6 s).
  var D_LOOP = "M226,125 C245,100 265,82 292,82 C322,82 344,100 344,125 C344,150 322,168 292,168 C265,168 245,150 226,125 C205,100 185,82 160,82 C130,82 108,100 108,125 C108,150 130,168 160,168 C185,168 205,150 226,125 Z";
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="22 74 419 102">' +
    "<style>" +
    "path{stroke-dasharray:1 2;stroke-dashoffset:1;animation:2.6s cubic-bezier(.65,0,.35,1) infinite}" +
    ".o{animation-name:o}.x{animation-name:x}.lp{animation-name:lp}" +
    "@keyframes o{0%{stroke-dashoffset:1;opacity:1}34%,84%{stroke-dashoffset:0;opacity:1}96%,100%{stroke-dashoffset:0;opacity:0}}" +
    "@keyframes x{0%,32%{stroke-dashoffset:1;opacity:1}40%,84%{stroke-dashoffset:0;opacity:1}96%,100%{stroke-dashoffset:0;opacity:0}}" +
    "@keyframes lp{0%,38%{stroke-dashoffset:1;opacity:1}58%,84%{stroke-dashoffset:0;opacity:1}96%,100%{stroke-dashoffset:0;opacity:0}}" +
    "</style>" +
    '<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="300"><rect width="600" height="300" fill="#fff"/><path d="M213.5,139.1 L238.5,110.9" stroke="#000" stroke-width="36" style="animation:none;stroke-dasharray:none"/></mask>' +
    '<g fill="none" stroke="#fff" stroke-width="16">' +
    '<path class="o" pathLength="1" mask="url(#m)" stroke-linejoin="round" d="' + D_LOOP + '"/>' +
    '<path class="x" pathLength="1" d="M210,143 L242,107"/>' +
    '<path class="lp" pathLength="1" d="M30,74 V168 H86"/>' +
    '<path class="lp" pathLength="1" d="M374,176 V82 H408 A25,25 0 0 1 408,132 H374"/>' +
    "</g></svg>";

  // Fond : la page reste visible derrière, floutée et assombrie
  var css =
    "html::before{content:'';position:fixed;inset:0;z-index:2147483000;pointer-events:none;visibility:hidden;opacity:0;" +
    "background:rgba(5,5,5,.55) url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\") center/min(46vw,240px) auto no-repeat;" +
    "-webkit-backdrop-filter:blur(18px) saturate(1.2);backdrop-filter:blur(18px) saturate(1.2);" +
    "transition:opacity .35s ease,visibility 0s linear .35s}" +
    "html.loop-loading::before,html.loop-leaving::before{visibility:visible;opacity:1;pointer-events:auto;transition:opacity .25s ease,visibility 0s}" +
    "html.loop-loading.loop-ready::before{opacity:0;visibility:hidden;transition:opacity .35s ease,visibility 0s linear .35s}";
  var style = document.createElement("style");
  style.textContent = css;
  document.head.appendChild(style);

  // --- Arrivée sur la page ---
  var fromNav = store.get(NAV) === "1";
  store.del(NAV);
  var firstVisit = !store.get(SEEN) && !root.hasAttribute("data-no-intro");
  store.set(SEEN, "1");

  if (fromNav || firstVisit) {
    var start = Date.now();
    var minTime = firstVisit ? 1700 : 900;   // le temps de voir le logo se dessiner
    root.classList.add("loop-loading", "has-loader");
    root.style.setProperty("--intro-delay", (minTime / 1000 + 0.1) + "s");
    var hidden = false;
    var hide = function () {
      if (hidden) return;
      hidden = true;
      setTimeout(function () {
        root.classList.add("loop-ready");
        setTimeout(function () { root.classList.remove("loop-loading", "loop-ready"); }, 350);
      }, Math.max(0, minTime - (Date.now() - start)));
    };
    if (document.readyState === "complete") hide();
    else window.addEventListener("load", hide, { once: true });
    setTimeout(hide, 3000);   // sécurité : jamais bloqué plus de 3 s
  }

  // --- Départ vers une autre page du site ---
  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.hasAttribute("download") || (a.target && a.target !== "_self")) return;
    var url;
    try { url = new URL(a.href, location.href); } catch (err) { return; }
    if (url.origin !== location.origin) return;                        // mail, tél., autres sites
    if (url.pathname === location.pathname && url.search === location.search) return;   // même page (#ancre)
    e.preventDefault();
    store.set(NAV, "1");
    root.classList.remove("loop-ready");
    root.classList.add("loop-leaving");
    setTimeout(function () { location.href = url.href; }, 450);
    setTimeout(function () { root.classList.remove("loop-leaving"); }, 4000);
  });

  // Retour arrière (page gardée en mémoire par le navigateur) : on efface l'écran
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) root.classList.remove("loop-leaving", "loop-loading", "loop-ready");
  });
})();
