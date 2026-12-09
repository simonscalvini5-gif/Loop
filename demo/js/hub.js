/* LOOP · Rubrique Démo : le guide (métier puis besoin) et les animations
   de la page. Script simple, sans dépendance. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---- Les métiers ---------------------------------------------------- */
  var METIERS = {
    btp:     { nom: "BTP", demo: "btp", app: "Loop‑BTP", color: "#f5a524" },
    artisan: { nom: "Artisan", demo: "artisan", app: "Loop‑Artisan", color: "#4f7cff" },
    usine:   { nom: "Production", demo: "usine", app: "Loop‑Usine", color: "#a3e635" },
    pme:     { nom: "PME", demo: "pme", app: "Loop‑PME", color: "#8b5cf6" },
    autre:   { nom: "Votre métier", demo: "pme", app: "Loop‑PME", color: "#9a9a9a" }
  };

  /* ---- Ce que l'on propose, selon le métier et le besoin --------------- */
  var C = {
    btp: {
      erp: {
        t: "Un ERP qui suit chaque chantier, du devis à la dernière facture.",
        p: "Vos chantiers, vos équipes et vos matériaux dans un seul outil. Vous voyez tout de suite le chantier qui dépasse son budget.",
        l: ["Budget, dépenses et marge par chantier", "Planning des équipes, glisser-déposer", "Stock de matériaux et commandes", "Devis, situations de travaux et factures", "Photos et rapports depuis le téléphone"],
        a: "<strong>Automatique :</strong> une alerte dès qu'un chantier atteint 90 % de son budget, et le planning de la semaine envoyé aux équipes chaque lundi."
      },
      outil: {
        t: "Gardez votre logiciel de devis. On ajoute ce qui manque.",
        p: "Souvent, il manque juste le suivi des chantiers ou le planning. On construit cet outil et on le relie à ce que vous utilisez déjà.",
        l: ["Planning des équipes partagé sur téléphone", "Pointage des heures par chantier", "Suivi des dépenses et du budget", "Import de vos fichiers Excel existants"],
        a: "<strong>Automatique :</strong> les heures pointées remontent seules dans le budget du chantier."
      },
      ia: {
        t: "Un assistant qui connaît tous vos chantiers.",
        p: "Vous lui parlez comme à un conducteur de travaux. Il répond avec vos chiffres et prépare le travail.",
        l: ["« Quel chantier perd de l'argent ? »", "« Il manque quoi pour la semaine prochaine ? »", "Prévient si la météo menace un chantier", "Lit les factures fournisseurs et les range"],
        a: "<strong>Dans la démo :</strong> l'assistant compare la météo et le planning, puis propose de décaler une équipe."
      }
    },
    artisan: {
      erp: {
        t: "Votre bureau dans la poche : devis, interventions, factures.",
        p: "Vous faites le devis chez le client, il signe sur l'écran, l'acompte part tout seul. Le soir, il n'y a plus de paperasse.",
        l: ["Agenda des interventions", "Devis avec votre catalogue de prix", "Signature sur le téléphone", "Factures, acomptes et relances", "Fichier clients avec l'historique"],
        a: "<strong>Automatique :</strong> devis signé = facture d'acompte envoyée. Facture en retard = relance polie, sans y penser."
      },
      outil: {
        t: "Juste l'outil qu'il vous faut, simple sur téléphone.",
        p: "Vous avez déjà un comptable et un logiciel ? On ajoute seulement ce qui vous fait perdre du temps aujourd'hui.",
        l: ["Devis rapides sur le chantier", "Bons d'intervention avec photos", "Relances des impayés", "Export simple pour votre comptable"],
        a: "<strong>Automatique :</strong> le bon d'intervention signé devient une facture en un clic."
      },
      ia: {
        t: "Un assistant qui fait la partie que vous n'aimez pas.",
        p: "Dites-lui ce que vous avez fait, il rédige le devis. Demandez qui vous doit de l'argent, il répond et relance.",
        l: ["« Fais un devis pour une salle de bain de 6 m² »", "« Qui ne m'a pas payé ? »", "Résume votre journée et celle de demain", "Calcule la TVA à déclarer"],
        a: "<strong>Dans la démo :</strong> l'assistant prépare un devis complet à partir d'une phrase."
      }
    },
    usine: {
      erp: {
        t: "Votre ligne de production, en direct, sur un seul écran.",
        p: "Ordres de fabrication, machines, matières, qualité : tout est relié. Une panne prévient la bonne personne en quelques secondes.",
        l: ["Suivi de la ligne et de la cadence en direct", "Ordres de fabrication en tableau", "Matières premières et réappro", "Maintenance des machines", "Rendement (TRS) calculé tout seul"],
        a: "<strong>Automatique :</strong> une machine s'arrête, le technicien reçoit un SMS. Un stock passe sous le seuil, la commande se prépare."
      },
      outil: {
        t: "Un écran d'atelier relié à vos machines et à votre ERP.",
        p: "Vous avez déjà un ERP ? On ajoute le suivi de l'atelier, les écrans de poste ou la maintenance, branchés sur vos données.",
        l: ["Écrans de suivi pour chaque poste", "Déclaration de production sur tablette", "Carnet de maintenance et pannes", "Étiquettes et traçabilité par lot"],
        a: "<strong>Automatique :</strong> chaque pièce produite met à jour le stock et l'ordre de fabrication."
      },
      ia: {
        t: "Un assistant qui surveille la production avec vous.",
        p: "Il repère ce qui ralentit la ligne, prévient avant la rupture de matière et répond aux questions du chef d'atelier.",
        l: ["« Pourquoi le TRS a baissé hier ? »", "Prévoit les ruptures de matières", "Propose le meilleur ordre de passage", "Résume chaque équipe en fin de poste"],
        a: "<strong>Dans la démo :</strong> l'assistant détecte la panne et propose une solution pour tenir le délai."
      }
    },
    pme: {
      erp: {
        t: "Ventes, stock, achats et chiffres, enfin au même endroit.",
        p: "Une commande client fait baisser le stock. Le réassort se prépare tout seul chez le bon fournisseur. Vos chiffres sont à jour en direct.",
        l: ["Commandes et factures clients", "Stock en temps réel", "Achats et comparaison des fournisseurs", "Tableau de bord : CA, marges, tendances", "Export Excel et comptable"],
        a: "<strong>Automatique :</strong> stock bas = proposition de commande. Facture impayée = relance. Chaque lundi, le résumé de la semaine."
      },
      outil: {
        t: "On relie vos outils au lieu de tout changer.",
        p: "Un logiciel pour la compta, un autre pour la vente, des Excel entre les deux ? On crée l'outil qui les relie et supprime les doubles saisies.",
        l: ["Tableau de bord qui réunit vos chiffres", "Stock et réassort automatique", "Portail ou commandes en ligne pour vos clients", "Import et export Excel"],
        a: "<strong>Automatique :</strong> les données passent d'un outil à l'autre, sans copier-coller."
      },
      ia: {
        t: "Un assistant qui répond avec vos chiffres.",
        p: "Posez vos questions simplement. Il cherche dans vos ventes, votre stock et vos factures, et répond en une phrase.",
        l: ["« Quel produit est le plus rentable ? »", "« Combien vais-je vendre le mois prochain ? »", "Prépare les commandes fournisseurs", "Lit et classe les factures reçues"],
        a: "<strong>Dans la démo :</strong> l'assistant prévoit les ventes et prépare la commande fournisseur."
      }
    }
  };
  C.autre = C.pme;

  var BESOINS = { erp: "ERP complet", outil: "Outil en complément", ia: "Assistant IA" };
  var ARROW = '<svg class="arrow" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';

  var form = document.querySelector("[data-guide]");
  var mods = document.querySelector("[data-mods]");
  var hint = document.querySelector("[data-mod-hint]");
  var hub = document.querySelector(".hub");

  if (form) {
    var step2 = form.querySelector("[data-step2]");
    var result = form.querySelector("[data-result]");
    step2.setAttribute("data-locked", "");
    step2.setAttribute("aria-disabled", "true");

    form.addEventListener("submit", function (e) { e.preventDefault(); });
    form.addEventListener("change", function (e) {
      var m = form.elements.metier.value;
      var b = form.elements.besoin.value;
      if (e.target.name === "metier") {
        step2.removeAttribute("data-locked");
        step2.removeAttribute("aria-disabled");
        highlight(m);
        if (!b) scrollTo(step2);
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
    if (m === "autre") { mods.removeAttribute("data-filter"); if (hint) hint.hidden = true; return; }
    mods.setAttribute("data-filter", m);
    mods.querySelectorAll("li").forEach(function (li) {
      var list = (li.getAttribute("data-m") || "").split(" ");
      li.classList.toggle("hit", list.indexOf(m) > -1);
    });
    if (hint) hint.hidden = false;
  }

  function show(m, b, jump) {
    var meta = METIERS[m], c = C[m][b];
    var intro = m === "autre"
      ? "<p class=\"gr-text\">Votre métier n'est pas dans la liste ? Aucun problème : chaque ERP LOOP est construit sur mesure. La démo PME est la plus proche d'une entreprise « classique ».</p>"
      : "";
    result.style.setProperty("--c", meta.color);
    result.innerHTML =
      '<div class="gr-head">' +
        '<span class="gr-tag">' + meta.nom + " · " + BESOINS[b] + "</span>" +
        '<h3 class="gr-title">' + c.t + "</h3>" +
        '<p class="gr-text">' + c.p + "</p>" + intro +
      "</div>" +
      '<ul class="gr-list">' + c.l.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ul>" +
      '<p class="gr-auto">' + c.a + "</p>" +
      '<div class="gr-actions">' +
        '<a class="btn btn--accent" href="/demo/' + meta.demo + '/">Voir la démo ' + meta.app + " " + ARROW + "</a>" +
        '<a class="btn btn--ghost-light" href="mailto:simon.scalvini@erp-loop.fr" data-quote>Demander un devis</a>' +
      "</div>";
    if (result.hidden) { result.hidden = false; jump = true; }
    else if (!reduce) { result.style.animation = "none"; void result.offsetWidth; result.style.animation = ""; }
    if (jump) scrollTo(result);
  }

  function scrollTo(el) {
    var y = el.getBoundingClientRect().top + window.scrollY - (window.innerHeight * 0.18);
    if (window.loopLenis) window.loopLenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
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
    items.forEach(function (li, i) {
      setTimeout(function () { li.classList.add("on"); }, 350 + i * 450);
    });
    var k = 0;
    setTimeout(function loop() {
      items.forEach(function (li) { li.classList.remove("fire"); });
      items[k % items.length].classList.add("fire");
      k++;
      setTimeout(loop, 1800);
    }, 350 + items.length * 450);
  });

  onVisible(chat, function () {
    var ps = chat.querySelectorAll("p");
    ps.forEach(function (p, i) {
      if (reduce) { p.classList.add("in"); return; }
      setTimeout(function () { p.classList.add("in"); }, 300 + i * 1100);
    });
  });
})();
