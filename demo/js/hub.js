/* LOOP · Rubrique Démo : le guide (métier puis besoin), le décor qui suit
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
    pme:     { nom: "PME", demo: "gestion", app: "Loop‑Gestion", color: "#8b5cf6" },
    autre:   { nom: "Sur mesure", demo: "gestion", app: "Loop‑Gestion", color: "#d4d4d4" }
  };

  /* ---- Ce que l'on propose, selon le métier et le besoin --------------- */
  var C = {
    btp: {
      erp: { t: "Chaque chantier suivi, du devis à la dernière facture.",
        l: ["Budget et marge par chantier", "Planning des équipes", "Stock de matériaux", "Devis, situations, factures", "Photos depuis le chantier"],
        a: "<strong>Automatique :</strong> alerte à 90 % du budget." },
      outil: { t: "Gardez votre logiciel. On ajoute ce qui manque.",
        l: ["Planning partagé sur téléphone", "Pointage des heures", "Suivi des dépenses", "Import de vos Excel"],
        a: "<strong>Automatique :</strong> les heures remontent dans le budget." },
      ia: { t: "Un assistant qui connaît tous vos chantiers.",
        l: ["« Quel chantier perd de l'argent ? »", "« Il manque quoi lundi ? »", "Alerte météo sur le planning", "Lit les factures fournisseurs"],
        a: "<strong>Dans la démo :</strong> l'IA décale une équipe à cause de la pluie." }
    },
    artisan: {
      erp: { t: "Votre bureau dans la poche.",
        l: ["Agenda des interventions", "Devis avec vos prix", "Signature sur le téléphone", "Factures et relances", "Fichier clients"],
        a: "<strong>Automatique :</strong> devis signé = acompte envoyé." },
      outil: { t: "Juste l'outil qu'il vous faut.",
        l: ["Devis rapides sur place", "Bons d'intervention avec photos", "Relance des impayés", "Export pour le comptable"],
        a: "<strong>Automatique :</strong> bon signé = facture prête." },
      ia: { t: "Un assistant qui fait la paperasse.",
        l: ["« Fais un devis salle de bain 6 m² »", "« Qui ne m'a pas payé ? »", "Résumé de votre journée", "TVA à déclarer"],
        a: "<strong>Dans la démo :</strong> un devis complet à partir d'une phrase." }
    },
    usine: {
      erp: { t: "Votre ligne de production, en direct.",
        l: ["Cadence et TRS en direct", "Ordres de fabrication", "Matières et réassort", "Maintenance des machines", "Qualité et traçabilité"],
        a: "<strong>Automatique :</strong> machine arrêtée = SMS au technicien." },
      outil: { t: "Un écran d'atelier relié à votre ERP.",
        l: ["Écrans de poste", "Déclaration sur tablette", "Carnet de maintenance", "Étiquettes par lot"],
        a: "<strong>Automatique :</strong> chaque pièce met le stock à jour." },
      ia: { t: "Un assistant qui surveille la ligne.",
        l: ["« Pourquoi le TRS a baissé ? »", "Prévoit les ruptures", "Propose l'ordre de passage", "Résumé de fin de poste"],
        a: "<strong>Dans la démo :</strong> l'IA trouve comment tenir le délai après une panne." }
    },
    pme: {
      erp: { t: "Ventes, stock et achats, enfin au même endroit.",
        l: ["Commandes et factures", "Stock en direct", "Achats et fournisseurs", "CA et marges", "Export Excel et comptable"],
        a: "<strong>Automatique :</strong> stock bas = commande prête." },
      outil: { t: "On relie vos outils au lieu de tout changer.",
        l: ["Un tableau de bord commun", "Réassort automatique", "Commandes en ligne", "Import et export Excel"],
        a: "<strong>Automatique :</strong> plus de double saisie." },
      ia: { t: "Un assistant qui répond avec vos chiffres.",
        l: ["« Quel produit rapporte le plus ? »", "« Combien le mois prochain ? »", "Prépare les commandes", "Classe les factures reçues"],
        a: "<strong>Dans la démo :</strong> l'IA prévoit les ventes et prépare l'achat." }
    }
  };
  C.autre = C.pme;

  var BESOINS = { erp: "ERP complet", outil: "Outil en plus", ia: "Assistant IA" };
  var ARROW = '<svg class="arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

  var form = document.querySelector("[data-guide]");
  var mods = document.querySelector("[data-mods]");
  var hub = document.querySelector(".hub");

  if (form) {
    var step2 = form.querySelector("[data-step2]");
    var result = form.querySelector("[data-result]");
    step2.setAttribute("data-locked", "");

    form.addEventListener("submit", function (e) { e.preventDefault(); });
    form.addEventListener("change", function (e) {
      var m = form.elements.metier.value;
      var b = form.elements.besoin.value;
      if (e.target.name === "metier") {
        step2.removeAttribute("data-locked");
        highlight(m);
        if (!b) scrollToEl(step2);
      }
      if (m && b) show(m, b, e.target.name === "besoin");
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

  function show(m, b, jump) {
    var meta = METIERS[m], c = C[m][b];
    result.style.setProperty("--c", meta.color);
    result.innerHTML =
      '<div class="gr-head">' +
        '<span class="gr-tag">' + meta.nom + " · " + BESOINS[b] + "</span>" +
        '<h3 class="gr-title">' + c.t + "</h3>" +
      "</div>" +
      '<ul class="gr-list">' + c.l.map(function (x, k) { return '<li style="--k:' + k + '">' + x + "</li>"; }).join("") + "</ul>" +
      '<p class="gr-auto">' + c.a + "</p>" +
      '<div class="gr-actions">' +
        '<a class="btn btn--accent" href="/demo/' + meta.demo + '/">Voir la démo ' + meta.app + " " + ARROW + "</a>" +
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
  var pars = document.querySelectorAll("[data-par]");
  var dpin = document.querySelector("[data-dpin]");
  var dcards = dpin ? dpin.querySelectorAll(".demo-card") : [];
  var merge = document.querySelector("[data-merge]");
  var bigQuery = window.matchMedia("(min-width: 1024px) and (min-height: 760px)");

  var setPin = function () {
    var on = bigQuery.matches && !reduce;
    if (dpin) {
      dpin.classList.toggle("is-pinned", on);
      if (!on) dcards.forEach(function (c) { c.style.removeProperty("--q"); });
    }
    if (merge) merge.classList.toggle("is-pinned", !reduce);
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
    pars.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      el.style.setProperty("--pp", clamp(((r.top + r.height / 2) - vh / 2) / vh, -1, 1).toFixed(4));
    });
    if (dpin && dpin.classList.contains("is-pinned")) {
      var p = progress(dpin);
      dcards.forEach(function (card, i) {
        var q = clamp((p - 0.02 - i * 0.13) / 0.3, 0, 1);
        card.style.setProperty("--q", (1 - Math.pow(1 - q, 3)).toFixed(4));
      });
    }
    if (merge && merge.classList.contains("is-pinned")) {
      var m = clamp((progress(merge) - 0.1) / 0.6, 0, 1);
      merge.style.setProperty("--m", (m * m * (3 - 2 * m)).toFixed(4));
    }
  };
  if (!reduce) {
    var ticking = false;
    var onScroll = function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; frame(); }); } };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    frame();
  }

  /* ---- Les règles automatiques s'allument une à une ------------------ */
  var rules = document.querySelector("[data-rules]");
  var chat = document.querySelector("[data-chat]");

  function onVisible(el, fn) {
    if (!el) return;
    if (!("IntersectionObserver" in window) || reduce) { fn(); return; }
    var io = new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { io.disconnect(); fn(); }
    }, { threshold: 0.4 });
    io.observe(el);
  }

  onVisible(rules, function () {
    var items = rules.querySelectorAll("li");
    if (reduce) { items.forEach(function (li) { li.classList.add("on"); }); return; }
    items.forEach(function (li, i) { setTimeout(function () { li.classList.add("on"); }, 350 + i * 450); });
    var k = 0;
    setTimeout(function next() {
      items.forEach(function (li) { li.classList.remove("fire"); });
      items[k % items.length].classList.add("fire");
      k++;
      setTimeout(next, 1800);
    }, 350 + items.length * 450);
  });

  onVisible(chat, function () {
    chat.querySelectorAll("p").forEach(function (p, i) {
      if (reduce) { p.classList.add("in"); return; }
      setTimeout(function () { p.classList.add("in"); }, 300 + i * 1100);
    });
  });
})();
