/* ==========================================================================
   Loop‑BTP · mini-ERP d'une entreprise de gros œuvre (fictive)
   Chantiers, budgets, planning des équipes, matériaux
   ========================================================================== */
import { createApp, esc, eur, num, pct, icon, bars, ring, sum, clamp, uid, draggable } from "./core.js";
import { addAchats } from "./achats.js";
const DAY_A = 864e5;

/* Semaines affichées dans le planning : à partir de la semaine en cours */
const WEEKS = 10;
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
}
const week0 = isoWeek(new Date());
const weekLabel = (i) => "S" + (((week0 - 1 + i) % 52) + 1);

const spent = (c) => sum(c.dep, (d) => d.m);
const used = (c) => spent(c) / c.budget;
const tone = (r) => (r >= 0.9 ? "red" : r >= 0.75 ? "orange" : "green");
const low = (m) => m.q < m.seuil;
function conflicts(S) {
  const out = [];
  for (const a of S.bars) for (const b of S.bars) {
    if (a.id >= b.id || a.team !== b.team) continue;
    if (a.start < b.start + b.len && b.start < a.start + a.len) out.push([a, b]);
  }
  return out;
}
const chName = (S, id) => S.chantiers.find((c) => c.id === id)?.nom || "";
const inConflict = (S, bar) => conflicts(S).some(([a, b]) => a.id === bar.id || b.id === bar.id);

