/* ==========================================================================
   Loop‑Artisan · mini-ERP d'un menuisier (fictif)
   Journée, devis signés sur l'écran, factures, relances, clients
   ========================================================================== */
import { createApp, esc, eur, num, icon, sum, uid, dateFr } from "./core.js";
import { addAchats } from "./achats.js";
const DAY_A = 864e5;

const DAY = 864e5;
const ht = (d) => sum(d.lines, (l) => l.q * l.pu);
const ttc = (d) => ht(d) * (1 + d.tva / 100);
const fTtc = (f) => f.ht * (1 + f.tva / 100);
const client = (S, id) => S.clients.find((c) => c.id === id) || { n: "?" };
const late = (f) => f.st !== "payee" && f.due < Date.now();
const ST_D = { brouillon: ["Brouillon", ""], envoye: ["Envoyé", "blue"], signe: ["Signé", "green"], refuse: ["Refusé", "red"], facture: ["Facturé", "ac"] };
const stF = (f) => (f.st === "payee" ? ["Payée", "green"] : late(f) ? ["En retard", "red"] : ["Envoyée", "blue"]);
const nextNum = (arr, p) => `${p}-2026-${String(Math.max(0, ...arr.map((x) => +x.id.split("-")[2])) + 1).padStart(3, "0")}`;

