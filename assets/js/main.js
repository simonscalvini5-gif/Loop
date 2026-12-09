/* ==========================================================================
   LOOP — main.js
   Interactions et animations du site.
   Seule bibliothèque utilisée : Lenis (défilement fluide), dans assets/js/vendor.

   1.  Outils (calcul à chaque image)
   2.  Défilement fluide (Lenis) et liens d'ancre
   3.  Écran d'introduction
   4.  En-tête : couleur selon la section, masqué en descendant, progression
   5.  Menu mobile
   6.  Apparition au défilement + titres mot par mot
   7.  Accueil : le texte s'efface en quittant la section
   8.  Histoire : le logo se dessine et les phrases se succèdent
   9.  Bandeau noir : il s'élargit, puis les mots s'éclairent
   10. Méthode : le symbole se dessine au fil des étapes
   11. « Notre solution » : section bloquée, cartes qui arrivent
   12. Fenêtre « Demander un devis » et formulaire (FormSubmit)
   13. Année du pied de page
   14. Exemple concret : démo téléphone
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, min, max) { return Math.min(max, Math.max(min, v)); };


  /* 1. Outils --------------------------------------------------------------
     Toutes les animations liées au défilement sont calculées ensemble,
     une seule fois par image affichée. */
  var scrollTasks = [];
  var ticking = false;
  function onScrollFrame(fn) { scrollTasks.push(fn); }
  function runScrollTasks() {
    ticking = false;
    for (var i = 0; i < scrollTasks.length; i++) scrollTasks[i]();
  }
  function requestTick() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(runScrollTasks); }
  }
  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", requestTick);

  // Progression (0 → 1) d'un élément : 0 quand son haut est à startRatio
  // de la hauteur d'écran, 1 quand il atteint endRatio
  function progressOf(el, startRatio, endRatio) {
    var rect = el.getBoundingClientRect();
    var vh = window.innerHeight;
    var start = vh * startRatio;
    var end = vh * endRatio;
    return clamp((start - rect.top) / (start - end), 0, 1);
  }


  /* 2. Défilement fluide ---------------------------------------------------- */
  var lenis = null;
  if (!reduceMotion && typeof window.Lenis === "function") {
    lenis = new window.Lenis({ lerp: 0.09 });
    window.loopLenis = lenis;
    lenis.on("scroll", requestTick);
    var raf = function (time) { lenis.raf(time); window.requestAnimationFrame(raf); };
    window.requestAnimationFrame(raf);
  }

  // Liens vers une section de la page (#solution…) : défilement doux,
  // en tenant compte de la hauteur de l'en-tête
  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute("href").slice(1);
    var target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    var headerEl = document.querySelector("[data-header]");
    var offset = headerEl ? -headerEl.offsetHeight : 0;
    if (lenis) lenis.scrollTo(target, { offset: offset, duration: 1.6 });
    else window.scrollTo({ top: target.getBoundingClientRect().top + window.scrollY + offset, behavior: reduceMotion ? "auto" : "smooth" });
    history.replaceState(null, "", "#" + id);
  });


  /* 3. Écran d'introduction ------------------------------------------------- */
  var intro = document.querySelector(".intro");
  if (intro && root.classList.contains("has-intro")) {
    if (lenis) lenis.stop();                         // pas de défilement pendant l'intro
    intro.addEventListener("animationend", function (e) {
      if (e.target !== intro) return;
      intro.remove();
      if (lenis) lenis.start();
    });
  }


  /* 4. En-tête -------------------------------------------------------------- */
  var header = document.querySelector("[data-header]");
  var darkSections = document.querySelectorAll('[data-theme="dark"]');
  var lastY = window.scrollY;
  if (header) {
    onScrollFrame(function () {
      var y = window.scrollY;
      var h = header.offsetHeight;
      header.classList.toggle("is-scrolled", y > 8);

      // Texte blanc quand l'en-tête passe au-dessus d'une section noire
      var dark = false;
      for (var i = 0; i < darkSections.length; i++) {
        var r = darkSections[i].getBoundingClientRect();
        if (r.top <= h / 2 && r.bottom >= h / 2) { dark = true; break; }
      }
      header.classList.toggle("is-dark", dark);

      // Masqué en descendant, réaffiché en remontant
      var goingDown = y > lastY + 4;
      var goingUp = y < lastY - 4;
      if (!document.body.classList.contains("nav-open")) {
        if (goingDown && y > 240) header.classList.add("is-hidden");
        else if (goingUp || y < 240) header.classList.remove("is-hidden");
      }
      if (goingDown || goingUp) lastY = y;

      // Barre de progression de lecture
      var max = document.documentElement.scrollHeight - window.innerHeight;
      header.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
    });
    header.addEventListener("focusin", function () { header.classList.remove("is-hidden"); });
  }


  /* 5. Menu mobile ---------------------------------------------------------- */
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.getElementById("menu");
  if (toggle && menu) {
    var label = toggle.querySelector("[data-label]");
    var setMenu = function (open) {
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      if (label) label.textContent = open ? "Fermer le menu" : "Ouvrir le menu";
      if (lenis) { if (open) lenis.stop(); else lenis.start(); }
    };
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    menu.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && document.body.classList.contains("nav-open")) {
        setMenu(false);
        toggle.focus();
      }
    });
    window.matchMedia("(min-width: 960px)").addEventListener("change", function () { setMenu(false); });
  }

  // Lien du menu correspondant à la section visible
  var navLinks = document.querySelectorAll('.nav-sub a[href^="#"]');
  if (navLinks.length && "IntersectionObserver" in window) {
    var linkFor = {};
    navLinks.forEach(function (a) { linkFor[a.getAttribute("href").slice(1)] = a; });
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = linkFor[entry.target.id];
        if (!link || !entry.isIntersecting) return;
        navLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
        link.setAttribute("aria-current", "true");
        // La rubrique qui contient ce lien est aussi mise en avant
        var top = link.closest(".nav-group").querySelector(".nav-top");
        if (top) top.setAttribute("aria-current", "true");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(linkFor).forEach(function (id) {
      var section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    });
  }


  /* 6. Apparition au défilement --------------------------------------------- */
  // Titres .split : chaque mot est placé dans un cache pour monter à son tour
  document.querySelectorAll(".split").forEach(function (title) {
    var words = title.textContent.trim().split(/\s+/);
    title.textContent = "";
    words.forEach(function (word, i) {
      var outer = document.createElement("span");
      var inner = document.createElement("span");
      outer.className = "w";
      inner.style.setProperty("--wi", i);
      inner.textContent = word;
      outer.appendChild(inner);
      title.appendChild(outer);
      if (i < words.length - 1) title.appendChild(document.createTextNode(" "));
    });
  });

  var revealables = document.querySelectorAll(".reveal, .reveal-line, .split, [data-reveal-self]");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealables.forEach(function (el) { revealObserver.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add("is-visible"); });
  }


  /* 7. Accueil : sortie en douceur ------------------------------------------ */
  var hero = document.querySelector("[data-hero]");
  if (hero && !reduceMotion) {
    onScrollFrame(function () {
      var rect = hero.getBoundingClientRect();
      var p = clamp(-rect.top / (rect.height * 0.9), 0, 1);
      // Sur la racine : le fond de l'accueil et le haut de la section suivante
      // s'éteignent ensemble
      root.style.setProperty("--hp", p.toFixed(4));
    });
  }


  /* 8. Histoire : le logo relie tout ---------------------------------------- */
  var story = document.querySelector("[data-story]");
  if (story && !reduceMotion) {
    var draw = story.querySelector(".story-draw");
    var logo = story.querySelector(".story-logo");
    var lines = story.querySelectorAll(".story-lines li");
    var count = story.querySelector("[data-story-count]");
    var currentLine = -1;

    onScrollFrame(function () {
      var rect = story.getBoundingClientRect();
      var scrollable = rect.height - window.innerHeight;
      var p = clamp(-rect.top / scrollable, 0, 1);

      // 0 → 0,72 : la boucle se dessine · 0,72 → 0,8 : la barre centrale
      // 0,8 → 0,95 : le L et le P apparaissent et forment « LOOP »
      draw.style.setProperty("--s-loop", (1 - clamp(p / 0.72, 0, 1)).toFixed(4));
      draw.style.setProperty("--s-cross", (1 - clamp((p - 0.72) / 0.08, 0, 1)).toFixed(4));
      draw.style.setProperty("--s-lp", (1 - clamp((p - 0.8) / 0.15, 0, 1)).toFixed(4));
      logo.style.setProperty("--sp", clamp(p * 1.4, 0, 1).toFixed(4));
      story.classList.toggle("is-end", p > 0.9);   // masque « Défiler » à la fin

      var index = Math.min(lines.length - 1, Math.floor(p * lines.length * 0.999));
      if (index !== currentLine) {
        currentLine = index;
        lines.forEach(function (li, i) {
          li.classList.toggle("is-current", i === index);
          li.classList.toggle("is-past", i < index);
        });
        if (count) count.textContent = "0" + (index + 1);
      }
    });
  }


  /* 9. Bandeau noir --------------------------------------------------------- */
  var expand = document.querySelector("[data-expand]");
  if (expand && !reduceMotion) {
    onScrollFrame(function () {
      // Carte arrondie quand elle entre à l'écran, pleine largeur aux 2/5
      expand.style.setProperty("--ex", (1 - progressOf(expand, 1, 0.4)).toFixed(4));
    });
  }

  var wordsBlock = document.querySelector("[data-words]");
  if (wordsBlock && !reduceMotion) {
    // Chaque ligne est découpée en mots ; le texte complet reste lisible
    // par les lecteurs d'écran grâce à aria-label.
    var stLines = wordsBlock.querySelectorAll(".st-line");   // nom distinct de « lines » (section 8)
    wordsBlock.setAttribute("aria-label", wordsBlock.textContent.trim().replace(/\s+/g, " "));
    var words = [];
    stLines.forEach(function (line) {
      var parts = line.textContent.trim().split(/\s+/);
      line.textContent = "";
      line.setAttribute("aria-hidden", "true");
      parts.forEach(function (w, i) {
        var span = document.createElement("span");
        span.className = "word";
        span.textContent = w;
        line.appendChild(span);
        if (i < parts.length - 1) line.appendChild(document.createTextNode(" "));
        words.push(span);
      });
    });
    onScrollFrame(function () {
      // Les lignes glissent en place pendant que le bandeau arrive…
      // sur le bandeau entier : les lignes ET le téléphone suivent la même progression
      (wordsBlock.closest(".statement") || wordsBlock).style.setProperty("--st", progressOf(wordsBlock, 1, 0.55).toFixed(4));
      // …puis les mots s'éclairent un à un
      var lit = Math.round(progressOf(wordsBlock, 0.8, 0.4) * words.length);
      words.forEach(function (w, i) { w.classList.toggle("is-lit", i < lit); });
    });
  }


  /* 10. Méthode ------------------------------------------------------------- */
  var method = document.querySelector("[data-method]");
  if (method) {
    var symbol = method.querySelector(".method-symbol");
    var steps = method.querySelectorAll("[data-step]");
    var current = method.querySelector("[data-step-current]");
    var setStep = function (step) {
      steps.forEach(function (s) { s.classList.toggle("is-active", s === step); });
      if (current) current.textContent = step.getAttribute("data-step");
    };
    setStep(steps[0]);

    if (reduceMotion) {
      symbol.style.setProperty("--draw", 0);
      symbol.style.setProperty("--draw-cross", 0);
    } else {
      var list = method.querySelector(".steps");
      onScrollFrame(function () {
        var rect = list.getBoundingClientRect();
        var vh = window.innerHeight;
        var p = clamp((vh * 0.6 - rect.top) / (rect.height - vh * 0.2), 0, 1);
        symbol.style.setProperty("--draw", (1 - Math.min(1, p / 0.85)).toFixed(4));
        symbol.style.setProperty("--draw-cross", (1 - Math.max(0, (p - 0.85) / 0.15)).toFixed(4));
      });
    }

    if ("IntersectionObserver" in window) {
      var stepObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) { if (entry.isIntersecting) setStep(entry.target); });
      }, { rootMargin: "-45% 0px -45% 0px" });
      steps.forEach(function (s) { stepObserver.observe(s); });
    } else {
      steps.forEach(function (s) { s.classList.add("is-active"); });
    }
  }


  /* 11. « Notre solution » : section bloquée, cartes qui arrivent ----------
     Sur grand écran (assez haut pour tout voir), la section reste à l'écran
     pendant le défilement et les six cartes arrivent une à une depuis la
     gauche, le dessous ou la droite. Ailleurs : simple apparition. */
  var pin = document.querySelector("[data-pin]");
  if (pin && !reduceMotion) {
    var cards = pin.querySelectorAll(".feature");
    var pinQuery = window.matchMedia("(min-width: 1024px) and (min-height: 820px)");
    var updatePinMode = function () {
      var on = pinQuery.matches;
      pin.classList.toggle("is-pinned", on);
      if (!on) cards.forEach(function (c) { c.style.removeProperty("--q"); });
    };
    updatePinMode();
    pinQuery.addEventListener("change", function () { updatePinMode(); requestTick(); });

    onScrollFrame(function () {
      if (!pin.classList.contains("is-pinned")) return;
      var rect = pin.getBoundingClientRect();
      var scrollable = rect.height - window.innerHeight;
      var p = clamp(-rect.top / scrollable, 0, 1);
      cards.forEach(function (card, i) {
        // Chaque carte a sa fenêtre d'apparition, décalée de la précédente
        var start = 0.04 + i * 0.1;
        var q = clamp((p - start) / 0.22, 0, 1);
        q = 1 - Math.pow(1 - q, 3);          // ralenti en fin de course
        card.style.setProperty("--q", q.toFixed(4));
      });
    });
  }


  /* 11 bis. « Notre solution » : la rubrique au milieu de l'écran s'allume,
     et le visuel qui reste à l'écran change avec elle. */
  var sol = document.querySelector("[data-sol]");
  if (sol) {
    var solItems = sol.querySelectorAll(".sol-item");
    var solVis = sol.querySelectorAll(".sol-vis");
    var solDots = sol.querySelectorAll(".sol-dots i");
    var solStage = sol.querySelector(".sol-stage");
    var solCurrent = -1;
    var setSol = function (n) {
      if (n === solCurrent) return;
      solCurrent = n;
      solItems.forEach(function (el, i) { el.classList.toggle("is-on", i === n); });
      solVis.forEach(function (el, i) { el.classList.toggle("is-on", i === n); });
      solDots.forEach(function (el, i) { el.classList.toggle("is-on", i === n); });
    };
    setSol(0);
    onScrollFrame(function () {
      // Ligne de lecture : milieu de l'écran, ou milieu de la zone sous le
      // visuel quand celui-ci est en haut (téléphone)
      var vh = window.innerHeight;
      var wide = window.innerWidth >= 960;
      var top = wide ? 0 : solStage.getBoundingClientRect().bottom;
      var line = top + (vh - top) * 0.5;
      var best = 0, dist = Infinity;
      solItems.forEach(function (el, i) {
        var r = el.getBoundingClientRect();
        var d = Math.abs(r.top + r.height / 2 - line);
        if (d < dist) { dist = d; best = i; }
      });
      setSol(best);
    });
  }


  // « Tout ce qu'un ERP peut faire » : la liste s'ouvre quand on y va par le menu
  var caps = document.getElementById("possible");
  if (caps && caps.tagName === "DETAILS") {
    var openCaps = function () { caps.open = true; };
    if (window.location.hash === "#possible") openCaps();
    window.addEventListener("hashchange", function () { if (window.location.hash === "#possible") openCaps(); });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href$="#possible"]');
      if (a) openCaps();
    }, true);
  }


  /* 12. Fenêtre « Demander un devis » --------------------------------------- */
  var quote = document.querySelector("[data-quote-dialog]");
  if (quote && typeof quote.showModal === "function") {
    var formWrap = quote.querySelector("[data-quote-form-wrap]");
    var success = quote.querySelector("[data-quote-success]");
    var form = quote.querySelector("[data-form]");
    var opener = null;

    var openQuote = function () {
      formWrap.hidden = false;
      success.hidden = true;
      quote.classList.remove("is-done");
      quote.showModal();
      document.body.classList.add("quote-open");
      if (lenis) lenis.stop();
      // Laisse le navigateur afficher la fenêtre avant de lancer l'animation
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(function () { quote.classList.add("is-open"); });
      });
    };
    var closeQuote = function () {
      quote.classList.remove("is-open");
      window.setTimeout(function () {
        quote.close();
        document.body.classList.remove("quote-open");
        if (lenis) lenis.start();
        if (opener) opener.focus();
      }, reduceMotion ? 0 : 450);
    };

    // Délégation : fonctionne aussi pour les boutons ajoutés plus tard (page Démo)
    document.addEventListener("click", function (e) {
      var btn = e.target.closest && e.target.closest("[data-quote]");
      if (!btn) return;
      e.preventDefault();
      opener = btn;
      if (document.body.classList.contains("nav-open") && toggle) toggle.click();
      openQuote();
    });
    quote.querySelectorAll("[data-quote-close]").forEach(function (btn) {
      btn.addEventListener("click", closeQuote);
    });
    // Clic sur le fond sombre : fermeture
    quote.addEventListener("click", function (e) { if (e.target === quote) closeQuote(); });
    // Touche Échap : fermeture animée
    quote.addEventListener("cancel", function (e) { e.preventDefault(); closeQuote(); });
    // Arrivée depuis la démo (lien …/#devis) : la fenêtre s'ouvre directement
    if (window.location.hash === "#devis") {
      window.history.replaceState(null, "", window.location.pathname);
      openQuote();
    }

    // --- Envoi du formulaire (FormSubmit) ---
    form.noValidate = true; // validation gérée ici, avec des messages en français
    var status = form.querySelector("[data-form-status]");
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = form.querySelector("[data-submit-label]");
    var messages = {
      nom: "Indiquez votre nom.",
      activite: "Indiquez votre entreprise ou votre activité.",
      email: "Indiquez une adresse email valide (ex. : nom@exemple.fr).",
      message: "Écrivez quelques mots sur votre besoin."
    };

    var showError = function (input, message) {
      var error = document.getElementById("e-" + input.id.replace("f-", ""));
      input.closest(".field").classList.toggle("has-error", Boolean(message));
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (error) error.textContent = message || "";
    };
    var validate = function () {
      var firstInvalid = null;
      form.querySelectorAll("[required]").forEach(function (input) {
        var ok = input.value.trim() !== "" && input.checkValidity();
        showError(input, ok ? "" : messages[input.name]);
        if (!ok && !firstInvalid) firstInvalid = input;
      });
      if (firstInvalid) firstInvalid.focus();
      return !firstInvalid;
    };

    form.addEventListener("input", function (e) {
      if (e.target.closest(".has-error") && e.target.checkValidity() && e.target.value.trim()) showError(e.target, "");
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.textContent = "";
      if (!validate()) return;

      submitBtn.disabled = true;
      submitLabel.textContent = "Envoi en cours…";
      // FormSubmit : la version « ajax » de l'adresse répond sans quitter la page
      var endpoint = form.action.replace("formsubmit.co/", "formsubmit.co/ajax/");
      fetch(endpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
        .then(function (response) {
          if (!response.ok) throw new Error("Erreur " + response.status);
          return response.json();
        })
        .then(function (data) {
          if (data && String(data.success) === "false") throw new Error(data.message || "Refusé");
          form.reset();
          formWrap.hidden = true;
          success.hidden = false;
          quote.classList.add("is-done");
          success.focus();
        })
        .catch(function () {
          status.textContent = "L'envoi n'a pas fonctionné. Réessayez, ou écrivez-nous à simon.scalvini@erp-loop.fr.";
        })
        .finally(function () {
          submitBtn.disabled = false;
          submitLabel.textContent = "Envoyer ma demande";
        });
    });
  }


  /* 14. Exemple concret : démo téléphone ------------------------------------
     Chronologie de ~19 s rejouée en boucle, calculée à partir du temps
     (aucune vidéo : net sur tous les écrans). Ne tourne que si la section
     est visible ; image fixe si l'appareil réduit les animations. */
  var demo = document.querySelector("[data-demo]");
  if (demo) {
    const $ = id => document.getElementById(id), E = x => x < 0 ? 0 : x > 1 ? 1 : 1 - Math.pow(1 - x, 3),
      IO = x => x < 0 ? 0 : x > 1 ? 1 : x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, seg = (t, a, b) => (t - a) / (b - a);
    const views={home:$('ph-v-home'),stock:$('ph-v-stock'),plan:$('ph-v-plan'),dep:$('ph-v-dep')};
const LOOPMS=19000;
function fingerAt(x,y,o,s){const f=$('ph-finger');f.style.left=x+'px';f.style.top=y+'px';f.style.opacity=o;f.style.transform='scale('+s+')';}
function tap(t,at,x,y){const d=t-at; if(d<-500||d>450) return false; const o=d<0?E(seg(d,-500,-150)):1-E(seg(d,120,450)); const s=d<0?1:d<120?0.82:1; fingerAt(x,y,o.toFixed(3),s); return true;}
function render(T){
  const t=T%LOOPMS;
  // vues : position horizontale (glissement)
  const order=['home','stock','plan','dep'];
  // instants de changement de vue
  const sw=[[3900,'home','stock'],[9800,'stock','plan'],[14200,'plan','dep'],[18200,'dep','home']];
  let cur='home',from=null,k=1; for(const [at,a,b] of sw){ if(t>=at){cur=b;from=a;k=IO(seg(t,at,at+550));} }
  if(t<3900){cur='home';from=null;k=1;}
  demo.querySelectorAll('.demo-list li').forEach(li=>li.classList.toggle('is-on',li.dataset.k===cur));
  for(const n of order){const v=views[n]; let x=100; if(n===cur) x=(1-k)*100; else if(n===from) x=-k*30; v.style.transform='translateX('+x+'%)'; v.style.zIndex=n===cur?2:n===from?1:0; v.style.filter=n===from?'brightness('+(1-k*0.15)+')':'none';}
  demo.querySelectorAll('.tab').forEach(tb=>tb.classList.toggle('on',tb.dataset.t===cur));
  $('ph-status').style.color=cur==='home'?'#fff':'#0f1a17';
  // accueil : courbe + compteur
  const lt=t%LOOPMS; $('ph-line').style.strokeDashoffset=(1-E(seg(lt,300,1800))).toFixed(3);
  const val=Math.round(18420*E(seg(lt,200,1500))); $('ph-spend').textContent=val.toLocaleString('fr-FR').replace(/ /g,' ')+' €';
  // notification
  const nIn=E(seg(t,1700,2200)), nOut=E(seg(t,3700,4000)); $('ph-notif').style.transform='translateY('+((-140)*(1-nIn)+(-140)*nOut)+'px)';
  // feuille de commande
  const sIn=IO(seg(t,6200,6750)), sOut=IO(seg(t,9100,9500)); $('ph-sheet').style.transform='translateY('+(110*(1-sIn)+110*sOut)+'%)';
  const q=t<7100?10:t<7400?11:t<7700?12:12; $('ph-qty').textContent=q; $('ph-tot').textContent=(q*32.5).toFixed(2).replace('.',',')+' €';
  const okA=E(seg(t,8250,8550)); $('ph-ok').style.opacity=okA; $('ph-ok').style.transform='scale('+(0.96+0.04*okA)+')';
  // planning : glisser OF-2042 de mardi à mercredi
  const mv=IO(seg(t,11800,12700)); $('ph-blk-move').style.transform='translateX('+(mv*100*0.38/0.38*0.20*100/20)+'%) scale('+(t>11500&&t<12900?1.04:1)+')';
  // dépenses : barres
  demo.querySelectorAll('.b2 i').forEach((b,i)=>{b.style.width=b.dataset.w+'%';b.style.transform='scaleX('+E(seg(t,14600+i*120,15500+i*120)).toFixed(3)+')';});
  // doigt (coordonnées dans l'écran du téléphone)
  const P=fingerAt(0,0,0,1);
  tap(t,3500,186,52)||tap(t,6000,292,182)||tap(t,7050,312,555)||tap(t,7350,312,555)||tap(t,8100,173,646)||tap(t,9600,138,722)||
  (t>11300&&t<12900? (fingerAt(103+E(seg(t,11800,12700))*68, 340, t<11500?E(seg(t,11300,11500)):t>12750?1-E(seg(t,12750,12900)):1, t>11500&&t<12750?0.85:1),true):false)||
  tap(t,14000,231,722)||tap(t,18000,46,722);
}

    window.__demo = render;
    if (reduceMotion) render(5000);
    else {
      let visible = false, startAt = null, running = false;
      const frame = (now) => { if (!visible) { running = false; return; } if (startAt === null) startAt = now;
        render(window.__clock != null ? window.__clock : now - startAt); requestAnimationFrame(frame); };
      new IntersectionObserver((e) => { visible = e[0].isIntersecting; if (visible && !running) { running = true; requestAnimationFrame(frame); } },
        { rootMargin: "100px 0px" }).observe(demo);
      render(0);
    }
  }


  /* 13. Année du pied de page ----------------------------------------------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Premier calcul sans attendre le défilement
  runScrollTasks();
})();
