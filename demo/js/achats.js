/* ==========================================================================
   Module « Achats » commun aux démos (BTP, Artisan, Usine)
   Commandes fournisseurs, retards de livraison, relances, ponctualité.
   Chaque métier en a besoin : on le branche sur la démo avec addAchats().
   ========================================================================== */
import { esc, eur, num, pct, icon, sum, dateFr } from "./core.js";

const DAY = 864e5;
const isLate = (po) => po.st !== "recu" && po.due < Date.now();
const daysLate = (po) => Math.max(1, Math.round((Date.now() - po.due) / DAY));
const total = (po) => po.q * po.pu;

/* data() renvoie { fourn: [...], pos: [...] } ; les dates sont relatives à « maintenant » */
export function addAchats(cfg, data) {
  // L'état peut venir d'une ancienne sauvegarde : on crée les achats à la volée.
  const A = (S) => S.achats || (S.achats = data(Date.now()));
  const init = cfg.initial;
  cfg.initial = () => { const S = init(); S.achats = data(Date.now()); return S; };

  cfg.automations = cfg.automations || [];
  cfg.automations.push({ id: "relfourn", icon: "send", name: "Relance fournisseurs", when: "une livraison a un jour de retard", then: "email de relance au fournisseur et alerte à l'acheteur" });

  cfg.views.push({
    id: "achats", label: "Achats", short: "Achats", icon: "truck", title: "Achats fournisseurs",
    sub: () => "Commandes, livraisons et fournisseurs",
    count: (S) => A(S).pos.filter(isLate).length,
    render(S) {
      const { fourn, pos } = A(S);
      const open = pos.filter((p) => p.st !== "recu");
      const late = open.filter(isLate);
      const ponct = sum(fourn, (f) => f.ok) / Math.max(1, fourn.length);
      return `
      <div class="kpis" style="margin-bottom:14px">
        <div class="card kpi"><p class="kpi-label">${icon("truck")}Commandes en cours</p><p class="kpi-value">${open.length}</p></div>
        <div class="card kpi"><p class="kpi-label">${icon("alert")}En retard</p><p class="kpi-value" style="${late.length ? "color:var(--red)" : ""}">${late.length}</p></div>
        <div class="card kpi"><p class="kpi-label">${icon("euro")}Montant engagé</p><p class="kpi-value">${eur(sum(open, total))}</p></div>
        <div class="card kpi"><p class="kpi-label">${icon("check")}Livré à l'heure</p><p class="kpi-value">${pct(ponct)}</p></div>
      </div>
      <div class="section-title" style="margin-top:0"><h2>Commandes fournisseurs</h2></div>
      <div class="card list">${pos.map((po) => {
        const l = isLate(po);
        const tone = po.st === "recu" ? "green" : l ? "red" : "ac";
        const badge = po.st === "recu" ? `<span class="badge badge--green">Reçue</span>`
          : l ? `<span class="badge badge--red">${daysLate(po)} j de retard</span>`
          : `<span class="badge badge--blue">Prévue ${dateFr(po.due)}</span>`;
        const btns = po.st === "recu" ? "" :
          `${l ? (po.rel ? `<span class="badge">Relancé</span>` : `<button class="btn btn--ac btn--sm" type="button" data-act="poRelance" data-id="${po.id}">${icon("send")}Relancer</button>`) : ""}
           <button class="btn btn--ghost btn--sm" type="button" data-act="poReceive" data-id="${po.id}">Réceptionner</button>`;
        return `
        <div class="row po-row ${po.fresh ? "is-new-row" : ""}">
          <span class="row-ico row-ico--${tone}">${icon(po.st === "recu" ? "check" : l ? "alert" : "truck")}</span>
          <div class="row-main"><b>${po.id} · ${esc(po.f)}</b><span>${num(po.q)} ${esc(po.u)} · ${esc(po.n)} · ${eur(total(po))}</span></div>
          <div class="po-act">${badge}${btns}</div>
        </div>`;
      }).join("")}
      </div>
      <div class="section-title"><h2>Vos fournisseurs</h2><span class="small muted">Ponctualité sur 12 mois</span></div>
      <div class="card list">${fourn.map((f) => `
        <div class="row">
          <span class="row-ico">${icon("truck")}</span>
          <div class="row-main"><b>${esc(f.n)}</b><span>${esc(f.cat)} · délai moyen ${esc(f.delai)}</span></div>
          <div style="min-width:110px;text-align:right"><b class="small">${pct(f.ok)}</b><div class="bar ${f.ok >= 90 ? "bar--green" : f.ok >= 75 ? "bar--orange" : "bar--red"}" style="margin-top:6px"><i style="width:${f.ok}%"></i></div></div>
        </div>`).join("")}
      </div>`;
    },
  });

  cfg.actions = cfg.actions || {};
  cfg.actions.poRelance = (app, d) => {
    let po;
    app.update((S) => { po = A(S).pos.find((x) => x.id === d.id); po.rel = true; });
    app.toast("Relance envoyée", `${po.f} a reçu un email pour la commande ${po.id}`, "ok");
    app.log?.("relfourn", `Relance ${po.f} (${po.id})`);
  };
  cfg.actions.poReceive = (app, d) => {
    let po;
    app.update((S) => { po = A(S).pos.find((x) => x.id === d.id); po.st = "recu"; po.fresh = true; });
    app.toast("Livraison réceptionnée", `${num(po.q)} ${po.u} · ${po.n} : le stock est à jour`, "ok");
  };

  // L'assistant sait répondre « quel fournisseur est en retard ? »
  if (cfg.ai && cfg.ai.intents) {
    cfg.ai.intents.unshift({ id: "fourn", match: ["fournisseur", "livraison", "achat"], answer: (S) => {
      const late = A(S).pos.filter(isLate);
      return late.length
        ? `<b>${late.length} livraison${late.length > 1 ? "s" : ""}</b> en retard :<ul>${late.map((po) => `<li>${esc(po.f)} : ${esc(po.n)}, <b>${daysLate(po)} j</b> de retard${po.rel ? " · <i>déjà relancé</i>" : ""}</li>`).join("")}</ul>Je peux les relancer pour vous.<br><button class="btn btn--sm" type="button" data-go="achats">Voir les achats</button>`
        : "Toutes vos livraisons fournisseurs sont à l'heure. 👍";
    } });
    if (cfg.ai.suggestions && !cfg.ai.suggestions.some((s) => /fournisseur/i.test(s))) cfg.ai.suggestions.splice(1, 0, "Quel fournisseur est en retard ?");
  }
  return cfg;
}