const cfg = {
  id: "artisan",
  name: "Loop‑Artisan",
  sector: "Menuiserie & agencement · 3 pers.",
  icon: "hammer",
  accent: "#4f7cff",
  layout: "mobile",
  pcLayout: "side",
  pitch: "Devis signés sur place, factures et agenda, dans la poche.",
  accentInk: "#fff",
  user: { name: "Julien Morel", role: "Menuisier, gérant", initials: "JM" },
  finish: "Un devis fait en deux minutes, signé sur l'écran, transformé en facture et relancé tout seul : moins de papier, plus de temps à l'atelier.",

  initial: () => {
    const now = Date.now();
    return {
      clients: [
        { id: "K1", n: "Claire Garnier", v: "Annecy", t: "06 12 34 56 78", type: "Particulier" },
        { id: "K2", n: "Restaurant Le Comptoir", v: "Annecy", t: "04 50 11 22 33", type: "Professionnel" },
        { id: "K3", n: "Marc Dubois", v: "Talloires", t: "06 98 76 54 32", type: "Particulier" },
        { id: "K4", n: "Mairie de Sévrier", v: "Sévrier", t: "04 50 52 40 01", type: "Collectivité" },
        { id: "K5", n: "SCI Les Pins", v: "Veyrier-du-Lac", t: "06 44 55 66 77", type: "Professionnel" },
      ],
      cat: [
        { id: "p1", n: "Pose de cuisine", u: "forfait", pu: 1450 },
        { id: "p2", n: "Plan de travail chêne massif", u: "ml", pu: 189 },
        { id: "p3", n: "Porte intérieure chêne, posée", u: "unité", pu: 320 },
        { id: "p4", n: "Dressing sur mesure", u: "unité", pu: 2100 },
        { id: "p5", n: "Main d'œuvre", u: "heure", pu: 52 },
        { id: "p6", n: "Parquet chêne posé", u: "m²", pu: 68 },
        { id: "p7", n: "Déplacement", u: "forfait", pu: 35 },
      ],
      devis: [
        { id: "D-2026-041", k: "K2", obj: "Comptoir de bar sur mesure", tva: 20, st: "envoye", at: now - 9 * DAY, lines: [{ n: "Comptoir chêne et acier, sur mesure", u: "unité", q: 1, pu: 4200 }, { n: "Main d'œuvre", u: "heure", q: 16, pu: 52 }] },
        { id: "D-2026-040", k: "K5", obj: "Escalier quart tournant en chêne", tva: 20, st: "facture", at: now - 20 * DAY, lines: [{ n: "Escalier chêne, posé", u: "unité", q: 1, pu: 8000 }] },
        { id: "D-2026-039", k: "K3", obj: "Bibliothèque murale", tva: 10, st: "refuse", at: now - 34 * DAY, lines: [{ n: "Bibliothèque sur mesure", u: "unité", q: 1, pu: 2650 }] },
      ],
      factures: [
        { id: "F-2026-118", k: "K4", obj: "Bancs et casiers, école primaire", ht: 3200, tva: 20, st: "envoyee", due: now - 12 * DAY },
        { id: "F-2026-117", k: "K5", obj: "Acompte 30 % : escalier chêne", ht: 2400, tva: 20, st: "payee", due: now - 10 * DAY, paidAt: now - 3 * DAY },
        { id: "F-2026-116", k: "K3", obj: "Placard sous escalier", ht: 1680, tva: 10, st: "payee", due: now - 6 * DAY, paidAt: now - 5 * DAY },
        { id: "F-2026-115", k: "K2", obj: "Étagères de cave à vin", ht: 960, tva: 20, st: "envoyee", due: now + 14 * DAY },
      ],
      agenda: [
        { id: "a1", h: "08:00", dur: "2 h", t: "Prise de cotes : cuisine", k: "K1", done: false },
        { id: "a2", h: "10:30", dur: "3 h", t: "Pose du dressing", k: "K5", done: false },
        { id: "a3", h: "14:30", dur: "1 h", t: "Livraison des étagères", k: "K2", done: false },
        { id: "a4", h: "16:30", dur: "1 h", t: "Rendez-vous : projet parquet", k: "K3", done: false },
      ],
    };
  },

  notifs: () => [
    { text: "Facture F-2026-118 en retard de 12 jours", tone: "warn", sub: "Mairie de Sévrier" },
    { text: "Paiement reçu : 1 848 € de Marc Dubois", tone: "ok", sub: "Banque" },
    { text: "Avis Google demandé à Marc Dubois", tone: "info", sub: "Automatique" },
  ],

  automations: [
    { id: "acompte", icon: "receipt", name: "Acompte automatique", when: "un devis est signé", then: "la facture d'acompte de 30 % est créée et envoyée au client" },
    { id: "relance", icon: "send", name: "Relances de paiement", when: "une facture n'est pas payée 7 jours après l'échéance", then: "relance polie par email, puis SMS à 15 jours" },
    { id: "rappel", icon: "phone", name: "Rappel de rendez-vous", when: "la veille d'une intervention", then: "SMS au client avec l'heure d'arrivée" },
    { id: "avis", icon: "trophy", name: "Avis clients", when: "une facture est payée", then: "le client reçoit une demande d'avis Google" },
    { id: "compta", icon: "file", name: "Envoi au comptable", when: "chaque fin de mois", then: "factures et paiements exportés pour votre expert-comptable" },
  ],

  views: [
    /* ---------------------------------------------------------------- */
    {
      id: "home", label: "Ma journée", short: "Journée", icon: "home", title: "Ma journée",
      sub: () => new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }),
      render(S) {
        const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
        const ca = sum(S.factures.filter((f) => f.st === "payee" && f.paidAt >= month.getTime() - 20 * DAY), fTtc);
        const wait = S.devis.filter((d) => d.st === "envoye");
        const due = S.factures.filter((f) => f.st !== "payee");
        const lateF = S.factures.filter(late);
        return `
        <div class="hello"><h2>Bonjour Julien.</h2><p>${S.agenda.length} rendez-vous aujourd'hui · ${lateF.length ? `${lateF.length} facture${lateF.length > 1 ? "s" : ""} en retard` : "aucun impayé"}.</p></div>
        <div class="kpis">
          <div class="card kpi" data-kpi="ca"><p class="kpi-label">${icon("euro")}Encaissé ce mois</p><p class="kpi-value">${eur(ca)}</p><p class="kpi-sub"><span class="up">+18 %</span> vs mois dernier</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("file")}Devis en attente</p><p class="kpi-value">${wait.length}</p><p class="kpi-sub">${eur(sum(wait, ttc))} TTC</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("receipt")}À encaisser</p><p class="kpi-value">${eur(sum(due, fTtc))}</p><p class="kpi-sub">${due.length} facture${due.length > 1 ? "s" : ""}</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("clock")}Heures cette semaine</p><p class="kpi-value">31 h</p><p class="kpi-sub">dont 24 h facturables</p></div>
        </div>
        <div class="cols" style="margin-top:14px">
          <div class="card">
            <div class="card-head"><div><h3>Agenda du jour</h3><p>Le client reçoit un SMS la veille, automatiquement</p></div></div>
            <div class="agenda">${S.agenda.map((a) => `
              <div class="ag ${a.done ? "is-done" : ""}">
                <span class="ag-h num">${a.h}</span>
                <span class="ag-dot"></span>
                <div class="ag-main"><b>${esc(a.t)}</b><span>${esc(client(S, a.k).n)} · ${esc(client(S, a.k).v)} · ${a.dur}</span></div>
                <button class="btn ${a.done ? "btn--ghost" : ""} btn--sm" type="button" data-act="agDone" data-id="${a.id}">${a.done ? icon("check") + "Fait" : "Terminer"}</button>
              </div>`).join("")}
            </div>
          </div>
          <div class="card">
            <div class="card-head"><div><h3>À faire</h3><p>Préparé par LOOP</p></div></div>
            <div class="list">
              ${lateF.map((f) => `<div class="row"><span class="row-ico row-ico--red">${icon("alert")}</span><div class="row-main"><b>Relancer ${esc(client(S, f.k).n)}</b><span>${f.id} · ${eur(fTtc(f))} · ${Math.round((Date.now() - f.due) / DAY)} j de retard</span></div><button class="btn btn--sm" type="button" data-act="relance" data-id="${f.id}">Relancer</button></div>`).join("")}
              ${wait.map((d) => `<div class="row"><span class="row-ico row-ico--orange">${icon("file")}</span><div class="row-main"><b>Devis sans réponse : ${esc(client(S, d.k).n)}</b><span>${d.id} · envoyé il y a ${Math.round((Date.now() - d.at) / DAY)} j</span></div><button class="btn btn--ghost btn--sm" type="button" data-act="relanceDevis" data-id="${d.id}">Relancer</button></div>`).join("")}
              <div class="row"><span class="row-ico row-ico--ac">${icon("file")}</span><div class="row-main"><b>Préparer le devis de Claire Garnier</b><span>Cuisine · rendez-vous à 8 h ce matin</span></div><button class="btn btn--ac btn--sm" type="button" data-act="newDevis" data-k="K1">Créer</button></div>
            </div>
          </div>
        </div>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "devis", label: "Devis", icon: "file", title: "Devis",
      sub: (S) => `${S.devis.length} devis`,
      count: (S) => S.devis.filter((d) => d.st === "brouillon").length,
      render(S, app) {
        const d = S.devis.find((x) => x.id === app.ui.edit);
        if (!d) return `
          <div class="toolbar"><p class="grow small muted">Un devis se fait en deux minutes, au bureau ou chez le client.</p><button class="btn btn--ac" type="button" data-act="newDevis">${icon("plus")}Nouveau devis</button></div>
          <div class="card list">${S.devis.map((d) => `
            <div class="row is-click" data-act="editDevis" data-id="${d.id}">
              <span class="row-ico">${icon("file")}</span>
              <div class="row-main"><b>${esc(client(S, d.k).n)} · ${esc(d.obj)}</b><span>${d.id} · ${dateFr(d.at)}</span></div>
              <div class="row-end"><b>${eur(ttc(d))}</b><span class="badge badge--${ST_D[d.st][1]}">${ST_D[d.st][0]}</span></div>
            </div>`).join("")}
          </div>`;
        const k = client(S, d.k);
        const editable = d.st === "brouillon" || d.st === "envoye";
        return `
          <button class="back-link" type="button" data-act="closeDevis">${icon("left")}Tous les devis</button>
          <div class="hello" style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between">
            <div><h2>${esc(d.obj)}</h2><p>${d.id} · ${esc(k.n)} · ${esc(k.v)}</p></div>
            <span class="badge badge--${ST_D[d.st][1]}">${ST_D[d.st][0]}</span>
          </div>
          <div class="cols">
            <div class="grid">
              ${editable ? `<div class="card card-pad"><p class="small muted" style="margin-bottom:10px">Touchez une prestation pour l'ajouter :</p><div class="chips" data-chips>${S.cat.map((p) => `<button class="chip" type="button" data-act="addLine" data-id="${p.id}">${icon("plus")}${esc(p.n)} <b>${eur(p.pu)}</b></button>`).join("")}</div></div>` : ""}
              <div class="card">
                <div class="card-head"><h3>Lignes du devis</h3><span class="small muted">${d.lines.length} ligne${d.lines.length > 1 ? "s" : ""}</span></div>
                ${d.lines.length ? `<div class="table-wrap"><table class="t"><thead><tr><th>Désignation</th><th>Qté</th><th class="r">P.U. HT</th><th class="r">Total HT</th></tr></thead><tbody>
                  ${d.lines.map((l, i) => `<tr class="${l.fresh ? "is-new" : ""}"><td>${esc(l.n)}<div class="small muted">${esc(l.u)}</div></td>
                  <td>${editable ? `<div class="qty"><button type="button" data-act="qty" data-i="${i}" data-d="-1" aria-label="Moins">${icon("minus")}</button><span class="num">${num(l.q)}</span><button type="button" data-act="qty" data-i="${i}" data-d="1" aria-label="Plus">${icon("plus")}</button></div>` : num(l.q)}</td>
                  <td class="r">${eur(l.pu)}</td><td class="r"><b>${eur(l.q * l.pu)}</b></td></tr>`).join("")}
                </tbody></table></div>` : `<p class="empty">Aucune ligne pour l'instant. Ajoutez des prestations ci-dessus.</p>`}
              </div>
            </div>
            <div class="grid">
              <div class="card card-pad totals">
                <div><span>Total HT</span><b>${eur(ht(d), true)}</b></div>
                <div><span>TVA ${d.tva} %</span><b>${eur(ht(d) * d.tva / 100, true)}</b></div>
                <div class="totals-big"><span>Total TTC</span><b>${eur(ttc(d), true)}</b></div>
                <div><span>Acompte à la signature (30 %)</span><b>${eur(ttc(d) * 0.3, true)}</b></div>
              </div>
              ${d.sig ? `<div class="card card-pad"><p class="small muted">Bon pour accord, signé le ${dateFr(d.sigAt, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}</p><img class="sig-img" src="${d.sig}" alt="Signature du client"></div>` : ""}
              <div class="card card-pad grid" style="gap:8px">
                ${editable ? `<button class="btn btn--ac btn--block" type="button" data-act="sign" ${d.lines.length ? "" : "disabled"}>${icon("pen")}Faire signer sur l'écran</button>` : ""}
                ${d.st === "signe" ? `<button class="btn btn--ac btn--block" type="button" data-act="toInvoice">${icon("receipt")}Transformer en facture</button>` : ""}
                <button class="btn btn--ghost btn--block" type="button" data-act="preview" ${d.lines.length ? "" : "disabled"}>${icon("eye")}Aperçu du PDF</button>
              </div>
            </div>
          </div>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "factures", label: "Factures", icon: "receipt", title: "Factures",
      sub: (S) => `${eur(sum(S.factures.filter((f) => f.st !== "payee"), fTtc))} à encaisser`,
      count: (S) => S.factures.filter(late).length,
      render(S) {
        const all = [...S.factures].sort((a, b) => b.id.localeCompare(a.id));
        return `
        <div class="seg" style="margin-bottom:14px"><button class="is-on" type="button">Toutes</button><button type="button" data-act="noop">Impayées</button><button type="button" data-act="noop">Payées</button></div>
        <div class="card list">${all.map((f) => {
          const [l, t] = stF(f);
          return `<div class="row ${f.fresh ? "is-new-row" : ""}">
            <span class="row-ico ${f.st === "payee" ? "row-ico--green" : late(f) ? "row-ico--red" : ""}">${icon(f.st === "payee" ? "check" : "receipt")}</span>
            <div class="row-main"><b>${esc(client(S, f.k).n)} · ${esc(f.obj)}</b><span>${f.id} · ${f.st === "payee" ? "payée le " + dateFr(f.paidAt) : "échéance " + dateFr(f.due)}</span></div>
            <div class="row-end"><b>${eur(fTtc(f))}</b><span class="badge badge--${t}">${l}</span></div>
            ${f.st !== "payee" ? `<button class="btn btn--ac btn--sm" type="button" data-act="pay" data-id="${f.id}">Encaisser</button>` : ""}
          </div>`;
        }).join("")}</div>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "clients", label: "Clients", icon: "users", title: "Clients",
      sub: (S) => `${S.clients.length} clients`,
      render(S) {
        return `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr))">${S.clients.map((k) => {
          const fs = S.factures.filter((f) => f.k === k.id);
          const ds = S.devis.filter((d) => d.k === k.id);
          return `<div class="card card-pad">
            <div style="display:flex;gap:12px;align-items:center"><span class="avatar" style="background:var(--bg);color:var(--ink)">${esc(k.n.split(" ").map((w) => w[0]).slice(0, 2).join(""))}</span><div style="min-width:0"><b style="display:block">${esc(k.n)}</b><span class="small muted">${esc(k.type)} · ${esc(k.v)}</span></div></div>
            <div class="mini-stats"><div><b>${ds.length}</b><span>devis</span></div><div><b>${fs.length}</b><span>factures</span></div><div><b>${eur(sum(fs.filter((f) => f.st === "payee"), fTtc))}</b><span>encaissé</span></div></div>
            <div style="display:flex;gap:8px;margin-top:12px"><button class="btn btn--ghost btn--sm" type="button" data-act="call" data-id="${k.id}">${icon("phone")}Appeler</button><button class="btn btn--ghost btn--sm" type="button" data-act="newDevis" data-k="${k.id}">${icon("plus")}Devis</button></div>
          </div>`;
        }).join("")}</div>`;
      },
    },
  ],

  actions: {
    noop(app) { app.toast("Filtre de démonstration", "Dans votre outil, tous les filtres sont actifs.", "info"); },
    newDevis(app, d) {
      const S = app.S;
      app.modal(`
        <form data-act="createDevis">
          <div class="modal-head"><div><h2>Nouveau devis</h2><p>Choisissez le client et l'objet.</p></div><button class="modal-x" type="button" data-close aria-label="Fermer">${icon("x")}</button></div>
          <div class="modal-body form">
            <div class="field"><label for="nk">Client</label><select class="input" id="nk" name="k">${S.clients.map((c) => `<option value="${c.id}" ${c.id === (d.k || "K1") ? "selected" : ""}>${esc(c.n)}</option>`).join("")}</select></div>
            <div class="field"><label for="no">Objet</label><input class="input" id="no" name="obj" value="Cuisine sur mesure en chêne" required></div>
            <div class="field"><label for="nt">TVA</label><select class="input" id="nt" name="tva"><option value="10">10 % (rénovation d'un logement)</option><option value="20">20 %</option></select></div>
          </div>
          <div class="modal-foot"><button class="btn btn--ghost" type="button" data-close>Annuler</button><button class="btn btn--ac" type="submit">Créer le devis</button></div>
        </form>`);
    },
    createDevis(app, data) {
      const id = nextNum(app.S.devis, "D");
      app.update((S) => { S.devis.unshift({ id, k: data.k, obj: data.obj, tva: +data.tva, st: "brouillon", at: Date.now(), lines: [] }); });
      app.closeModal();
      app.go("devis", { edit: id });
      app.emit("devis:create", { k: data.k });
    },
    editDevis(app, d) { app.ui.edit = d.id; app.render(); window.scrollTo({ top: 0 }); document.querySelector(".app").scrollTop = 0; },
    closeDevis(app) { app.ui.edit = null; app.render(); },
    addLine(app, d) {
      const p = app.S.cat.find((x) => x.id === d.id);
      let n = 0;
      app.update((S) => {
        const dv = S.devis.find((x) => x.id === app.ui.edit);
        dv.lines.forEach((l) => delete l.fresh);
        const ex = dv.lines.find((l) => l.n === p.n);
        if (ex) ex.q += 1; else dv.lines.push({ n: p.n, u: p.u, q: p.u === "ml" ? 4 : p.u === "m²" ? 18 : 1, pu: p.pu, fresh: true });
        n = dv.lines.length;
      });
      app.emit("devis:lines", { n });
    },
    qty(app, d) {
      app.update((S) => {
        const dv = S.devis.find((x) => x.id === app.ui.edit);
        const l = dv.lines[+d.i];
        l.q += +d.d;
        if (l.q <= 0) dv.lines.splice(+d.i, 1);
      });
    },
    sign(app) {
      const dv = app.S.devis.find((x) => x.id === app.ui.edit);
      app.modal(`
        <div class="modal-head"><div><h2>Bon pour accord</h2><p>${esc(client(app.S, dv.k).n)} signe avec le doigt, sur le téléphone ou la tablette.</p></div><button class="modal-x" type="button" data-close aria-label="Fermer">${icon("x")}</button></div>
        <div class="modal-body">
          <div class="sig-sum"><span>${esc(dv.obj)}</span><b>${eur(ttc(dv), true)} TTC</b></div>
          <canvas class="sig-pad" width="1000" height="420" aria-label="Zone de signature"></canvas>
          <p class="small muted" style="margin-top:8px">Signez dans le cadre ci-dessus.</p>
        </div>
        <div class="modal-foot"><button class="btn btn--ghost" type="button" data-act="sigClear">Effacer</button><button class="btn btn--ac" type="button" data-act="sigOk" disabled>${icon("check")}Valider la signature</button></div>`, {
        onOpen(m) {
          const cv = m.querySelector(".sig-pad"), ctx = cv.getContext("2d");
          ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#111";
          let down = false, last = null, len = 0;
          const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * cv.width, ((e.clientY - r.top) / r.height) * cv.height]; };
          cv.addEventListener("pointerdown", (e) => { down = true; last = pos(e); try { cv.setPointerCapture(e.pointerId); } catch {} });
          cv.addEventListener("pointermove", (e) => {
            if (!down) return;
            const p = pos(e);
            ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke();
            len += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p;
            if (len > 120) m.querySelector('[data-act="sigOk"]').disabled = false;
          });
          const up = () => (down = false);
          cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
          app.ui.sigReset = () => { ctx.clearRect(0, 0, cv.width, cv.height); len = 0; m.querySelector('[data-act="sigOk"]').disabled = true; };
        },
      });
    },
    sigClear(app) { app.ui.sigReset?.(); },
    sigOk(app) {
      const cv = document.querySelector(".sig-pad");
      const img = cv.toDataURL("image/png");
      let dv;
      app.update((S) => { dv = S.devis.find((x) => x.id === app.ui.edit); dv.st = "signe"; dv.sig = img; dv.sigAt = Date.now(); });
      app.closeModal();
      app.toast("Devis signé", `${client(app.S, dv.k).n} a donné son accord.`, "ok");
      if (app.auto("acompte")) {
        const id = nextNum(app.S.factures, "F");
        app.update((S) => S.factures.unshift({ id, k: dv.k, obj: `Acompte 30 % : ${dv.obj}`, ht: Math.round(ht(dv) * 0.3), tva: dv.tva, st: "envoyee", due: Date.now() + 8 * DAY, fresh: true }));
        app.log("acompte", `Facture d'acompte ${id} envoyée à ${client(app.S, dv.k).n} (${eur(ht(dv) * 0.3 * (1 + dv.tva / 100))})`);
        setTimeout(() => app.toast("Facture d'acompte envoyée", `${id} · créée et envoyée automatiquement`, "ok"), 900);
        app.notify(`Acompte ${id} envoyé à ${client(app.S, dv.k).n}`, "ok", "Automatique");
      }
      app.emit("devis:sign");
    },
    toInvoice(app) {
      const id = nextNum(app.S.factures, "F");
      let dv;
      app.update((S) => {
        dv = S.devis.find((x) => x.id === app.ui.edit);
        const acompte = sum(S.factures.filter((f) => f.obj === `Acompte 30 % : ${dv.obj}` && f.k === dv.k), (f) => f.ht);
        dv.st = "facture";
        S.factures.forEach((f) => delete f.fresh);
        S.factures.unshift({ id, k: dv.k, obj: acompte ? `Solde : ${dv.obj}` : dv.obj, ht: Math.round(ht(dv) - acompte), tva: dv.tva, st: "envoyee", due: Date.now() + 30 * DAY, fresh: true });
      });
      app.ui.edit = null;
      app.go("factures");
      app.toast("Facture créée et envoyée", `${id} · ${client(app.S, dv.k).n}`, "ok");
      app.emit("facture:create");
    },
    pay(app, d) {
      let f;
      app.update((S) => { f = S.factures.find((x) => x.id === d.id); f.st = "payee"; f.paidAt = Date.now(); });
      app.toast("Paiement enregistré", `${eur(fTtc(f))} · ${client(app.S, f.k).n}`, "ok");
      if (app.auto("avis")) app.log("avis", `Demande d'avis Google envoyée à ${client(app.S, f.k).n}`);
      app.emit("facture:paid");
    },
    relance(app, d) {
      const f = app.S.factures.find((x) => x.id === d.id);
      app.toast("Relance envoyée", `Email poli à ${client(app.S, f.k).n}, avec la facture en pièce jointe.`, "ok");
      app.log("relance", `Relance envoyée pour ${f.id} (${client(app.S, f.k).n})`);
    },
    relanceDevis(app, d) {
      const dv = app.S.devis.find((x) => x.id === d.id);
      app.toast("Relance envoyée", `${client(app.S, dv.k).n} · devis ${dv.id}`, "ok");
    },
    agDone(app, d) { app.update((S) => { const a = S.agenda.find((x) => x.id === d.id); a.done = !a.done; }); },
    call(app, d) { app.toast("Appel lancé", client(app.S, d.id).t, "info"); },
    preview(app) {
      const dv = app.S.devis.find((x) => x.id === app.ui.edit);
      const k = client(app.S, dv.k);
      app.modal(`
        <div class="modal-head"><div><h2>Aperçu du devis</h2><p>Le PDF part par email au client, avec un lien pour signer en ligne.</p></div><button class="modal-x" type="button" data-close aria-label="Fermer">${icon("x")}</button></div>
        <div class="modal-body"><div class="paper">
          <div class="paper-head"><div><b>Menuiserie Morel</b><br>12 chemin des Artisans<br>74000 Annecy<br>SIRET 000 000 000 00000</div><div style="text-align:right"><b style="font-size:20px">DEVIS</b><br>${dv.id}<br>${dateFr(dv.at, { day: "numeric", month: "long", year: "numeric" })}</div></div>
          <p style="margin:18px 0 4px"><b>Client :</b> ${esc(k.n)}, ${esc(k.v)}</p><p><b>Objet :</b> ${esc(dv.obj)}</p>
          <table class="t" style="margin-top:14px"><thead><tr><th>Désignation</th><th class="r">Qté</th><th class="r">P.U. HT</th><th class="r">Total HT</th></tr></thead><tbody>
            ${dv.lines.map((l) => `<tr><td>${esc(l.n)}</td><td class="r">${num(l.q)} ${esc(l.u)}</td><td class="r">${eur(l.pu, true)}</td><td class="r">${eur(l.q * l.pu, true)}</td></tr>`).join("")}
          </tbody></table>
          <div class="totals" style="margin:14px 0 0 auto;max-width:280px">
            <div><span>Total HT</span><b>${eur(ht(dv), true)}</b></div><div><span>TVA ${dv.tva} %</span><b>${eur(ht(dv) * dv.tva / 100, true)}</b></div><div class="totals-big"><span>Total TTC</span><b>${eur(ttc(dv), true)}</b></div>
          </div>
          ${dv.sig ? `<p style="margin-top:16px" class="small">Bon pour accord :</p><img class="sig-img" src="${dv.sig}" alt="Signature">` : `<p style="margin-top:16px" class="small muted">Devis valable 3 mois. Acompte de 30 % à la signature.</p>`}
        </div></div>`, { wide: true });
    },
  },

  missions: [
    { id: "m1", title: "Créez un devis pour Claire Garnier", done: "Devis créé", ev: "devis:create", test: (d) => d.k === "K1", target: '[data-act="newDevis"]',
      hint: "Ce matin, vous prenez les cotes de la cuisine de Claire Garnier. Touchez <b>Créer</b> (ou <b>Nouveau devis</b>) et validez." },
    { id: "m2", title: "Ajoutez au moins 3 prestations", done: "Devis complété en quelques secondes", ev: "devis:lines", test: (d) => d.n >= 3, view: "devis", target: (S, app) => (app.ui.edit ? "[data-chips] .chip" : '[data-act="editDevis"]'),
      hint: "Touchez par exemple <b>Pose de cuisine</b>, <b>Plan de travail</b> et <b>Main d'œuvre</b>. Les totaux et la TVA se calculent tout seuls." },
    { id: "m3", title: "Faites signer le devis sur l'écran", done: "Devis signé · acompte envoyé tout seul", ev: "devis:sign", view: "devis", target: '[data-act="sign"]',
      hint: "Touchez <b>Faire signer sur l'écran</b> et signez avec la souris ou le doigt. Regardez ce qui se passe ensuite : la facture d'acompte part toute seule." },
    { id: "m4", title: "Transformez le devis en facture", done: "Facture envoyée", ev: "facture:create", view: "devis", target: '[data-act="toInvoice"]',
      hint: "Un seul bouton : <b>Transformer en facture</b>. L'acompte déjà facturé est déduit automatiquement." },
    { id: "m5", title: "Demandez à l'IA qui vous doit de l'argent", done: "L'assistant vous a répondu", ev: "ai:ask", test: (d) => d.intent === "impaye", target: '[data-core="ai"]',
      hint: "Ouvrez l'<b>Assistant IA</b> et demandez : <b>« Qui me doit de l'argent ? »</b>" },
  ],

  ai: {
    placeholder: "Qui me doit de l'argent ?",
    suggestions: ["Qui me doit de l'argent ?", "Prépare un devis de cuisine", "Combien j'ai gagné ce mois ?", "Ma journée"],
    intents: [
      { id: "impaye", match: ["doit", "impaye", "retard", "pas paye", "encaisser", "argent"], answer: (S) => {
        const due = S.factures.filter((f) => f.st !== "payee");
        return due.length ? `On vous doit <b>${eur(sum(due, fTtc))}</b> sur ${due.length} facture${due.length > 1 ? "s" : ""} :<ul>${due.map((f) => `<li>${esc(client(S, f.k).n)} : <b>${eur(fTtc(f))}</b>${late(f) ? ` · <span style="color:var(--red)">${Math.round((Date.now() - f.due) / DAY)} j de retard</span>` : ` · échéance ${dateFr(f.due)}`}</li>`).join("")}</ul>${due.some(late) ? `La Mairie de Sévrier a déjà reçu une relance automatique. Voulez-vous que je les appelle demain à 9 h ?<br><button class="btn btn--sm" type="button" data-act="aiRappel">Oui, me le rappeler</button>` : ""}` : "Personne ne vous doit rien. Toutes vos factures sont payées. 🎉";
      } },
      { id: "devis", match: ["prepare", "devis", "redige", "cuisine"], answer: () => `Je prépare un devis de cuisine pour <b>Claire Garnier</b> d'après vos prix habituels : pose (1 450 €), plan de travail chêne 4 ml (756 €), 6 h de main d'œuvre (312 €).<br><button class="btn btn--sm btn--ac" type="button" data-act="aiDevis">Créer ce devis</button>` },
      { id: "ca", match: ["gagne", "chiffre", "ca ", "mois", "combien"], answer: (S) => `Ce mois-ci : <b>${eur(sum(S.factures.filter((f) => f.st === "payee"), fTtc))}</b> encaissés, et <b>${eur(sum(S.factures.filter((f) => f.st !== "payee"), fTtc))}</b> encore à recevoir. C'est 18 % de plus que le mois dernier.` },
      { id: "journee", match: ["journee", "aujourd", "agenda", "rendez"], answer: (S) => `Aujourd'hui :<ul>${S.agenda.map((a) => `<li><b>${a.h}</b> ${esc(a.t)} · ${esc(client(S, a.k).n)}</li>`).join("")}</ul>Trajet total estimé : 1 h 10. Pensez à charger le plan de travail pour 14 h 30.` },
      { id: "tva", match: ["tva", "taux"], answer: () => "Pour des travaux de rénovation dans un logement de plus de 2 ans, la TVA est en général à <b>10 %</b> (5,5 % pour certains travaux d'économie d'énergie). Pour un professionnel, c'est <b>20 %</b>. Vérifiez toujours avec votre comptable." },
    ],
    fallback: "Je peux vous dire qui vous doit de l'argent, préparer un devis, résumer votre journée ou votre chiffre d'affaires.",
  },

  search(S) {
    return [
      ...S.clients.map((k) => ({ group: "Clients", label: k.n, sub: k.v, icon: "users", run: (app) => app.go("clients") })),
      ...S.devis.map((d) => ({ group: "Devis", label: `${d.id} · ${d.obj}`, sub: client(S, d.k).n, icon: "file", keys: client(S, d.k).n, run: (app) => app.go("devis", { edit: d.id }) })),
      ...S.factures.map((f) => ({ group: "Factures", label: `${f.id} · ${f.obj}`, sub: client(S, f.k).n, icon: "receipt", keys: client(S, f.k).n, run: (app) => app.go("factures") })),
    ];
  },
};