const cfg = {
  id: "btp",
  name: "Loop‑BTP",
  sector: "Gros œuvre · 24 salariés",
  icon: "site",
  accent: "#f5a524",
  layout: "top",
  pitch: "Chantiers, budgets, équipes et matériaux.",
  accentInk: "#111",
  user: { name: "Karim Benali", role: "Conducteur de travaux", initials: "KB" },
  finish: "Budgets suivis au centime, équipes sans conflit, matériaux commandés à temps : c'est votre quotidien de chantier, en un seul outil.",

  initial: () => ({
    chantiers: [
      { id: "C1", nom: "Résidence Les Tilleuls", client: "SCI Horizon", ville: "Lyon 8e", lots: "18 logements", budget: 412000, vente: 486000, av: 62,
        dep: [
          { id: "d1", l: "Terrassement et fondations", c: "Sous-traitance", m: 68000 },
          { id: "d2", l: "Béton prêt à l'emploi (lots 1 à 6)", c: "Matériaux", m: 92400 },
          { id: "d3", l: "Acier HA et treillis", c: "Matériaux", m: 41600 },
          { id: "d4", l: "Main d'œuvre équipe A (oct. – nov.)", c: "Main d'œuvre", m: 118000 },
          { id: "d5", l: "Location grue à tour", c: "Matériel", m: 27500 },
          { id: "d6", l: "Coffrages et étaiement", c: "Matériel", m: 8500 },
        ] },
      { id: "C2", nom: "Rénovation école Jules-Ferry", client: "Mairie de Villeurbanne", ville: "Villeurbanne", lots: "Désamiantage, maçonnerie", budget: 186000, vente: 219000, av: 35,
        dep: [
          { id: "d7", l: "Désamiantage (sous-traitant certifié)", c: "Sous-traitance", m: 38500 },
          { id: "d8", l: "Main d'œuvre équipe B", c: "Main d'œuvre", m: 26800 },
          { id: "d9", l: "Échafaudages", c: "Matériel", m: 6000 },
        ] },
      { id: "C3", nom: "Maison individuelle Perret", client: "M. et Mme Perret", ville: "Écully", lots: "Maison 140 m²", budget: 238000, vente: 276000, av: 88,
        dep: [
          { id: "d10", l: "Gros œuvre complet", c: "Main d'œuvre", m: 121000 },
          { id: "d11", l: "Matériaux de structure", c: "Matériaux", m: 64900 },
          { id: "d12", l: "Charpente (sous-traitance)", c: "Sous-traitance", m: 29000 },
        ] },
      { id: "C4", nom: "Extension entrepôt Ducros", client: "Ducros Logistique", ville: "Saint-Priest", lots: "1 200 m² de dallage", budget: 540000, vente: 628000, av: 12,
        dep: [
          { id: "d13", l: "Études de sol et implantation", c: "Sous-traitance", m: 14200 },
          { id: "d14", l: "Terrassement", c: "Sous-traitance", m: 34000 },
        ] },
    ],
    teams: ["Équipe A", "Équipe B", "Équipe C", "Électricité (s.-t.)"],
    bars: [
      { id: "b1", team: 0, ch: "C1", start: 0, len: 5 },
      { id: "b2", team: 0, ch: "C4", start: 6, len: 4 },
      { id: "b3", team: 1, ch: "C1", start: 1, len: 4 },
      { id: "b4", team: 1, ch: "C2", start: 3, len: 3 },
      { id: "b5", team: 2, ch: "C3", start: 0, len: 3 },
      { id: "b6", team: 2, ch: "C2", start: 4, len: 4 },
      { id: "b7", team: 3, ch: "C3", start: 2, len: 2 },
      { id: "b8", team: 3, ch: "C1", start: 5, len: 3 },
    ],
    mat: [
      { id: "m1", n: "Ciment CEM II 35 kg", u: "sacs", q: 42, seuil: 80, f: "Point.P", pu: 9.4 },
      { id: "m2", n: "Treillis soudé ST25", u: "panneaux", q: 18, seuil: 25, f: "Gedimat", pu: 38 },
      { id: "m3", n: "Parpaings 20 × 20 × 50", u: "unités", q: 1150, seuil: 600, f: "Point.P", pu: 1.45 },
      { id: "m4", n: "Plaques de plâtre BA13", u: "plaques", q: 260, seuil: 120, f: "Gedimat", pu: 6.9 },
      { id: "m5", n: "Sable 0/4", u: "tonnes", q: 14, seuil: 10, f: "Carrières du Rhône", pu: 32 },
      { id: "m6", n: "Gaine ICTA 20", u: "couronnes", q: 9, seuil: 6, f: "Rexel", pu: 24 },
    ],
    steps: {},
  }),

  notifs: () => [
    { text: "Maison Perret : 90 % du budget consommé", tone: "warn", sub: "Budget" },
    { text: "Ciment CEM II sous le seuil (42 sacs)", tone: "warn", sub: "Matériaux" },
    { text: "Rapport hebdomadaire envoyé à SCI Horizon", tone: "ok", sub: "Automatique" },
  ],

  automations: [
    { id: "budget", icon: "euro", name: "Alerte budget", when: "un chantier dépasse 90 % de son budget", then: "alerte au conducteur de travaux et email au gérant" },
    { id: "situation", icon: "receipt", name: "Factures de situation", when: "l'avancement passe 25, 50, 75 ou 100 %", then: "la facture de situation est préparée, prête à envoyer" },
    { id: "stock", icon: "box", name: "Réapprovisionnement", when: "un matériau passe sous son seuil", then: "la commande est préparée chez le fournisseur habituel" },
    { id: "planning", icon: "calendar", name: "Conflits de planning", when: "une équipe est prévue sur deux chantiers en même temps", then: "alerte immédiate, avec le conflit surligné" },
    { id: "rapport", icon: "send", name: "Rapport client", when: "chaque vendredi à 17 h", then: "un rapport d'avancement avec photos est envoyé à chaque client" },
  ],

  views: [
    /* ---------------------------------------------------------------- */
    {
      id: "home", label: "Tableau de bord", short: "Accueil", icon: "grid", title: "Tableau de bord",
      sub: () => "Vue d'ensemble de vos chantiers",
      render(S) {
        const C = S.chantiers;
        const alerts = [
          ...C.filter((c) => used(c) >= 0.9).map((c) => ({ i: "euro", t: "red", b: `${c.nom} : ${pct(used(c) * 100)} du budget`, s: `Reste ${eur(c.budget - spent(c))} pour ${100 - c.av} % du chantier`, go: "chantiers", ui: { sel: c.id } })),
          ...conflicts(S).map(([a, b]) => ({ i: "calendar", t: "orange", b: `${S.teams[a.team]} prévue sur deux chantiers`, s: `${chName(S, a.ch)} et ${chName(S, b.ch)}`, go: "planning" })),
          ...S.mat.filter(low).map((m) => ({ i: "box", t: "orange", b: `${m.n} : stock bas`, s: m.cmd ? "Commande en cours" : `${num(m.q)} ${m.u}, seuil ${num(m.seuil)}`, go: "stock" })),
        ];
        return `
        <div class="hello"><h2>Bonjour Karim.</h2><p>${C.length} chantiers en cours · ${alerts.length ? alerts.length + " points à surveiller" : "tout est sous contrôle"}.</p></div>
        <div class="kpis">
          <div class="card kpi"><p class="kpi-label">${icon("site")}Chantiers en cours</p><p class="kpi-value">${C.length}</p><p class="kpi-sub">Avancement moyen ${pct(sum(C, (c) => c.av) / C.length)}</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("euro")}Montant signé</p><p class="kpi-value">${eur(sum(C, (c) => c.vente))}</p><p class="kpi-sub"><span class="up">+12 %</span> sur un an</p></div>
          <div class="card kpi" data-kpi="spent"><p class="kpi-label">${icon("chart")}Dépensé à ce jour</p><p class="kpi-value">${eur(sum(C, spent))}</p><p class="kpi-sub">sur ${eur(sum(C, (c) => c.budget))} de budget</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("trophy")}Marge prévue</p><p class="kpi-value">${eur(sum(C, (c) => c.vente - c.budget))}</p><p class="kpi-sub">soit ${pct((sum(C, (c) => c.vente - c.budget) / sum(C, (c) => c.vente)) * 100)} du montant signé</p></div>
        </div>
        <div class="cols" style="margin-top:14px">
          <div class="card">
            <div class="card-head"><div><h3>Budget et dépenses par chantier</h3><p>Mis à jour à chaque dépense saisie</p></div><div class="legend"><span><i style="background:var(--ink)"></i>Budget</span><span><i style="background:var(--ac)"></i>Dépensé</span></div></div>
            <div class="card-pad">${bars(C.map((c) => ({ label: c.nom.split(" ").slice(-1)[0], a: c.budget, b: spent(c) })))}</div>
          </div>
          <div class="card">
            <div class="card-head"><div><h3>À surveiller</h3><p>Détecté automatiquement</p></div><span class="badge ${alerts.length ? "badge--red" : "badge--green"}">${alerts.length}</span></div>
            <div class="list">${alerts.length ? alerts.map((a) => `
              <div class="row is-click" data-go="${a.go}" ${a.ui ? `data-ui='${JSON.stringify(a.ui)}'` : ""}><span class="row-ico row-ico--${a.t}">${icon(a.i)}</span><div class="row-main"><b>${esc(a.b)}</b><span>${esc(a.s)}</span></div>${icon("right")}</div>`).join("") : `<p class="empty">Aucune alerte. 👌</p>`}
            </div>
          </div>
        </div>`;
      },
      mount(el) { el.querySelectorAll(".row > svg").forEach((s) => (s.style.cssText = "width:16px;height:16px;color:var(--ink-3)")); },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "chantiers", label: "Chantiers", icon: "site", title: "Chantiers",
      sub: () => "Budget, dépenses et avancement",
      count: (S) => S.chantiers.filter((c) => used(c) >= 0.9).length,
      render(S, app) {
        const c = S.chantiers.find((x) => x.id === app.ui.sel);
        if (!c) return `
          <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr))">
          ${S.chantiers.map((c) => {
            const r = used(c);
            return `<button class="card card-pad ch-card" type="button" data-act="open" data-id="${c.id}">
              <div style="display:flex;justify-content:space-between;gap:10px;align-items:flex-start">
                <div style="text-align:left;min-width:0"><b style="display:block;font-size:16px;letter-spacing:-.01em">${esc(c.nom)}</b><span class="small muted">${esc(c.client)} · ${esc(c.ville)}</span></div>
                <span class="badge badge--${tone(r)}">${pct(r * 100)}</span>
              </div>
              <div class="ch-meter"><span>Avancement</span><b>${c.av} %</b></div><div class="bar"><i style="width:${c.av}%"></i></div>
              <div class="ch-meter"><span>Budget consommé</span><b>${eur(spent(c))} / ${eur(c.budget)}</b></div><div class="bar bar--${tone(r)}"><i style="width:${clamp(r * 100, 0, 100)}%"></i></div>
            </button>`;
          }).join("")}
          </div>`;
        const r = used(c);
        return `
          <button class="back-link" type="button" data-act="close">${icon("left")}Tous les chantiers</button>
          <div class="hello"><h2>${esc(c.nom)}</h2><p>${esc(c.client)} · ${esc(c.ville)} · ${esc(c.lots)}</p></div>
          <div class="cols">
            <div class="grid">
              <div class="card card-pad ch-rings">
                ${ring(c.av, { label: c.av + " %", sub: "avancement", color: "var(--ink)" })}
                ${ring(r * 100, { label: pct(r * 100), sub: "du budget", color: `var(--${tone(r)})` })}
                <div class="ch-rings-txt">
                  <p class="small muted">Reste disponible</p><p class="kpi-value" style="margin:2px 0 10px">${eur(c.budget - spent(c))}</p>
                  <label class="small muted" for="av">Mettre à jour l'avancement</label>
                  <input id="av" type="range" min="0" max="100" step="5" value="${c.av}" data-change="avance" data-id="${c.id}">
                </div>
              </div>
              <div class="card">
                <div class="card-head"><div><h3>Dépenses</h3><p>${c.dep.length} lignes · ${eur(spent(c))}</p></div></div>
                <div class="table-wrap"><table class="t">
                  <thead><tr><th>Libellé</th><th>Catégorie</th><th class="r">Montant</th></tr></thead>
                  <tbody>${c.dep.map((d) => `<tr class="${d.fresh ? "is-new" : ""}"><td>${esc(d.l)}</td><td><span class="badge badge--plain">${esc(d.c)}</span></td><td class="r">${eur(d.m)}</td></tr>`).join("")}</tbody>
                </table></div>
              </div>
            </div>
            <form class="card card-pad form" data-act="addDep" data-id="${c.id}" data-form-dep>
              <div><h3 style="font-size:15px">Ajouter une dépense</h3><p class="small muted">Le budget et le tableau de bord se mettent à jour tout de suite.</p></div>
              <div class="chips"><button class="chip" type="button" data-act="prefill" data-l="Livraison béton C25/30 (dalle R+3)" data-c="Matériaux" data-m="14800">${icon("plus")}Livraison béton <b>14 800 €</b></button><button class="chip" type="button" data-act="prefill" data-l="Location nacelle 2 semaines" data-c="Matériel" data-m="1900">${icon("plus")}Nacelle <b>1 900 €</b></button></div>
              <div class="field"><label for="dl">Libellé</label><input class="input" id="dl" name="l" required placeholder="Ex. : Livraison béton"></div>
              <div class="form-row">
                <div class="field"><label for="dc">Catégorie</label><select class="input" id="dc" name="c"><option>Matériaux</option><option>Main d'œuvre</option><option>Matériel</option><option>Sous-traitance</option></select></div>
                <div class="field"><label for="dm">Montant (€)</label><input class="input" id="dm" name="m" type="number" min="1" step="1" required inputmode="numeric"></div>
              </div>
              <button class="btn btn--block" type="submit">${icon("plus")}Ajouter la dépense</button>
              <p class="small muted">Astuce : sur le chantier, la photo du bon de livraison suffit. L'IA lit le montant et remplit la ligne.</p>
            </form>
          </div>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "planning", label: "Planning", icon: "calendar", title: "Planning des équipes",
      sub: () => `Semaines ${weekLabel(0)} à ${weekLabel(WEEKS - 1)}`,
      count: (S) => conflicts(S).length,
      render(S) {
        const cf = conflicts(S);
        const color = { C1: "#111111", C2: "#6b6b6b", C3: "var(--ac)", C4: "#b8b8b2" };
        const ink = { C1: "#fff", C2: "#fff", C3: "var(--ac-ink)", C4: "#111" };
        return `
        <div class="toolbar">
          <p class="grow small muted">${icon("move").replace("<svg", '<svg style="display:inline;width:15px;height:15px;vertical-align:-3px;margin-right:6px"')}Glissez une barre pour déplacer une équipe d'une semaine à l'autre.</p>
          ${cf.length ? `<span class="badge badge--red">${cf.length} conflit${cf.length > 1 ? "s" : ""}</span>` : `<span class="badge badge--green">Aucun conflit</span>`}
        </div>
        <div class="card gantt-card"><div class="gantt" style="--n:${WEEKS}">
          <div class="g-head"><span></span>${Array.from({ length: WEEKS }, (_, i) => `<span class="${i === 0 ? "is-now" : ""}">${weekLabel(i)}</span>`).join("")}</div>
          ${S.teams.map((t, ti) => `
            <div class="g-row"><span class="g-team">${esc(t)}</span><div class="g-track" data-team="${ti}">
              ${S.bars.filter((b) => b.team === ti).map((b) => `<div class="g-bar ${inConflict(S, b) ? "is-conflict" : ""}" data-bar="${b.id}" style="left:calc(${b.start} * 100% / var(--n));width:calc(${b.len} * 100% / var(--n));background:${color[b.ch]};color:${ink[b.ch]}" title="${esc(chName(S, b.ch))}"><span>${esc(chName(S, b.ch))}</span></div>`).join("")}
            </div></div>`).join("")}
        </div></div>
        <div class="legend" style="flex-wrap:wrap;margin-top:12px">${S.chantiers.map((c) => `<span><i style="background:${color[c.id]};border:1px solid var(--line-2)"></i>${esc(c.nom)}</span>`).join("")}</div>
        ${cf.length ? `<div class="card" style="margin-top:14px">${cf.map(([a, b]) => `<div class="row"><span class="row-ico row-ico--red">${icon("alert")}</span><div class="row-main"><b>${esc(S.teams[a.team])} est prévue sur deux chantiers</b><span>${esc(chName(S, a.ch))} et ${esc(chName(S, b.ch))}, semaine${Math.min(a.start + a.len, b.start + b.len) - Math.max(a.start, b.start) > 1 ? "s" : ""} ${weekLabel(Math.max(a.start, b.start))}${Math.min(a.start + a.len, b.start + b.len) - Math.max(a.start, b.start) > 1 ? " à " + weekLabel(Math.min(a.start + a.len, b.start + b.len) - 1) : ""}</span></div></div>`).join("")}</div>` : ""}`;
      },
      mount(el, app) {
        el.querySelectorAll(".g-bar").forEach((bar) => {
          const b = app.S.bars.find((x) => x.id === bar.dataset.bar);
          const track = bar.parentElement;
          let col = 0;
          draggable(bar, {
            axis: "x",
            onStart() { col = track.getBoundingClientRect().width / WEEKS; },
            onMove(dx) {
              const d = clamp(Math.round(dx / col), -b.start, WEEKS - b.len - b.start);
              bar.style.transform = `translateX(${dx}px)`;
              bar.dataset.shift = d;
            },
            onEnd() {
              const d = +(bar.dataset.shift || 0);
              bar.style.transform = "";
              if (!d) return;
              const had = conflicts(app.S).length;
              app.update((S) => { S.bars.find((x) => x.id === b.id).start += d; });
              const now = conflicts(app.S).length;
              if (had && !now) { app.toast("Planning sans conflit", "Les équipes concernées sont prévenues par SMS.", "ok"); app.log("planning", `Équipes prévenues du nouveau planning (${chName(app.S, b.ch)})`); app.emit("planning:ok"); }
              else if (now > had && app.auto("planning")) { app.toast("Attention : nouveau conflit", "Cette équipe est déjà prise cette semaine-là.", "warn"); }
            },
          });
        });
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "stock", label: "Matériaux", icon: "box", title: "Matériaux",
      sub: () => "Stock du dépôt et commandes",
      count: (S) => S.mat.filter((m) => low(m) && !m.cmd).length,
      render(S) {
        return `
        <div class="kpis" style="margin-bottom:14px">
          <div class="card kpi"><p class="kpi-label">${icon("box")}Articles suivis</p><p class="kpi-value">${S.mat.length}</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("alert")}Sous le seuil</p><p class="kpi-value">${S.mat.filter(low).length}</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("truck")}Commandes en cours</p><p class="kpi-value">${S.mat.filter((m) => m.cmd).length}</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("euro")}Valeur du stock</p><p class="kpi-value">${eur(sum(S.mat, (m) => m.q * m.pu))}</p></div>
        </div>
        <div class="card"><div class="table-wrap"><table class="t">
          <thead><tr><th>Matériau</th><th>Stock</th><th>Seuil</th><th>Fournisseur</th><th class="r"></th></tr></thead>
          <tbody>${S.mat.map((m) => `
            <tr class="${low(m) && !m.cmd ? "is-alert" : ""}">
              <td><b>${esc(m.n)}</b><div class="bar ${low(m) ? "bar--red" : "bar--green"}" style="margin-top:6px;max-width:180px"><i style="width:${clamp((m.q / (m.seuil * 2)) * 100, 4, 100)}%"></i></div></td>
              <td class="num">${num(m.q)} ${esc(m.u)}</td>
              <td class="num muted">${num(m.seuil)}</td>
              <td>${esc(m.f)}</td>
              <td class="r">${m.cmd ? `<div style="display:grid;gap:6px;justify-items:end"><span class="badge badge--blue">Livraison ${esc(m.cmd.eta)}</span><button class="btn btn--ghost btn--sm" type="button" data-act="receive" data-id="${m.id}">Réceptionner</button></div>`
                : low(m) ? `<button class="btn btn--ac btn--sm" type="button" data-act="order" data-id="${m.id}">${icon("truck")}Commander</button>` : `<span class="badge badge--green">OK</span>`}</td>
            </tr>`).join("")}
          </tbody></table></div></div>`;
      },
    },
  ],

  actions: {
    open(app, d) { app.ui.sel = d.id; app.render(); window.scrollTo({ top: 0 }); document.querySelector(".app").scrollTop = 0; app.emit("chantier:open", { id: d.id }); },
    close(app) { app.ui.sel = null; app.render(); },
    prefill(app, d, el) {
      const f = el.closest("form");
      f.l.value = d.l; f.c.value = d.c; f.m.value = d.m;
      f.querySelector('[type="submit"]').focus();
    },
    addDep(app, data, form) {
      const id = form.dataset.id;
      const m = Math.round(+data.m);
      if (!data.l || !(m > 0)) return;
      let crossed = false, c;
      app.update((S) => {
        c = S.chantiers.find((x) => x.id === id);
        const before = used(c);
        c.dep.forEach((x) => delete x.fresh);
        c.dep.push({ id: uid("d"), l: data.l, c: data.c, m, fresh: true });
        crossed = before < 0.9 && used(c) >= 0.9;
      });
      app.toast("Dépense ajoutée", `${eur(m)} sur ${c.nom}`);
      if (crossed && app.auto("budget")) {
        app.notify(`${c.nom} : ${pct(used(c) * 100)} du budget consommé`, "bad", "Budget");
        app.log("budget", `Alerte budget envoyée au gérant : ${c.nom} à ${pct(used(c) * 100)}`);
        setTimeout(() => app.toast("Alerte budget", `${c.nom} atteint ${pct(used(c) * 100)} de son budget. Le gérant est prévenu.`, "warn"), 700);
      }
      app.emit("depense:add", { id, m });
    },
    avance(app, v, el) {
      const id = el.dataset.id;
      let from, c;
      app.update((S) => { c = S.chantiers.find((x) => x.id === id); from = c.av; c.av = +v; });
      const step = [25, 50, 75, 100].find((s) => from < s && +v >= s);
      if (step && app.auto("situation")) {
        const amount = Math.round((c.vente * 0.25) / 10) * 10;
        app.toast(`Facture de situation n°${step / 25} préparée`, `${c.client} · ${eur(amount)} · prête à envoyer`, "ok");
        app.log("situation", `Facture de situation n°${step / 25} préparée pour ${c.client} (${eur(amount)})`);
        app.notify(`Facture de situation prête : ${c.nom}`, "ok", "Facturation");
      }
      app.emit("avance", { id, v: +v });
    },
    order(app, d) {
      const m = app.S.mat.find((x) => x.id === d.id);
      const q = Math.ceil((m.seuil * 2 - m.q) / 10) * 10;
      app.modal(`
        <form data-act="orderOk" data-id="${m.id}">
          <div class="modal-head"><div><h2>Commander : ${esc(m.n)}</h2><p>${app.auto("stock") ? "Commande préparée automatiquement. Vérifiez et validez." : "Choisissez la quantité et le fournisseur."}</p></div><button class="modal-x" type="button" data-close aria-label="Fermer">${icon("x")}</button></div>
          <div class="modal-body form">
            <div class="form-row">
              <div class="field"><label for="oq">Quantité (${esc(m.u)})</label><input class="input" id="oq" name="q" type="number" min="1" value="${q}" inputmode="numeric"></div>
              <div class="field"><label for="ol">Livrer à</label><select class="input" id="ol" name="l"><option>Dépôt de Vénissieux</option>${app.S.chantiers.map((c) => `<option>${esc(c.nom)}</option>`).join("")}</select></div>
            </div>
            <div class="field"><span class="lbl">Fournisseur</span>
              <div class="grid" style="gap:8px">
                ${[[m.f, m.pu, "demain", true], ["Chausson Matériaux", m.pu * 0.96, "dans 3 jours"], ["Bigmat", m.pu * 1.04, "demain"]].map(([f, pu, eta, def], i) => `
                  <label class="opt"><input type="radio" name="f" value="${esc(f)}|${eta}" ${def ? "checked" : ""}><span><b>${esc(f)}</b><small>${eur(pu, true)} / unité · livraison ${eta}${def ? " · habituel" : ""}</small></span></label>`).join("")}
              </div>
            </div>
          </div>
          <div class="modal-foot"><button class="btn btn--ghost" type="button" data-close>Annuler</button><button class="btn btn--ac" type="submit">${icon("send")}Envoyer la commande</button></div>
        </form>`);
    },
    orderOk(app, data, form) {
      const [f, eta] = data.f.split("|");
      app.update((S) => { const m = S.mat.find((x) => x.id === form.dataset.id); m.cmd = { q: +data.q, f, eta }; });
      app.closeModal();
      app.toast("Commande envoyée", `${f} · livraison ${eta}`, "ok");
      app.emit("stock:order");
    },
    receive(app, d) {
      app.update((S) => { const m = S.mat.find((x) => x.id === d.id); m.q += m.cmd.q; m.cmd = null; });
      app.toast("Livraison réceptionnée", "Le stock est à jour.", "ok");
    },
  },

  missions: [
    { id: "m1", title: "Ouvrez le chantier « Résidence Les Tilleuls »", done: "Chantier ouvert", ev: "chantier:open", test: (d) => d.id === "C1", view: "chantiers", target: '[data-act="open"][data-id="C1"]',
      hint: "Dans <b>Chantiers</b>, touchez la carte <b>Résidence Les Tilleuls</b> : vous voyez son budget, ses dépenses et son avancement." },
    { id: "m2", title: "Ajoutez la livraison de béton (14 800 €)", done: "Dépense ajoutée, budget mis à jour", ev: "depense:add", test: (d) => d.id === "C1", view: "chantiers", target: (S, app) => (app.ui.sel === "C1" ? '[data-act="prefill"]' : '[data-act="open"][data-id="C1"]'),
      hint: "Touchez la suggestion <b>Livraison béton</b>, puis <b>Ajouter la dépense</b>. Regardez le budget : une alerte part toute seule au gérant." },
    { id: "m3", title: "Réglez le conflit de planning", done: "Planning sans conflit", ev: "planning:ok", view: "planning", target: ".g-bar.is-conflict",
      hint: "L'<b>Équipe B</b> est prévue sur deux chantiers à la fois. <b>Glissez</b> une des barres rouges vers la droite pour libérer l'équipe." },
    { id: "m4", title: "Commandez le ciment manquant", done: "Commande envoyée au fournisseur", ev: "stock:order", view: "stock", target: '[data-act="order"]',
      hint: "Le ciment est sous son seuil. Touchez <b>Commander</b> : la commande est déjà préparée, il ne reste qu'à valider." },
    { id: "m5", title: "Demandez à l'IA quels chantiers dépassent leur budget", done: "L'assistant vous a répondu", ev: "ai:ask", test: (d) => d.intent === "budget", target: '[data-core="ai"]',
      hint: "Ouvrez l'<b>Assistant IA</b> en haut de l'écran et demandez : <b>« Quels chantiers dépassent leur budget ? »</b>" },
  ],

  ai: {
    placeholder: "Quels chantiers dépassent leur budget ?",
    suggestions: ["Quels chantiers dépassent leur budget ?", "Que dois-je commander ?", "Va-t-il pleuvoir cette semaine ?", "Résume ma semaine"],
    intents: [
      { id: "budget", match: ["budget", "depass", "depens", "cout"], answer: (S) => {
        const list = [...S.chantiers].sort((a, b) => used(b) - used(a));
        const hot = list.filter((c) => used(c) >= 0.85);
        return `${hot.length ? `<b>${hot.length} chantier${hot.length > 1 ? "s" : ""}</b> approche${hot.length > 1 ? "nt" : ""} ou dépasse${hot.length > 1 ? "nt" : ""} le budget :` : "Aucun chantier ne dépasse son budget."}<ul>${list.map((c) => `<li>${esc(c.nom)} : <b>${pct(used(c) * 100)}</b> consommé pour ${c.av} % d'avancement</li>`).join("")}</ul>${hot.length ? `Le plus à risque : <b>${esc(hot[0].nom)}</b>. Il reste ${eur(hot[0].budget - spent(hot[0]))} pour ${100 - hot[0].av} % du chantier.` : ""}<br><button class="btn btn--sm" type="button" data-go="chantiers">Voir les chantiers</button>`;
      } },
      { id: "stock", match: ["command", "stock", "materi", "ciment", "manque"], answer: (S) => {
        const l = S.mat.filter(low);
        return l.length ? `Il manque <b>${l.length} matériau${l.length > 1 ? "x" : ""}</b> :<ul>${l.map((m) => `<li>${esc(m.n)} : ${num(m.q)} ${esc(m.u)} (seuil ${num(m.seuil)})${m.cmd ? " · <i>déjà commandé</i>" : ""}</li>`).join("")}</ul>Les commandes sont préparées chez vos fournisseurs habituels.<br><button class="btn btn--sm" type="button" data-go="stock">Valider les commandes</button>` : "Tous les matériaux sont au-dessus de leur seuil. 👍";
      } },
      { id: "meteo", match: ["pluie", "pleuv", "meteo", "temps"], answer: () => `Météo Lyon : <b>pluie forte jeudi</b> (12 mm). Le coulage de la dalle R+3 aux <b>Tilleuls</b> est prévu ce jour-là.<br>Je vous propose de l'avancer à mercredi : l'équipe A et la centrale à béton sont disponibles. <br><button class="btn btn--sm btn--ac" type="button" data-act="aiMeteo">Décaler à mercredi</button>` },
      { id: "semaine", match: ["resum", "semaine", "journee", "aujourd", "faire"], answer: (S) => `Votre semaine en bref :<ul><li><b>${S.chantiers.filter((c) => used(c) >= 0.9).length}</b> chantier(s) au-dessus de 90 % du budget</li><li><b>${conflicts(S).length}</b> conflit(s) de planning</li><li><b>${S.mat.filter((m) => low(m) && !m.cmd).length}</b> matériau(x) à commander</li><li>Vendredi 17 h : rapports clients envoyés automatiquement</li></ul>` },
      { id: "marge", match: ["marge", "rentab", "gagn", "benef"], answer: (S) => `Marge prévue par chantier :<ul>${S.chantiers.map((c) => `<li>${esc(c.nom)} : <b>${eur(c.vente - c.budget)}</b> (${pct(((c.vente - c.budget) / c.vente) * 100)})</li>`).join("")}</ul>` },
      { id: "planning", match: ["planning", "equipe", "conflit", "qui"], answer: (S) => { const cf = conflicts(S); return cf.length ? `Attention : ${cf.map(([a, b]) => `<b>${esc(S.teams[a.team])}</b> est prévue sur ${esc(chName(S, a.ch))} et ${esc(chName(S, b.ch))}`).join(" ; ")}.<br><button class="btn btn--sm" type="button" data-go="planning">Ouvrir le planning</button>` : "Le planning est propre : aucune équipe n'est prévue à deux endroits."; } },
    ],
    fallback: "Je peux vous répondre sur les budgets, le planning, les matériaux, la météo de vos chantiers ou résumer votre semaine.",
  },

  search(S) {
    return [
      ...S.chantiers.map((c) => ({ group: "Chantiers", label: c.nom, sub: c.client, icon: "site", keys: c.ville, run: (app) => { app.ui.sel = c.id; app.go("chantiers"); app.emit("chantier:open", { id: c.id }); } })),
      ...S.mat.map((m) => ({ group: "Matériaux", label: m.n, sub: `${num(m.q)} ${m.u}`, icon: "box", run: (app) => app.go("stock") })),
    ];
  },
};

cfg.actions.aiMeteo = (app) => {
  app.toast("Coulage avancé à mercredi", "Équipe A et centrale à béton prévenues.", "ok");
  app.log("planning", "Coulage de la dalle des Tilleuls avancé à mercredi (pluie jeudi)");
};

/* Scénario joué automatiquement (démo visuelle) */
const col = (el) => el.parentElement.getBoundingClientRect().width / WEEKS;
cfg.script = [
  { title: "Tous vos chantiers sur un seul écran", text: "Budgets, dépenses, marge et alertes : le tableau de bord se remplit tout seul à partir de ce que l'équipe saisit.",
    steps: [{ hover: ".kpi", wait: 900 }, { hover: '[data-kpi="spent"]', wait: 900 }, { hover: ".chart", wait: 1100 }, { hover: ".row.is-click", wait: 1200 }] },
  { title: "Une dépense saisie, le budget suit", text: "Sur le chantier, on ajoute la livraison de béton. Le budget se met à jour et <b>une alerte part toute seule</b> au gérant dès 90 %.",
    steps: [{ go: "chantiers", wait: 900 }, { click: '[data-act="open"][data-id="C1"]', wait: 1100 }, { click: '[data-act="prefill"]', wait: 700 }, { click: "form[data-form-dep] button[type=submit]", wait: 2600 }] },
  { title: "Les factures de situation se préparent seules", text: "L'avancement passe à 75 % : la facture de situation est <b>prête à envoyer</b>, sans rien ressaisir.",
    steps: [{ range: ["#av", 75], wait: 2600 }] },
  { title: "Un conflit d'équipe ? On le voit, on le règle", text: "L'équipe B est prévue sur deux chantiers à la fois. Un glisser suffit, et les équipes sont <b>prévenues par SMS</b>.",
    steps: [{ go: "planning", wait: 1300 }, { hover: ".g-bar.is-conflict", wait: 1000 }, { drag: ['[data-bar="b4"]', (el) => col(el) * 2], wait: 2600 }] },
  { title: "Les matériaux ne manquent plus", text: "Le ciment passe sous son seuil : <b>la commande est déjà préparée</b> chez le fournisseur habituel. Il reste à valider.",
    steps: [{ go: "stock", wait: 1200 }, { click: '[data-act="order"]', wait: 1400 }, { click: "dialog.modal button[type=submit]", wait: 2200 }] },
  { title: "Une IA qui connaît vos chantiers", text: "On lui parle en français. Elle répond avec <b>vos vrais chiffres</b> et peut agir à votre place.",
    steps: [{ ask: "Quels chantiers dépassent leur budget ?", wait: 3800 }, { closeAI: true, wait: 500 }, { ask: "Va-t-il pleuvoir cette semaine ?", wait: 3000 }, { click: '[data-act="aiMeteo"]', wait: 2200 }, { closeAI: true, wait: 400 }] },
  { title: "Tout ce qui se répète est automatisé", text: "Alertes, factures, commandes, rapports clients : chaque règle travaille pour vous, et <b>tout est tracé</b> dans le journal.",
    steps: [{ go: "auto", wait: 1500 }, { hover: ".switch", wait: 1200 }, { scroll: ".card:nth-child(2) .list", wait: 2400 }] },
];

addAchats(cfg, (now) => ({
  fourn: [
    { n: "Point.P Lyon Sud", cat: "Ciment, parpaings", delai: "48 h", ok: 94 },
    { n: "Béton Rhône Centrale", cat: "Béton prêt à l'emploi", delai: "24 h", ok: 97 },
    { n: "Matériaux Rhône", cat: "Acier, treillis", delai: "3 jours", ok: 71 },
    { n: "Loxam Vénissieux", cat: "Location de matériel", delai: "24 h", ok: 88 },
  ],
  pos: [
    { id: "BC-0318", f: "Matériaux Rhône", n: "Treillis soudé ST25", q: 40, u: "panneaux", pu: 38, due: now - 1 * DAY_A, st: "envoye" },
    { id: "BC-0319", f: "Point.P Lyon Sud", n: "Parpaings 20×50", q: 600, u: "u", pu: 1.6, due: now + 2 * DAY_A, st: "envoye" },
    { id: "BC-0317", f: "Loxam Vénissieux", n: "Mini-pelle 2,5 t (1 semaine)", q: 1, u: "location", pu: 690, due: now + 1 * DAY_A, st: "envoye" },
    { id: "BC-0315", f: "Béton Rhône Centrale", n: "Béton C25/30", q: 18, u: "m³", pu: 112, due: now - 3 * DAY_A, st: "recu" },
  ],
}));

createApp(cfg);
