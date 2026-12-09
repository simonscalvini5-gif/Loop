/* ==========================================================================
   Loop‑PME · mini-ERP d'une PME de négoce (fictive)
   Ventes, stock, achats et réapprovisionnement automatique
   ========================================================================== */
import { createApp, esc, eur, num, pct, icon, bars, sum, clamp, dateFr } from "./core.js";

const DAY = 864e5;
const low = (p) => p.q < p.seuil;
const prod = (S, id) => S.prods.find((p) => p.id === id);
const cli = (S, id) => S.clients.find((c) => c.id === id);
const total = (S, c) => sum(c.l, (l) => l.q * prod(S, l.p).pv);
const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const ST = { prep: ["À préparer", "orange"], ok: ["Préparée", "blue"], liv: ["Livrée", "green"] };

const cfg = {
  id: "pme",
  name: "Loop‑PME",
  sector: "Négoce épicerie fine · 12 pers.",
  icon: "cart",
  accent: "#8b5cf6",
  accentInk: "#fff",
  layout: "rail",
  pitch: "Ventes, stock, achats et fournisseurs : toute la gestion d'une PME, sans fichier Excel.",
  user: { name: "Nadia Ferrand", role: "Dirigeante", initials: "NF" },

  initial: () => {
    const now = Date.now();
    return {
      prods: [
        { id: "P1", n: "Café grains Moka 1 kg", q: 46, seuil: 40, pa: 14.2, pv: 21.9, sold: 312, f: [["Brûlerie Lyonnaise", 13.9, "2 jours"], ["Torréfaction du Sud", 14.6, "24 h"]] },
        { id: "P2", n: "Huile d'olive vierge extra 75 cl", q: 120, seuil: 60, pa: 7.8, pv: 12.5, sold: 268, f: [["Oliveraie Provence", 7.8, "3 jours"]] },
        { id: "P3", n: "Chocolat noir 70 % 100 g", q: 340, seuil: 150, pa: 1.35, pv: 2.6, sold: 1140, f: [["Chocolaterie Bonnat", 1.35, "4 jours"]] },
        { id: "P4", n: "Thé vert Sencha 250 g", q: 58, seuil: 30, pa: 6.4, pv: 11.9, sold: 154, f: [["Maison des Thés", 6.4, "3 jours"]] },
        { id: "P5", n: "Miel de lavande 500 g", q: 22, seuil: 25, pa: 5.9, pv: 10.5, sold: 201, f: [["Rucher du Ventoux", 5.9, "5 jours"]] },
        { id: "P6", n: "Pâtes artisanales 500 g", q: 410, seuil: 200, pa: 1.9, pv: 3.4, sold: 890, f: [["Pastificio Rossi", 1.9, "6 jours"]] },
        { id: "P7", n: "Confiture d'abricot 370 g", q: 95, seuil: 60, pa: 2.7, pv: 5.2, sold: 330, f: [["Confitures Gaillard", 2.7, "3 jours"]] },
      ],
      clients: [
        { id: "C1", n: "Épicerie Le Panier", v: "Lyon 2e" },
        { id: "C2", n: "Restaurant Les Halles", v: "Lyon 3e" },
        { id: "C3", n: "Cave & Saveurs", v: "Villeurbanne" },
        { id: "C4", n: "Hôtel du Parc", v: "Caluire" },
      ],
      cmds: [
        { id: "CO-2281", c: "C2", at: now - 0.2 * DAY, st: "prep", l: [{ p: "P2", q: 24 }, { p: "P6", q: 40 }] },
        { id: "CO-2280", c: "C1", at: now - 1 * DAY, st: "ok", l: [{ p: "P3", q: 120 }, { p: "P7", q: 36 }] },
        { id: "CO-2279", c: "C4", at: now - 2 * DAY, st: "liv", l: [{ p: "P1", q: 20 }, { p: "P4", q: 12 }] },
        { id: "CO-2278", c: "C3", at: now - 3 * DAY, st: "liv", l: [{ p: "P5", q: 30 }, { p: "P2", q: 18 }] },
      ],
      pos: [
        { id: "BA-0412", f: "Pastificio Rossi", p: "P6", q: 300, st: "recu", at: now - 6 * DAY },
      ],
      props: [{ p: "P5", q: 60 }],
      ca: [31200, 29800, 33600, 35100, 34200, 36800, 30100, 27400, 38900, 41200, 44600, 48260],
    };
  },

  notifs: () => [
    { text: "Miel de lavande sous le seuil : commande proposée", tone: "warn", sub: "Stock" },
    { text: "Commande CO-2279 livrée à l'Hôtel du Parc", tone: "ok", sub: "Livraisons" },
    { text: "Facture BA-0412 rapprochée du relevé bancaire", tone: "info", sub: "Automatique" },
  ],

  automations: [
    { id: "reappro", icon: "truck", name: "Réapprovisionnement", when: "un produit passe sous son seuil", then: "une commande est proposée chez le fournisseur le moins cher" },
    { id: "facture", icon: "receipt", name: "Facturation", when: "une commande client est livrée", then: "la facture est créée et envoyée par email" },
    { id: "relance", icon: "send", name: "Relances clients", when: "une facture est en retard de 10 jours", then: "relance automatique, puis alerte au commercial" },
    { id: "banque", icon: "euro", name: "Rapprochement bancaire", when: "un paiement arrive sur le compte", then: "il est associé à la bonne facture" },
    { id: "rapport", icon: "chart", name: "Rapport du lundi", when: "chaque lundi à 8 h", then: "chiffre d'affaires, marge et stock envoyés à la direction" },
  ],

  views: [
    /* ---------------------------------------------------------------- */
    {
      id: "home", label: "Tableau de bord", short: "Accueil", icon: "grid", title: "Tableau de bord",
      sub: () => "Décembre 2026",
      render(S) {
        const stockV = sum(S.prods, (p) => p.q * p.pa);
        const marge = sum(S.prods, (p) => p.sold * (p.pv - p.pa)) / sum(S.prods, (p) => p.sold * p.pv);
        const top = [...S.prods].sort((a, b) => b.sold * (b.pv - b.pa) - a.sold * (a.pv - a.pa)).slice(0, 4);
        const m0 = new Date().getMonth();
        return `
        <div class="hello"><h2>Bonjour Nadia.</h2><p>Votre meilleur mois de l'année · ${S.cmds.filter((c) => c.st === "prep").length} commande(s) à préparer.</p></div>
        <div class="kpis">
          <div class="card kpi"><p class="kpi-label">${icon("euro")}Chiffre d'affaires du mois</p><p class="kpi-value">${eur(S.ca[11])}</p><p class="kpi-sub"><span class="up">+8,2 %</span> vs novembre</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("chart")}Marge brute</p><p class="kpi-value">${pct(marge * 100)}</p><p class="kpi-sub">sur l'ensemble des ventes</p></div>
          <div class="card kpi" data-kpi="stock"><p class="kpi-label">${icon("box")}Valeur du stock</p><p class="kpi-value">${eur(stockV)}</p><p class="kpi-sub">${S.prods.filter(low).length} produit(s) sous le seuil</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("cart")}Commandes en cours</p><p class="kpi-value">${S.cmds.filter((c) => c.st !== "liv").length}</p><p class="kpi-sub">${eur(sum(S.cmds.filter((c) => c.st !== "liv"), (c) => total(S, c)))}</p></div>
        </div>
        <div class="cols" style="margin-top:14px">
          <div class="card">
            <div class="card-head"><div><h3>Chiffre d'affaires sur 12 mois</h3><p>Mis à jour à chaque facture</p></div></div>
            <div class="card-pad">${bars(S.ca.map((v, i) => ({ label: MONTHS[(m0 + 1 + i) % 12], a: v, hi: i === 11 })), { fmtTop: (v) => eur(v) })}</div>
          </div>
          <div class="card">
            <div class="card-head"><div><h3>Produits les plus rentables</h3><p>Marge totale de l'année</p></div></div>
            <div class="list">${top.map((p, i) => `
              <div class="row"><span class="row-ico ${i === 0 ? "row-ico--ac" : ""}"><b style="font-size:13px">${i + 1}</b></span><div class="row-main"><b>${esc(p.n)}</b><span>${num(p.sold)} vendus · marge ${pct(((p.pv - p.pa) / p.pv) * 100)}</span></div><div class="row-end"><b>${eur(p.sold * (p.pv - p.pa))}</b></div></div>`).join("")}
            </div>
          </div>
        </div>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "ventes", label: "Commandes clients", short: "Ventes", icon: "cart", title: "Commandes clients",
      sub: (S) => `${S.cmds.length} commandes ce mois-ci`,
      count: (S) => S.cmds.filter((c) => c.st === "prep").length,
      render(S) {
        return `
        <div class="toolbar"><p class="grow small muted">Saisie au bureau, par téléphone, ou directement par vos clients sur leur espace.</p><button class="btn btn--ac" type="button" data-act="newCmd">${icon("plus")}Nouvelle commande</button></div>
        <div class="card"><div class="table-wrap"><table class="t">
          <thead><tr><th>Commande</th><th>Client</th><th>Produits</th><th class="r">Montant</th><th>Statut</th><th class="r"></th></tr></thead>
          <tbody>${S.cmds.map((c) => `
            <tr class="${c.fresh ? "is-new" : ""}">
              <td><b>${c.id}</b><div class="small muted">${dateFr(c.at)}</div></td>
              <td>${esc(cli(S, c.c).n)}<div class="small muted">${esc(cli(S, c.c).v)}</div></td>
              <td class="small">${c.l.map((l) => `${num(l.q)} × ${esc(prod(S, l.p).n)}`).join("<br>")}</td>
              <td class="r"><b>${eur(total(S, c), true)}</b></td>
              <td><span class="badge badge--${ST[c.st][1]}">${ST[c.st][0]}</span></td>
              <td class="r">${c.st === "prep" ? `<button class="btn btn--ghost btn--sm" type="button" data-act="prep" data-id="${c.id}">Préparée</button>` : c.st === "ok" ? `<button class="btn btn--ghost btn--sm" type="button" data-act="deliver" data-id="${c.id}">Livrée</button>` : ""}</td>
            </tr>`).join("")}
          </tbody></table></div></div>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "stock", label: "Stock", icon: "box", title: "Stock",
      sub: (S) => `${S.prods.length} produits suivis`,
      count: (S) => S.prods.filter(low).length,
      render(S) {
        return `
        <div class="toolbar"><p class="grow small muted">Le stock bouge tout seul à chaque vente et à chaque réception.</p><button class="btn btn--ghost" type="button" data-act="export">${icon("download")}Exporter en Excel</button></div>
        <div class="card"><div class="table-wrap"><table class="t">
          <thead><tr><th>Produit</th><th>En stock</th><th>Seuil</th><th class="r">Prix d'achat</th><th class="r">Prix de vente</th><th class="r">Marge</th></tr></thead>
          <tbody>${S.prods.map((p) => `
            <tr class="${low(p) ? "is-alert" : ""} ${p.fresh ? "is-new" : ""}">
              <td><b>${esc(p.n)}</b><div class="bar ${low(p) ? "bar--red" : "bar--green"}" style="margin-top:6px;max-width:200px"><i style="width:${clamp((p.q / (p.seuil * 3)) * 100, 3, 100)}%"></i></div></td>
              <td class="num"><b>${num(p.q)}</b>${low(p) ? ` <span class="badge badge--red">Bas</span>` : ""}</td>
              <td class="num muted">${num(p.seuil)}</td>
              <td class="r">${eur(p.pa, true)}</td><td class="r">${eur(p.pv, true)}</td>
              <td class="r"><b>${pct(((p.pv - p.pa) / p.pv) * 100)}</b></td>
            </tr>`).join("")}
          </tbody></table></div></div>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "achats", label: "Achats", icon: "truck", title: "Achats fournisseurs",
      sub: () => "Propositions et commandes",
      count: (S) => S.props.length,
      render(S) {
        return `
        ${S.props.length ? `<div class="section-title" style="margin-top:0"><h2>${icon("sparkle").replace("<svg", '<svg style="display:inline;width:17px;height:17px;vertical-align:-3px;margin-right:6px;color:var(--ac)"')}Proposé par LOOP</h2><span class="small muted">Calculé d'après vos ventes des 3 derniers mois</span></div>
        <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr))">${S.props.map((pr) => {
          const p = prod(S, pr.p);
          const best = [...p.f].sort((a, b) => a[1] - b[1]);
          return `<div class="card card-pad prop ${pr.fresh ? "is-flash" : ""}">
            <div style="display:flex;justify-content:space-between;gap:10px"><b>${esc(p.n)}</b><span class="badge badge--red">${num(p.q)} en stock</span></div>
            <p class="small muted" style="margin-top:4px">Seuil ${num(p.seuil)} · vous en vendez environ ${num(Math.round(p.sold / 12))} par mois</p>
            <div class="grid" style="gap:8px;margin-top:12px">${best.map(([f, pu, d], i) => `
              <div class="opt" style="cursor:default"><span style="flex:1"><b>${esc(f)}</b><small>${eur(pu, true)} / unité · livraison ${d}</small></span>${i === 0 ? `<span class="badge badge--ac">Meilleur prix</span>` : `<span class="badge">Plus rapide</span>`}</div>`).join("")}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px">
              <span class="small"><b>${num(pr.q)}</b> unités · <b>${eur(pr.q * best[0][1])}</b></span>
              <button class="btn btn--ac btn--sm" type="button" data-act="validate" data-p="${p.id}">${icon("check")}Valider la commande</button>
            </div>
          </div>`;
        }).join("")}</div>` : ""}
        <div class="section-title"><h2>Commandes fournisseurs</h2></div>
        <div class="card list">${S.pos.map((po) => `
          <div class="row ${po.fresh ? "is-new-row" : ""}">
            <span class="row-ico ${po.st === "recu" ? "row-ico--green" : "row-ico--ac"}">${icon(po.st === "recu" ? "check" : "truck")}</span>
            <div class="row-main"><b>${po.id} · ${esc(po.f)}</b><span>${num(po.q)} × ${esc(prod(S, po.p).n)} · ${dateFr(po.at)}</span></div>
            ${po.st === "recu" ? `<span class="badge badge--green">Reçue</span>` : `<button class="btn btn--sm" type="button" data-act="receive" data-id="${po.id}">Réceptionner</button>`}
          </div>`).join("")}
        </div>`;
      },
    },
  ],

  actions: {
    newCmd(app) {
      const S = app.S;
      app.modal(`
        <form data-act="createCmd">
          <div class="modal-head"><div><h2>Nouvelle commande client</h2><p>Les prix et le stock disponible s'affichent tout seuls.</p></div><button class="modal-x" type="button" data-close aria-label="Fermer">${icon("x")}</button></div>
          <div class="modal-body form">
            <div class="field"><label for="cc">Client</label><select class="input" id="cc" name="c">${S.clients.map((c) => `<option value="${c.id}">${esc(c.n)}</option>`).join("")}</select></div>
            <div class="form-row">
              <div class="field"><label for="cp">Produit</label><select class="input" id="cp" name="p">${S.prods.map((p) => `<option value="${p.id}">${esc(p.n)} (${num(p.q)} dispo.)</option>`).join("")}</select></div>
              <div class="field"><label for="cq">Quantité</label><input class="input" id="cq" name="q" type="number" min="1" value="30" inputmode="numeric"></div>
            </div>
          </div>
          <div class="modal-foot"><button class="btn btn--ghost" type="button" data-close>Annuler</button><button class="btn btn--ac" type="submit">Enregistrer la commande</button></div>
        </form>`);
    },
    createCmd(app, d) {
      const q = Math.max(1, Math.round(+d.q));
      let p, crossed = false, id;
      app.update((S) => {
        p = prod(S, d.p);
        const before = p.q;
        p.q = Math.max(0, p.q - q);
        crossed = before >= p.seuil && p.q < p.seuil;
        id = "CO-" + (Math.max(...S.cmds.map((c) => +c.id.split("-")[1])) + 1);
        S.cmds.forEach((c) => delete c.fresh);
        S.cmds.unshift({ id, c: d.c, at: Date.now(), st: "prep", l: [{ p: d.p, q }], fresh: true });
        if (crossed && app.auto("reappro") && !S.props.some((x) => x.p === p.id)) S.props.unshift({ p: p.id, q: Math.ceil((p.seuil * 2 - p.q) / 10) * 10, fresh: true });
      });
      app.closeModal();
      app.toast("Commande enregistrée", `${id} · le stock de ${p.n.toLowerCase()} est déjà à jour`, "ok");
      if (crossed) {
        app.notify(`${p.n} sous le seuil (${num(p.q)} restants)`, "warn", "Stock");
        if (app.auto("reappro")) {
          app.log("reappro", `Commande proposée : ${p.n}`);
          setTimeout(() => app.toast("Réapprovisionnement proposé", `${p.n} : la commande est prête dans « Achats »`, "warn"), 800);
        }
      }
    },
    prep(app, d) { app.update((S) => { S.cmds.find((c) => c.id === d.id).st = "ok"; }); app.toast("Commande préparée", "Le bon de livraison est imprimé.", "ok"); },
    deliver(app, d) {
      app.update((S) => { S.cmds.find((c) => c.id === d.id).st = "liv"; });
      app.toast("Commande livrée", "La facture part toute seule au client.", "ok");
      app.log("facture", `Facture envoyée pour ${d.id}`);
    },
    validate(app, d) {
      let po;
      app.update((S) => {
        const pr = S.props.find((x) => x.p === d.p);
        const p = prod(S, d.p);
        const best = [...p.f].sort((a, b) => a[1] - b[1])[0];
        po = { id: "BA-0" + (Math.max(...S.pos.map((x) => +x.id.split("-")[1])) + 1), f: best[0], p: d.p, q: pr.q, st: "envoye", at: Date.now(), fresh: true };
        S.pos.forEach((x) => delete x.fresh);
        S.pos.unshift(po);
        S.props = S.props.filter((x) => x.p !== d.p);
      });
      app.toast("Commande envoyée au fournisseur", `${po.id} · ${po.f}`, "ok");
    },
    receive(app, d) {
      let po;
      app.update((S) => { po = S.pos.find((x) => x.id === d.id); po.st = "recu"; const p = prod(S, po.p); p.q += po.q; p.fresh = true; });
      app.toast("Marchandise réceptionnée", `+${num(po.q)} en stock · la facture fournisseur est attendue`, "ok");
    },
    export(app) {
      const S = app.S;
      app.modal(`
        <div class="modal-head"><div><h2>stock-decembre-2026.xlsx</h2><p>Vos données vous appartiennent : un clic, et tout part dans Excel.</p></div><button class="modal-x" type="button" data-close aria-label="Fermer">${icon("x")}</button></div>
        <div class="modal-body"><div class="xls"><table>
          <tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th></tr>
          <tr><th>1</th><td><b>Produit</b></td><td><b>Stock</b></td><td><b>Prix d'achat</b></td><td><b>Valeur</b></td></tr>
          ${S.prods.map((p, i) => `<tr><th>${i + 2}</th><td>${esc(p.n)}</td><td>${num(p.q)}</td><td>${eur(p.pa, true)}</td><td>${eur(p.q * p.pa, true)}</td></tr>`).join("")}
        </table></div></div>
        <div class="modal-foot"><button class="btn btn--ac" type="button" data-close>${icon("download")}Télécharger</button></div>`, { wide: true });
    },
  },

  missions: [],

  ai: {
    placeholder: "Quel produit me rapporte le plus ?",
    suggestions: ["Quel produit me rapporte le plus ?", "Prévois mes ventes de janvier", "Qu'est-ce que je dois commander ?"],
    intents: [
      { id: "rentable", match: ["rapporte", "rentab", "marge", "gagne"], answer: (S) => {
        const t = [...S.prods].sort((a, b) => b.sold * (b.pv - b.pa) - a.sold * (a.pv - a.pa));
        return `Sur l'année, votre produit le plus rentable est le <b>${esc(t[0].n)}</b> : ${eur(t[0].sold * (t[0].pv - t[0].pa))} de marge.<ul>${t.slice(1, 4).map((p) => `<li>${esc(p.n)} : ${eur(p.sold * (p.pv - p.pa))}</li>`).join("")}</ul>Conseil : le chocolat se vend beaucoup mais rapporte peu par unité. Une hausse de 0,20 € ajouterait environ <b>${eur(228)}</b> de marge par an.`;
      } },
      { id: "prevision", match: ["prevo", "prevision", "janvier", "futur", "vendre"], answer: () => `D'après vos 3 dernières années, janvier baisse en général de <b>22 %</b> après les fêtes.<ul><li>Chiffre d'affaires attendu : <b>environ 37 600 €</b></li><li>Café et thé restent stables, chocolat −45 %</li></ul>Je vous conseille de réduire la commande de chocolat de janvier de moitié.` },
      { id: "commande", match: ["command", "manque", "stock", "acheter"], answer: (S) => { const l = S.prods.filter(low); return l.length ? `${l.length} produit(s) sous le seuil :<ul>${l.map((p) => `<li>${esc(p.n)} : ${num(p.q)} (seuil ${num(p.seuil)})</li>`).join("")}</ul>Les commandes sont déjà proposées dans « Achats », chez le fournisseur le moins cher.` : "Tout votre stock est au-dessus des seuils. 👍"; } },
    ],
    fallback: "Je peux vous parler de vos marges, prévoir vos ventes, ou vous dire quoi commander.",
  },

  search(S) {
    return [
      ...S.prods.map((p) => ({ group: "Produits", label: p.n, sub: `${num(p.q)} en stock`, icon: "box", run: (app) => app.go("stock") })),
      ...S.clients.map((c) => ({ group: "Clients", label: c.n, sub: c.v, icon: "users", run: (app) => app.go("ventes") })),
    ];
  },
};