cfg.actions.aiRappel = (app) => app.toast("C'est noté", "Rappel demain à 9 h : appeler la Mairie de Sévrier.", "ok");
cfg.actions.aiDevis = (app) => {
  const id = nextNum(app.S.devis, "D");
  app.update((S) => S.devis.unshift({ id, k: "K1", obj: "Cuisine sur mesure en chêne", tva: 10, st: "brouillon", at: Date.now(), lines: [
    { n: "Pose de cuisine", u: "forfait", q: 1, pu: 1450 }, { n: "Plan de travail chêne massif", u: "ml", q: 4, pu: 189 }, { n: "Main d'œuvre", u: "heure", q: 6, pu: 52 },
  ] }));
  app.go("devis", { edit: id });
  app.emit("devis:create", { k: "K1" });
  app.emit("devis:lines", { n: 3 });
};

/* Scénario joué automatiquement (démo visuelle) */
cfg.script = [
  { title: "Votre journée dans la poche", text: "Rendez-vous, chiffre du mois, factures à relancer : tout ce qui compte aujourd'hui, <b>sur votre téléphone</b>.",
    steps: [{ hover: ".kpi", wait: 1000 }, { hover: ".agenda", wait: 1000 }, { click: '[data-act="agDone"][data-id="a1"]', wait: 1400 }] },
  { title: "Un devis en deux minutes, chez le client", text: "Vos prestations habituelles sont prêtes : <b>un geste par ligne</b>, la TVA et les totaux se calculent seuls.",
    steps: [{ click: '[data-act="newDevis"][data-k="K1"]', wait: 1200 }, { click: "dialog.modal button[type=submit]", wait: 1400 },
      { click: '[data-act="addLine"][data-id="p1"]', wait: 700 }, { click: '[data-act="addLine"][data-id="p2"]', wait: 700 }, { click: '[data-act="addLine"][data-id="p5"]', wait: 700 }, { click: '[data-act="qty"][data-i="2"][data-d="1"]', wait: 500 }, { click: '[data-act="qty"][data-i="2"][data-d="1"]', wait: 1200 }] },
  { title: "Signé avec le doigt, sur place", text: "Le client signe sur l'écran. La <b>facture d'acompte part toute seule</b>, sans ressaisie.",
    steps: [{ click: '[data-act="sign"]', wait: 1000 }, { draw: ".sig-pad", wait: 700 }, { click: '[data-act="sigOk"]', wait: 2800 }] },
  { title: "Transformé en facture en un geste", text: "Le chantier est fini : un bouton, et la facture est envoyée. <b>L'acompte déjà payé est déduit</b> automatiquement.",
    steps: [{ click: '[data-act="toInvoice"]', wait: 2400 }] },
  { title: "Les paiements, suivis sans effort", text: "Un virement arrive : la facture passe en payée, et le client reçoit une <b>demande d'avis Google</b>.",
    steps: [{ click: '[data-act="pay"][data-id="F-2026-118"]', wait: 2400 }] },
  { title: "Une IA qui fait la paperasse avec vous", text: "On lui demande qui doit encore de l'argent : elle répond avec <b>vos vraies factures</b>.",
    steps: [{ ask: "Qui me doit de l'argent ?", wait: 3800 }, { closeAI: true, wait: 400 }] },
  { title: "Tout ce qui se répète est automatisé", text: "Acomptes, relances, rappels de rendez-vous, avis clients, envoi au comptable : <b>LOOP s'en charge</b>.",
    steps: [{ go: "auto", wait: 1500 }, { hover: ".switch", wait: 1200 }, { scroll: ".card:nth-child(2) .list", wait: 2400 }] },
];

addAchats(cfg, (now) => ({
  fourn: [
    { n: "Bois & Panneaux Savoie", cat: "Chêne, contreplaqué", delai: "4 jours", ok: 92 },
    { n: "Quincaillerie Alpine", cat: "Charnières, coulisses", delai: "48 h", ok: 96 },
    { n: "Vernis Pro Annecy", cat: "Vernis, huiles", delai: "3 jours", ok: 74 },
  ],
  pos: [
    { id: "BC-0094", f: "Vernis Pro Annecy", n: "Huile dure naturelle 5 L", q: 2, u: "bidons", pu: 89, due: now - 2 * DAY_A, st: "envoye" },
    { id: "BC-0095", f: "Bois & Panneaux Savoie", n: "Plateau chêne massif 30 mm", q: 6, u: "m²", pu: 145, due: now + 3 * DAY_A, st: "envoye" },
    { id: "BC-0093", f: "Quincaillerie Alpine", n: "Coulisses tiroir Blum", q: 12, u: "paires", pu: 24, due: now - 4 * DAY_A, st: "recu" },
  ],
}));

createApp(cfg);
