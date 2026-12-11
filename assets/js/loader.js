/* ==========================================================================
   LOOP — loader.js
   Écran de chargement entre les pages : le logo LOOP en gris, parcouru par
   un trait blanc qui tourne dans la boucle.
   - Chargé dans le <head> de chaque page (fichier autonome : il apporte
     son propre style, il fonctionne aussi sur les pages de démo).
   - Au clic sur un lien vers une autre page du site : l'écran apparaît
     en fondu (0,2 s), puis la page suivante s'ouvre.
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

  // Logo : tracé gris + trait blanc qui parcourt la boucle
  var D_LOOP = "M226,125 C245,100 265,82 292,82 C322,82 344,100 344,125 C344,150 322,168 292,168 C265,168 245,150 226,125 C205,100 185,82 160,82 C130,82 108,100 108,125 C108,150 130,168 160,168 C185,168 205,150 226,125 Z";
  var svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="22 74 419 102">' +
    "<style>@keyframes r{to{stroke-dashoffset:0}}.s{animation:r .9s linear infinite}</style>" +
    '<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="300"><rect width="600" height="300" fill="#fff"/><path d="M213.5,139.1 L238.5,110.9" stroke="#000" stroke-width="36"/></mask>' +
    '<g fill="none" stroke-width="16">' +
    '<g stroke="#1f1f1f"><path d="M30,74 V168 H86"/><path mask="url(#m)" stroke-linejoin="round" d="' + D_LOOP + '"/><path d="M210,143 L242,107"/><path d="M374,176 V82 H408 A25,25 0 0 1 408,132 H374"/></g>' +
    '<path class="s" mask="url(#m)" stroke="#fff" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray=".22 .78" stroke-dashoffset="1" d="' + D_LOOP + '"/>' +
    "</g></svg>";

  var css =
    "html::before{content:'';position:fixed;inset:0;z-index:2147483000;pointer-events:none;visibility:hidden;opacity:0;" +
    "background:#050505 url(\"data:image/svg+xml," + encodeURIComponent(svg) + "\") center/min(46vw,240px) auto no-repeat;" +
    "transition:opacity .3s ease,visibility 0s linear .3s}" +
    "html.loop-loading::before,html.loop-leaving::before{visibility:visible;opacity:1;pointer-events:auto;transition:opacity .18s ease,visibility 0s}" +
    "html.loop-loading.loop-ready::before{opacity:0;visibility:hidden;transition:opacity .3s ease,visibility 0s linear .3s}";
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
    var minTime = firstVisit ? 650 : 250;
    root.classList.add("loop-loading", "has-loader");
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
    setTimeout(function () { location.href = url.href; }, 200);
    setTimeout(function () { root.classList.remove("loop-leaving"); }, 4000);
  });

  // Retour arrière (page gardée en mémoire par le navigateur) : on efface l'écran
  window.addEventListener("pageshow", function (e) {
    if (e.persisted) root.classList.remove("loop-leaving", "loop-loading", "loop-ready");
  });
})();
