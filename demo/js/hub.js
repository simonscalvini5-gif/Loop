/* LOOP · Rubrique Démo : le guide (choix du métier), le décor qui suit
   la souris et les effets au défilement. Script simple, sans dépendance. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* ---- Les métiers ---------------------------------------------------- */
  var METIERS = {
    btp:     { nom: "BTP", demo: "btp", app: "Loop‑BTP", color: "#f5a524" },
    artisan: { nom: "Artisan", demo: "artisan", app: "Loop‑Artisan", color: "#4f7cff" },
    usine:   { nom: "Production", demo: "usine", app: "Loop‑Usine", color: "#a3e635" },
    autre:   { nom: "Sur mesure", demo: null, app: "", color: "#d4d4d4" }
  };

  /* ---- Ce que l'on propose, selon le métier --------------- */
  var C = {
    btp: {
      t: "Chaque chantier suivi, du devis à la dernière facture.",
      l: ["Budget et marge par chantier", "Planning des équipes", "Stock de matériaux", "Devis, situations, factures", "Photos depuis le chantier"],
      a: "<strong>Automatique :</strong> alerte à 90 % du budget."
    },
    artisan: {
      t: "Votre bureau dans la poche.",
      l: ["Agenda des interventions", "Devis avec vos prix", "Signature sur le téléphone", "Factures et relances", "Fichier clients"],
      a: "<strong>Automatique :</strong> devis signé = acompte envoyé."
    },
    usine: {
      t: "Votre ligne de production, en direct.",
      l: ["Cadence et TRS en direct", "Ordres de fabrication", "Matières et réassort", "Maintenance des machines", "Qualité et traçabilité"],
      a: "<strong>Automatique :</strong> machine arrêtée = SMS au technicien."
    },
    autre: {
      t: "Votre métier est différent&nbsp;? On construit le vôtre.",
      l: ["Vos étapes, vos documents", "Achats et fournisseurs", "Stock et commandes", "Tableaux de bord", "Un assistant IA sur vos chiffres"],
      a: "<strong>Le mieux :</strong> regardez une démo proche, puis parlons de la vôtre."
    }
  };

  var ARROW = '<svg class="arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

  var form = document.querySelector("[data-guide]");
  var mods = document.querySelector("[data-mods]");
  var hub = document.querySelector(".hub");

  if (form) {
    var result = form.querySelector("[data-result]");

    form.addEventListener("submit", function (e) { e.preventDefault(); });
    form.addEventListener("change", function (e) {
      var m = form.elements.metier.value;
      if (!m) return;
      highlight(m);
      show(m);
    });
  }

  function highlight(m) {
    var meta = METIERS[m];
    hub.style.setProperty("--c-acc", meta.color);
    document.querySelectorAll("[data-card]").forEach(function (c) {
      c.classList.toggle("is-pick", c.getAttribute("data-card") === meta.demo);
    });
    if (!mods) return;
    if (m === "autre") { mods.removeAttribute("data-filter"); return; }
    mods.setAttribute("data-filter", m);
    mods.querySelectorAll("li").forEach(function (li) {
      var list = (li.getAttribute("data-m") || "").split(" ");
      li.classList.toggle("hit", list.indexOf(m) > -1);
    });
  }

  function show(m) {
    var meta = METIERS[m], c = C[m], jump = false;
    result.style.setProperty("--c", meta.color);
    result.innerHTML =
      '<div class="gr-head">' +
        '<span class="gr-tag">' + meta.nom + "</span>" +
        '<h3 class="gr-title">' + c.t + "</h3>" +
      "</div>" +
      '<ul class="gr-list">' + c.l.map(function (x, k) { return '<li style="--k:' + k + '">' + x + "</li>"; }).join("") + "</ul>" +
      '<p class="gr-auto">' + c.a + "</p>" +
      '<div class="gr-actions">' +
        (meta.demo
          ? '<a class="btn btn--accent" href="/demo/' + meta.demo + '/">Voir la démo ' + meta.app + " " + ARROW + "</a>"
          : '<a class="btn btn--accent" href="/demo/#demos">Voir toutes les démos ' + ARROW + "</a>") +
        '<a class="btn btn--ghost-light" href="mailto:simon.scalvini@erp-loop.fr" data-quote>Demander un devis</a>' +
      "</div>";
    if (result.hidden) { result.hidden = false; jump = true; }
    else if (!reduce) { result.style.animation = "none"; void result.offsetWidth; result.style.animation = ""; }
    if (jump) scrollToEl(result);
  }

  function scrollToEl(el) {
    var y = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.16;
    if (window.loopLenis) window.loopLenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  }

  /* ---- Ouverture : le décor suit la souris ---------------------------- */
  var hero = document.querySelector("[data-hero-hub]");
  if (hero && !reduce) {
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    var loop = function () {
      cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08;
      hero.style.setProperty("--mx", cx.toFixed(4));
      hero.style.setProperty("--my", cy.toFixed(4));
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(loop) : 0;
    };
    hero.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 2 - 1;
      ty = (e.clientY - r.top) / r.height * 2 - 1;
      hero.style.setProperty("--gx", (e.clientX - r.left) + "px");
      hero.style.setProperty("--gy", (e.clientY - r.top) + "px");
      if (!raf) raf = requestAnimationFrame(loop);
    });
    hero.addEventListener("pointerleave", function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(loop); });
  }

  // Les chiffres de l'écran défilent doucement
  var ticks = document.querySelectorAll("[data-tick]");
  if (ticks.length && !reduce) {
    var fmt = function (n) { return Math.round(n).toLocaleString("fr-FR").replace(/ | /g, " "); };
    setInterval(function () {
      ticks.forEach(function (el) {
        var base = +el.getAttribute("data-tick");
        var v = base * (1 + (Math.random() - 0.4) * 0.04);
        if (el.getAttribute("data-unit") === " %") v = clamp(v, 80, 99);
        el.textContent = fmt(v) + (el.getAttribute("data-unit") || "");
      });
    }, 1800);
  }

  /* ---- Effets liés au défilement ------------------------------------- */
  var dpin = document.querySelector("[data-dpin]");
  var dcards = dpin ? dpin.querySelectorAll(".demo-card") : [];
  var bigQuery = window.matchMedia("(min-width: 1024px) and (min-height: 760px)");

  var setPin = function () {
    var on = bigQuery.matches && !reduce;
    if (dpin) {
      dpin.classList.toggle("is-pinned", on);
      if (!on) dcards.forEach(function (c) { c.style.removeProperty("--q"); });
    }
  };
  setPin();
  bigQuery.addEventListener("change", setPin);

  var progress = function (el) {
    var r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - window.innerHeight), 0, 1);
  };

  var frame = function () {
    var vh = window.innerHeight;
    if (hero) hero.style.setProperty("--sp", clamp(window.scrollY / vh, 0, 1).toFixed(4));
    // Transition : la page blanche monte sur l'ouverture, ses coins s'aplatissent en arrivant
    if (dpin) dpin.style.setProperty("--rise", clamp(dpin.getBoundingClientRect().top / vh, 0, 1).toFixed(4));
    if (dpin && dpin.classList.contains("is-pinned")) {
      var p = progress(dpin);
      dcards.forEach(function (card, i) {
        var q = clamp((p - 0.02 - i * 0.13) / 0.3, 0, 1);
        card.style.setProperty("--q", (1 - Math.pow(1 - q, 3)).toFixed(4));
      });
    }
  };
  if (!reduce) {
    var ticking = false;
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; frame(); }); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    frame();
  }

})();