/* Scénario joué automatiquement (démo visuelle) */
cfg.script = [
  { title: "Toute votre entreprise sur un tableau de bord", text: "Chiffre d'affaires, marge, stock et commandes : <b>les chiffres se tiennent à jour tout seuls</b>, sans fichier Excel à consolider.",
    steps: [{ hover: ".kpi", wait: 1000 }, { hover: ".chart", wait: 1200 }, { hover: ".cols .card:nth-child(2) .row", wait: 1200 }] },
  { title: "Une commande client, et le stock suit", text: "On enregistre 30 kilos de café pour l'Hôtel du Parc. Le stock baisse <b>au même instant</b>, et passe sous le seuil.",
    steps: [{ go: "ventes", wait: 1100 }, { click: '[data-act="newCmd"]', wait: 1000 }, { run: (app) => { const f = app.modalEl.querySelector("form"); f.c.value = "C4"; f.p.value = "P1"; }, wait: 900 }, { hover: "#cq", wait: 700 }, { click: "dialog.modal button[type=submit]", wait: 2600 }] },
  { title: "Le réapprovisionnement se propose tout seul", text: "LOOP calcule la quantité d'après vos ventes et <b>compare vos fournisseurs</b>. Il ne reste qu'à valider.",
    steps: [{ go: "achats", wait: 1400 }, { hover: ".prop .opt", wait: 1200 }, { click: '[data-act="validate"][data-p="P1"]', wait: 2000 }] },
  { title: "Réception en un geste", text: "La marchandise arrive : un clic, et <b>le stock est à jour</b>.",
    steps: [{ click: '[data-act="receive"]', wait: 1600 }, { go: "stock", wait: 1600 }] },
  { title: "Vos données vous appartiennent", text: "À tout moment, <b>tout part dans Excel</b> en un clic : stock, ventes, clients, achats.",
    steps: [{ click: '[data-act="export"]', wait: 2600 }, { click: "dialog.modal [data-close]", wait: 600 }] },
  { title: "Une IA qui connaît vos chiffres", text: "Elle répond avec <b>vos vraies ventes</b>, et prévoit les mois à venir.",
    steps: [{ ask: "Quel produit me rapporte le plus ?", wait: 3600 }, { ask: "Prévois mes ventes de janvier", wait: 3400 }, { closeAI: true, wait: 400 }] },
  { title: "Tout ce qui se répète est automatisé", text: "Factures, relances, rapprochement bancaire, rapports : <b>LOOP le fait pour vous</b>.",
    steps: [{ go: "auto", wait: 1500 }, { hover: ".switch", wait: 1200 }, { scroll: ".card:nth-child(2) .list", wait: 2400 }] },
];

createApp(cfg);
