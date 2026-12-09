/* ==========================================================================
   Loop‑Usine · mini-ERP d'une ligne de conditionnement (fictive)
   Ligne en direct (simulation accélérée), ordres de fabrication, pannes,
   matières premières, maintenance
   ========================================================================== */
import { createApp, esc, num, pct, icon, ring, spark, clamp, draggable } from "./core.js";
import { addAchats } from "./achats.js";
const DAY_A = 864e5;

const NOMINAL = 60;          // cadence maximale de la ligne (flacons / min)
const TICK = 200;            // ms réelles entre deux calculs
const SIM = 3;               // secondes « atelier » simulées par calcul (accéléré pour la démo)
const STATIONS = [
  { id: "rem", n: "Remplissage", ic: "drop" },
  { id: "bou", n: "Bouchage", ic: "wrench" },
  { id: "eti", n: "Étiquetage", ic: "tag" },
  { id: "car", n: "Mise en carton", ic: "box" },
];
const clock = (s) => {
  const m = Math.floor(8 * 60 + s / 60);
  return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
};
const running = (S) => S.ofs.find((o) => o.st === "cours");
const stopReason = (S) => (S.panne ? "panne" : S.mats.some((m) => m.q <= 0) ? "rupture" : !S.on ? "pause" : null);
function kpi(S) {
  const of = running(S) || S.ofs.find((o) => o.id === S.lastOf) || null;
  const made = of ? of.fait : 0;
  const rej = of ? of.rej : 0;
  const run = S.run.up + S.run.down;
  const dispo = run ? S.run.up / run : 1;
  const perf = S.cad / NOMINAL;
  const qual = made ? 1 - rej / made : 1;
  return { of, made, rej, dispo, perf, qual, trs: dispo * perf * qual };
}

const cfg = {
  id: "usine",
  name: "Loop‑Usine",
  sector: "Conditionnement cosmétique · 38 pers.",
  icon: "factory",
  accent: "#a3e635",
  layout: "control",
  theme: "dark",
  pitch: "Votre ligne de production en direct.",
  accentInk: "#111",
  user: { name: "Sophie Laurent", role: "Responsable de production", initials: "SL" },
  finish: "Production suivie en direct, panne réglée en deux clics, matière commandée avant la rupture : votre atelier piloté depuis un écran.",

  initial: () => ({
    on: false, cad: 40, clock: 0, panne: null, panneDone: false,
    run: { up: 0, down: 0 }, hist: Array(40).fill(0), lastOf: null,
    feed: [{ t: "07:58", txt: "Équipe du matin pointée : 6 opérateurs", tone: "info" }],
    ofs: [
      { id: "OF-1042", p: "Gel douche Agrume 250 ml", qte: 400, fait: 0, rej: 0, st: "todo", client: "Maison Alba" },
      { id: "OF-1043", p: "Shampoing Doux 250 ml", qte: 600, fait: 0, rej: 0, st: "todo", client: "Maison Alba" },
      { id: "OF-1044", p: "Crème mains Karité 50 ml", qte: 800, fait: 0, rej: 0, st: "todo", client: "Pharmacie Durand" },
      { id: "OF-1041", p: "Gel douche Menthe 250 ml", qte: 500, fait: 500, rej: 9, st: "done", client: "Maison Alba" },
    ],
    mats: [
      { id: "fla", n: "Flacons vides 250 ml", u: "flacons", q: 5200, seuil: 1000, per: 1 },
      { id: "bou", n: "Bouchons pompe", u: "bouchons", q: 4800, seuil: 1000, per: 1 },
      { id: "eti", n: "Étiquettes « Agrume »", u: "étiquettes", q: 380, seuil: 240, per: 1 },
      { id: "car", n: "Cartons de 12", u: "cartons", q: 310, seuil: 50, per: 1 / 12 },
    ],
    maint: [
      { t: "Hier · 15:20", m: "Étiquetage", c: "Réglage capteur", d: "12 min" },
      { t: "Lundi · 10:05", m: "Remplissage", c: "Changement de buse", d: "25 min" },
    ],
  }),

  notifs: () => [
    { text: "OF-1041 terminé : 500 flacons, TRS 84 %", tone: "ok", sub: "Production" },
    { text: "Maintenance préventive : étiqueteuse dans 3 jours", tone: "info", sub: "Maintenance" },
  ],

  automations: [
    { id: "panne", icon: "alert", name: "Alerte panne", when: "une machine s'arrête", then: "le technicien de maintenance reçoit une alerte sur son téléphone" },
    { id: "reappro", icon: "truck", name: "Réapprovisionnement", when: "une matière passe sous son seuil", then: "la commande est préparée chez le fournisseur, à valider d'un clic" },
    { id: "rapport", icon: "send", name: "Rapport de fin d'OF", when: "un ordre de fabrication est terminé", then: "rapport (quantités, rebuts, TRS) envoyé au responsable et au client" },
    { id: "qualite", icon: "shield", name: "Contrôle qualité", when: "le taux de rebut dépasse 4 %", then: "alerte qualité et ralentissement conseillé" },
    { id: "lot", icon: "tag", name: "Traçabilité", when: "chaque carton est fermé", then: "numéro de lot et date de péremption enregistrés" },
  ],

  views: [
    /* ---------------------------------------------------------------- */
    {
      id: "live", label: "Ligne en direct", short: "Direct", icon: "gauge", title: "Ligne 2 · en direct",
      sub: () => "Simulation accélérée de votre atelier",
      render(S) {
        const k = kpi(S);
        const st = stopReason(S);
        const of = running(S);
        return `
        <div class="live-top">
          <div class="card kpi live-of">
            <p class="kpi-label">${icon("layers")}Ordre en cours</p>
            ${of ? `<p class="kpi-value" style="font-size:20px">${esc(of.id)} · ${esc(of.p)}</p>
              <div class="bar bar--ac" style="margin-top:12px;height:10px"><i data-live="ofbar" style="width:${(of.fait / of.qte) * 100}%"></i></div>
              <p class="kpi-sub"><b data-live="made" class="num">${num(of.fait)}</b> / ${num(of.qte)} flacons · fin estimée <b data-live="eta">${eta(S)}</b></p>`
              : S.lastOf ? `<p class="kpi-value" style="font-size:20px">${esc(S.lastOf)} terminé ✓</p><div class="bar bar--green" style="margin-top:12px;height:10px"><i style="width:100%"></i></div><p class="kpi-sub">${num(S.ofs.find((o) => o.id === S.lastOf).fait)} flacons · ${num(S.ofs.find((o) => o.id === S.lastOf).rej)} rebuts · rapport envoyé</p>`
              : `<p class="kpi-value" style="font-size:20px">Aucun ordre lancé</p><p class="kpi-sub">Allez dans <b>Ordres de fabrication</b> pour lancer l'OF-1042.</p><button class="btn btn--ac btn--sm" type="button" data-go="of" style="margin-top:10px">${icon("play")}Lancer un ordre</button>`}
          </div>
          <div class="card kpi live-trs">
            <div data-live="ring">${ring(k.trs * 100, { size: 104, stroke: 10, label: pct(k.trs * 100), sub: "TRS" })}</div>
            <div class="trs-parts">
              <div><span>Disponibilité</span><b data-live="dispo">${pct(k.dispo * 100)}</b></div>
              <div><span>Performance</span><b data-live="perf">${pct(k.perf * 100)}</b></div>
              <div><span>Qualité</span><b data-live="qual">${pct(k.qual * 100)}</b></div>
            </div>
          </div>
        </div>

        <div class="card line-card">
          <div class="card-head">
            <div><h3>Ligne de conditionnement</h3><p>Heure atelier <b data-live="clock" class="num">${clock(S.clock)}</b></p></div>
            <span data-live="state">${stateBadge(S)}</span>
          </div>
          <div class="line ${of && !st ? "is-run" : ""}" data-live="line" style="--dur:${(60 / S.cad) * 2.2}s">
            <div class="stations">${STATIONS.map((s) => `
              <button class="st ${S.panne === s.id ? "is-down" : ""}" type="button" data-act="station" data-id="${s.id}">
                <span class="st-ic">${icon(s.ic)}</span><b>${s.n}</b><small>${S.panne === s.id ? "En panne" : of && !st ? "En marche" : "À l'arrêt"}</small><i class="st-led"></i>
              </button>`).join("")}
            </div>
            <div class="belt">${Array.from({ length: 14 }, (_, i) => `<span class="btl" style="animation-delay:calc(var(--dur) * -${(i / 14).toFixed(3)})"><i></i></span>`).join("")}</div>
          </div>
          <div class="line-ctrl">
            <button class="btn ${S.on ? "btn--ghost" : ""}" type="button" data-act="toggle" ${of ? "" : "disabled"}>${S.on ? icon("pause") + "Pause" : icon("play") + "Démarrer"}</button>
            <div class="cad">
              <label for="cad"><span>Cadence</span><b data-live="cad" class="num">${S.cad}</b> flacons / min</label>
              <input id="cad" type="range" min="20" max="60" step="5" value="${S.cad}" data-input="cadIn" data-change="cadOk">
              <div class="cad-scale"><span>20</span><span>40</span><span>60</span></div>
            </div>
          </div>
        </div>

        <div class="cols" style="margin-top:14px">
          <div class="card">
            <div class="card-head"><div><h3>Cadence réelle</h3><p>Flacons par minute, en continu</p></div><span class="badge badge--plain" data-live="rej">${of ? num(of.rej) : 0} rebuts</span></div>
            <div class="card-pad" data-live="spark" style="height:150px">${spark(S.hist, { h: 120, max: 70 })}</div>
          </div>
          <div class="card">
            <div class="card-head"><div><h3>Événements</h3><p>Tout est horodaté et tracé</p></div></div>
            <div class="list" data-live="feed">${feed(S)}</div>
          </div>
        </div>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "of", label: "Ordres de fabrication", short: "OF", icon: "kanban", title: "Ordres de fabrication",
      sub: (S) => `${S.ofs.filter((o) => o.st !== "done").length} ordres à produire`,
      render(S) {
        const col = (st, t) => `
          <div class="kb-col" data-drop="${st}">
            <div class="kb-head"><b>${t}</b><span class="badge badge--plain">${S.ofs.filter((o) => o.st === st).length}</span></div>
            ${S.ofs.filter((o) => o.st === st).map((o) => `
              <div class="kb-card card" data-of="${o.id}">
                <div style="display:flex;justify-content:space-between;gap:8px"><b>${o.id}</b><span class="small muted">${esc(o.client)}</span></div>
                <p style="margin:4px 0 10px;font-size:14px">${esc(o.p)}</p>
                <div class="bar ${st === "done" ? "bar--green" : "bar--ac"}"><i style="width:${(o.fait / o.qte) * 100}%"></i></div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px">
                  <span class="small muted num">${num(o.fait)} / ${num(o.qte)}${o.rej ? ` · ${num(o.rej)} rebuts` : ""}</span>
                  ${st === "todo" ? `<button class="btn btn--ac btn--sm" type="button" data-act="start" data-id="${o.id}">${icon("play")}Lancer</button>` : st === "cours" ? `<button class="btn btn--ghost btn--sm" type="button" data-go="live">Voir la ligne</button>` : `<span class="badge badge--green">Terminé</span>`}
                </div>
              </div>`).join("") || `<p class="empty small">Glissez un ordre ici</p>`}
          </div>`;
        return `
          <p class="small muted" style="margin-bottom:12px">${icon("move").replace("<svg", '<svg style="display:inline;width:15px;height:15px;vertical-align:-3px;margin-right:6px"')}Glissez une carte dans « En production », ou touchez <b>Lancer</b>.</p>
          <div class="kanban">${col("todo", "À lancer")}${col("cours", "En production")}${col("done", "Terminés")}</div>`;
      },
      mount(el, app) {
        el.querySelectorAll('.kb-card').forEach((card) => {
          const of = app.S.ofs.find((o) => o.id === card.dataset.of);
          if (of.st !== "todo") return;
          draggable(card, { zones: "[data-drop]", onEnd(dx, dy, zone) { if (zone?.dataset.drop === "cours") startOf(app, of.id); } });
        });
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "mat", label: "Matières", icon: "box", title: "Matières premières",
      sub: () => "Consommées en direct par la ligne",
      count: (S) => S.mats.filter((m) => m.q < m.seuil && !m.cmd).length,
      render(S) {
        return `
        <div class="card"><div class="table-wrap"><table class="t">
          <thead><tr><th>Matière</th><th>Stock</th><th>Autonomie</th><th class="r"></th></tr></thead>
          <tbody>${S.mats.map((m) => {
            const lowQ = m.q < m.seuil;
            return `<tr class="${lowQ && !m.cmd ? "is-alert" : ""}">
              <td><b>${esc(m.n)}</b><div class="bar ${lowQ ? "bar--red" : "bar--green"}" style="margin-top:6px;max-width:200px"><i data-live-mat="${m.id}" style="width:${clamp((m.q / (m.seuil * 3)) * 100, 2, 100)}%"></i></div></td>
              <td class="num"><span data-live-q="${m.id}">${num(Math.max(0, Math.floor(m.q)))}</span> ${esc(m.u)}<div class="small muted">seuil ${num(m.seuil)}</div></td>
              <td class="num" data-live-auto="${m.id}">${autonomy(S, m)}</td>
              <td class="r">${m.cmd ? `<span class="badge badge--blue">${icon("truck").replace("<svg", '<svg style="width:13px;height:13px"')}En livraison</span>` : lowQ ? `<button class="btn btn--ac btn--sm" type="button" data-act="orderMat" data-id="${m.id}">${icon("truck")}Commander</button>` : `<span class="badge badge--green">OK</span>`}</td>
            </tr>`;
          }).join("")}</tbody></table></div></div>
        <p class="small muted" style="margin-top:12px">L'autonomie est recalculée en continu à partir de la cadence de la ligne.</p>`;
      },
    },

    /* ---------------------------------------------------------------- */
    {
      id: "maint", label: "Maintenance", icon: "wrench", title: "Maintenance",
      sub: () => "Interventions et préventif",
      render(S) {
        return `
        <div class="kpis" style="margin-bottom:14px">
          <div class="card kpi"><p class="kpi-label">${icon("wrench")}Interventions (30 j)</p><p class="kpi-value">${S.maint.length + 9}</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("clock")}Temps moyen de réparation</p><p class="kpi-value">14 min</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("gauge")}Disponibilité ligne</p><p class="kpi-value">94 %</p></div>
          <div class="card kpi"><p class="kpi-label">${icon("calendar")}Prochain préventif</p><p class="kpi-value">J-3</p><p class="kpi-sub">Étiqueteuse</p></div>
        </div>
        <div class="card"><div class="card-head"><div><h3>Historique des interventions</h3><p>Chaque arrêt est tracé avec sa cause</p></div></div>
          <div class="table-wrap"><table class="t"><thead><tr><th>Quand</th><th>Machine</th><th>Cause</th><th class="r">Durée</th></tr></thead><tbody>
          ${S.maint.map((m) => `<tr class="${m.fresh ? "is-new" : ""}"><td>${esc(m.t)}</td><td><b>${esc(m.m)}</b></td><td>${esc(m.c)}</td><td class="r">${esc(m.d)}</td></tr>`).join("")}
          </tbody></table></div></div>`;
      },
    },
  ],

  actions: {
    start: (app, d) => startOf(app, d.id),
    toggle(app) { app.update((S) => { S.on = !S.on; }); },
    cadIn(app, v) {
      app.S.cad = +v;
      const b = app.el.querySelector('[data-live="cad"]'); if (b) b.textContent = v;
      const line = app.el.querySelector('[data-live="line"]'); if (line) line.style.setProperty("--dur", (60 / +v) * 2.2 + "s");
    },
    cadOk(app, v) {
      app.save();
      push(app, `Cadence réglée à ${v} flacons / min`, "info");
      if (+v >= 55 && app.auto("qualite")) app.toast("Attention à la qualité", "Au-delà de 50 / min, le taux de rebut augmente.", "warn");
      app.emit("cadence", { v: +v });
    },
    station(app, d) {
      const S = app.S, s = STATIONS.find((x) => x.id === d.id);
      if (S.panne !== d.id) { app.toast(s.n, running(S) ? "Fonctionne normalement · 38 °C · vibrations normales" : "À l'arrêt, prête à démarrer", "info"); return; }
      app.modal(`
        <form data-act="fix">
          <div class="modal-head"><div><h2>Intervention : ${s.n}</h2><p>La ligne est arrêtée depuis ${clock(S.clock).slice(0, 5)}. Indiquez la cause pour la traçabilité.</p></div><button class="modal-x" type="button" data-close aria-label="Fermer">${icon("x")}</button></div>
          <div class="modal-body form">
            <div class="grid" style="gap:8px">
              ${["Bourrage de bouchons", "Pièce usée à remplacer", "Mauvais réglage"].map((c, i) => `<label class="opt"><input type="radio" name="c" value="${c}" ${i === 0 ? "checked" : ""}><span><b>${c}</b><small>${["Le plus fréquent sur cette machine (6 fois ce mois-ci)", "Une demande de pièce sera créée", "Le technicien est prévenu"][i]}</small></span></label>`).join("")}
            </div>
            <div class="ai-tip">${icon("sparkle")}<span><b>Suggestion de l'IA :</b> ces bourrages arrivent surtout au-delà de 50 flacons / min. Pensez à ralentir un peu la cadence.</span></div>
          </div>
          <div class="modal-foot"><button class="btn btn--ghost" type="button" data-close>Plus tard</button><button class="btn btn--ac" type="submit">${icon("play")}Remettre en route</button></div>
        </form>`);
    },
    fix(app, data) {
      const S = app.S;
      const m = STATIONS.find((x) => x.id === S.panne);
      const dur = Math.max(1, Math.round((S.clock - S.panneAt) / 60));
      app.update((st) => {
        st.maint.forEach((x) => delete x.fresh);
        st.maint.unshift({ t: "Aujourd'hui · " + clock(st.clock), m: m.n, c: data.c, d: dur + " min", fresh: true });
        st.panne = null;
      });
      app.closeModal();
      push(app, `${m.n} remise en route (${data.c.toLowerCase()})`, "ok");
      app.toast("Ligne relancée", `${m.n} · arrêt de ${dur} min tracé`, "ok");
      app.emit("machine:fix");
    },
    orderMat(app, d) {
      let m;
      app.update((S) => { m = S.mats.find((x) => x.id === d.id); m.cmd = { q: m.seuil * 4, at: Date.now() + 7000 }; });
      app.toast("Commande envoyée", `${m.n} · ${num(m.seuil * 4)} ${m.u} · arrivée imminente (simulation)`, "ok");
      push(app, `Commande envoyée : ${m.n}`, "info");
      app.emit("mat:order");
    },
  },

  missions: [
    { id: "m1", title: "Lancez l'ordre de fabrication OF-1042", done: "La ligne démarre", ev: "of:start", view: "of", target: '[data-act="start"][data-id="OF-1042"]',
      hint: "Dans <b>Ordres de fabrication</b>, touchez <b>Lancer</b> sur l'OF-1042 (ou glissez la carte dans « En production »). Puis regardez la ligne tourner." },
    { id: "m2", title: "Montez la cadence à 50 flacons / min", done: "Cadence augmentée", ev: "cadence", test: (d) => d.v >= 50, view: "live", target: "#cad",
      hint: "Sur la <b>Ligne en direct</b>, glissez le curseur <b>Cadence</b>. Regardez le TRS : plus vite n'est pas toujours mieux." },
    { id: "m3", title: "Réparez la machine en panne", done: "Panne réglée et tracée", ev: "machine:fix", view: "live", target: ".st.is-down",
      hint: "Une panne va arriver pendant la production. Quand une machine devient <b>rouge</b>, touchez-la pour intervenir." },
    { id: "m4", title: "Commandez les étiquettes avant la rupture", done: "Matière commandée à temps", ev: "mat:order", view: "mat", target: '[data-act="orderMat"]',
      hint: "La ligne consomme les étiquettes en direct. Dans <b>Matières</b>, touchez <b>Commander</b> dès qu'elles passent sous le seuil." },
    { id: "m5", title: "Terminez l'OF-1042", done: "Ordre terminé, rapport envoyé", ev: "of:done", test: (d) => d.id === "OF-1042", view: "live", target: '[data-live="ring"]',
      hint: "Laissez tourner la ligne jusqu'aux 400 flacons. Le rapport part tout seul au responsable." },
    { id: "m6", title: "Demandez à l'IA comment améliorer le TRS", done: "L'assistant vous a répondu", ev: "ai:ask", test: (d) => d.intent === "trs", target: '[data-core="ai"]',
      hint: "Ouvrez l'<b>Assistant IA</b> et demandez : <b>« Comment améliorer mon TRS ? »</b>" },
  ],

  ai: {
    placeholder: "Comment améliorer mon TRS ?",
    suggestions: ["Comment améliorer mon TRS ?", "À quelle heure l'OF sera fini ?", "Quelle matière va manquer ?", "Pourquoi des pannes ?"],
    intents: [
      { id: "trs", match: ["trs", "ameliorer", "rendement", "efficac", "performance"], answer: (S) => {
        const k = kpi(S);
        const worst = [["disponibilité", k.dispo], ["performance", k.perf], ["qualité", k.qual]].sort((a, b) => a[1] - b[1])[0];
        return `Votre TRS est de <b>${pct(k.trs * 100)}</b> (disponibilité ${pct(k.dispo * 100)} × performance ${pct(k.perf * 100)} × qualité ${pct(k.qual * 100)}).<br>Le point faible : la <b>${worst[0]}</b>.<ul><li>À 45 flacons / min, vos rebuts restent sous 2 % : c'est votre <b>cadence idéale</b>.</li><li>Les bourrages de bouchons représentent 60 % de vos arrêts : un nettoyage du bol vibrant chaque matin les réduirait de moitié.</li></ul><button class="btn btn--sm btn--ac" type="button" data-act="aiCad">Régler la cadence à 45</button>`;
      } },
      { id: "fin", match: ["heure", "fini", "termin", "quand", "fin"], answer: (S) => { const of = running(S); return of ? `À la cadence actuelle, l'<b>${of.id}</b> sera terminé vers <b>${eta(S)}</b> (heure atelier). Il reste ${num(of.qte - of.fait)} flacons.` : "Aucun ordre n'est en cours. Lancez l'OF-1042 dans « Ordres de fabrication »."; } },
      { id: "mat", match: ["matiere", "manqu", "rupture", "stock", "etiquet"], answer: (S) => `Autonomie à la cadence actuelle :<ul>${S.mats.map((m) => `<li>${esc(m.n)} : <b>${autonomy(S, m)}</b>${m.q < m.seuil ? " ⚠️" : ""}</li>`).join("")}</ul>${S.mats.some((m) => m.q < m.seuil && !m.cmd) ? `<button class="btn btn--sm" type="button" data-go="mat">Commander maintenant</button>` : ""}` },
      { id: "panne", match: ["panne", "arret", "bourrage", "machine"], answer: () => "Sur 30 jours : <b>11 arrêts</b>, dont 7 sur la boucheuse (bourrages). Ils arrivent surtout l'après-midi et au-delà de 50 flacons / min. Je vous conseille un préventif sur le bol vibrant." },
    ],
    fallback: "Je peux vous parler du TRS, de l'heure de fin de l'ordre en cours, des matières qui vont manquer ou des pannes.",
  },

  search(S) {
    return [
      ...S.ofs.map((o) => ({ group: "Ordres", label: `${o.id} · ${o.p}`, sub: o.client, icon: "layers", run: (app) => app.go("of") })),
      ...S.mats.map((m) => ({ group: "Matières", label: m.n, sub: `${num(m.q)} ${m.u}`, icon: "box", run: (app) => app.go("mat") })),
    ];
  },

  start(app) {
    let n = 0;
    setInterval(() => {
      if (document.hidden || window.__paused) return;
      tick(app);
      if (++n % 5 === 0) { app.save(); paintSlow(app); }
    }, TICK);
  },
};

/* -------------------------------------------------------------------------- */
/* Moteur de simulation                                                       */
/* -------------------------------------------------------------------------- */
function eta(S) {
  const of = running(S);
  if (!of) return "–";
  return clock(S.clock + ((of.qte - of.fait) / S.cad) * 60);
}
function autonomy(S, m) {
  if (m.q <= 0) return "Épuisé";
  const min = m.q / (S.cad * m.per);
  return min > 600 ? "plus d'une journée" : min >= 60 ? `${Math.floor(min / 60)} h ${String(Math.round(min % 60)).padStart(2, "0")}` : `${Math.max(1, Math.round(min))} min`;
}
function stateBadge(S) {
  const of = running(S), st = stopReason(S);
  if (!of) return `<span class="badge">À l'arrêt</span>`;
  if (st === "panne") return `<span class="badge badge--red">Panne</span>`;
  if (st === "rupture") return `<span class="badge badge--red">Rupture de matière</span>`;
  if (st === "pause") return `<span class="badge badge--orange">En pause</span>`;
  return `<span class="badge badge--green">En production</span>`;
}
function feed(S) {
  const c = { ok: "green", bad: "red", warn: "orange", info: "" };
  return S.feed.slice(0, 6).map((f) => `<div class="row"><span class="num small muted" style="width:42px">${f.t}</span><span class="badge badge--${c[f.tone]} badge--plain" style="padding:0;width:8px;height:8px;background:currentColor"></span><div class="row-main"><b style="font-weight:500;white-space:normal">${esc(f.txt)}</b></div></div>`).join("");
}
function push(app, txt, tone = "info") {
  app.S.feed.unshift({ t: clock(app.S.clock), txt, tone });
  app.S.feed = app.S.feed.slice(0, 20);
  const el = app.el.querySelector('[data-live="feed"]');
  if (el) el.innerHTML = feed(app.S);
}
function startOf(app, id) {
  const S = app.S;
  const cur = running(S);
  if (cur) { app.toast("Une seule ligne disponible", `${cur.id} est déjà en production.`, "warn"); return; }
  app.update((st) => { const o = st.ofs.find((x) => x.id === id); o.st = "cours"; st.on = true; st.lastOf = id; st.run = { up: 0, down: 0 }; });
  push(app, `${id} lancé · ligne démarrée`, "ok");
  app.toast(`${id} lancé`, "La ligne démarre. Les matières sont réservées.", "ok");
  app.emit("of:start", { id });
  setTimeout(() => app.go("live"), 450);
}
function tick(app) {
  const S = app.S;
  const of = running(S);
  // Livraisons qui arrivent
  for (const m of S.mats) if (m.cmd && Date.now() >= m.cmd.at) {
    m.q += m.cmd.q; m.cmd = null;
    push(app, `Livraison reçue : ${m.n}`, "ok");
    app.toast("Livraison reçue", `${m.n} · le stock est à jour`, "ok");
    if (app.view === "mat" || app.view === "live") app.render();
  }
  if (!of) return;
  S.clock += SIM;
  const st = stopReason(S);
  if (st) { if (st !== "pause") S.run.down += SIM; S.hist.push(0); S.hist.shift(); paintFast(app); return; }
  S.run.up += SIM;
  // Production de ce pas de temps
  const units = (S.cad / 60) * SIM;
  of._acc = (of._acc || 0) + units;
  let made = Math.floor(of._acc);
  of._acc -= made;
  made = Math.min(made, of.qte - of.fait);
  const rejP = 0.015 + Math.max(0, S.cad - 45) * 0.0045;
  for (let i = 0; i < made; i++) if (Math.random() < rejP) of.rej++;
  of.fait += made;
  for (const m of S.mats) {
    const before = m.q;
    m.q = Math.max(0, m.q - made * m.per);
    if (before >= m.seuil && m.q < m.seuil && !m.cmd) {
      app.notify(`${m.n} sous le seuil`, "warn", "Matières");
      push(app, `${m.n} sous le seuil (${num(m.q)} restants)`, "warn");
      app.toast(`${m.n} sous le seuil`, app.auto("reappro") ? "Commande préparée, à valider dans « Matières »." : "Pensez à commander.", "warn");
      if (app.auto("reappro")) app.log("reappro", `Commande préparée : ${m.n}`);
      app.render();
    }
    if (before > 0 && m.q <= 0) {
      push(app, `Rupture : ${m.n}. Ligne arrêtée.`, "bad");
      app.toast("Ligne arrêtée", `Rupture de ${m.n.toLowerCase()}`, "bad");
      app.render();
    }
  }
  S.hist.push(S.cad + (Math.random() - 0.5) * 4); S.hist.shift();
  // Panne programmée (une fois)
  if (!S.panneDone && of.id === "OF-1042" && of.fait >= 90) {
    S.panne = "bou"; S.panneDone = true; S.panneAt = S.clock;
    push(app, "Bourrage sur la boucheuse : ligne arrêtée", "bad");
    app.toast("Panne : boucheuse", "La ligne est arrêtée. Touchez la machine rouge pour intervenir.", "bad");
    if (app.auto("panne")) { app.notify("Panne sur la boucheuse (ligne 2)", "bad", "Maintenance"); app.log("panne", "Alerte panne envoyée au technicien de maintenance"); }
    app.render();
  }
  // Fin de l'ordre
  if (of.fait >= of.qte) {
    of.st = "done"; S.on = false;
    const k = kpi(S);
    push(app, `${of.id} terminé : ${num(of.fait)} flacons, ${num(of.rej)} rebuts`, "ok");
    app.toast(`${of.id} terminé`, `${num(of.fait)} flacons · ${num(of.rej)} rebuts · TRS ${pct(k.trs * 100)}`, "ok");
    if (app.auto("rapport")) { app.log("rapport", `Rapport ${of.id} envoyé (TRS ${pct(k.trs * 100)})`); app.notify(`Rapport ${of.id} envoyé au client`, "ok", "Automatique"); }
    app.save(); app.render();
    app.emit("of:done", { id: of.id });
    return;
  }
  paintFast(app);
}
/* Mises à jour légères de l'écran, sans tout redessiner */
function paintFast(app) {
  const S = app.S, el = app.el, of = running(S);
  const set = (k, v) => { const n = el.querySelector(`[data-live="${k}"]`); if (n && n.textContent !== v) n.textContent = v; };
  set("clock", clock(S.clock));
  if (of) {
    set("made", num(of.fait));
    const b = el.querySelector('[data-live="ofbar"]'); if (b) b.style.width = (of.fait / of.qte) * 100 + "%";
    set("rej", num(of.rej) + " rebuts");
  }
  const line = el.querySelector('[data-live="line"]');
  if (line) {
    const run = !!of && !stopReason(S);
    line.classList.toggle("is-run", run);
    const stEl = el.querySelector('[data-live="state"]'); const html = stateBadge(S);
    if (stEl && stEl.innerHTML !== html) {
      stEl.innerHTML = html;
      el.querySelectorAll(".st small").forEach((s, i) => (s.textContent = S.panne === STATIONS[i].id ? "En panne" : run ? "En marche" : "À l'arrêt"));
    }
  }
  for (const m of S.mats) {
    const q = el.querySelector(`[data-live-q="${m.id}"]`); if (q) q.textContent = num(Math.max(0, Math.floor(m.q)));
    const bar = el.querySelector(`[data-live-mat="${m.id}"]`); if (bar) bar.style.width = clamp((m.q / (m.seuil * 3)) * 100, 2, 100) + "%";
  }
}
function paintSlow(app) {
  const S = app.S, el = app.el, k = kpi(S);
  const set = (key, v) => { const n = el.querySelector(`[data-live="${key}"]`); if (n) n.textContent = v; };
  set("eta", eta(S)); set("dispo", pct(k.dispo * 100)); set("perf", pct(k.perf * 100)); set("qual", pct(k.qual * 100));
  const r = el.querySelector('[data-live="ring"]');
  if (r) r.innerHTML = ring(k.trs * 100, { size: 104, stroke: 10, label: pct(k.trs * 100), sub: "TRS" });
  const sp = el.querySelector('[data-live="spark"]');
  if (sp) sp.innerHTML = spark(S.hist, { h: 120, max: 70 });
  for (const m of S.mats) { const a = el.querySelector(`[data-live-auto="${m.id}"]`); if (a) a.textContent = autonomy(S, m); }
}

/* Scénario joué automatiquement (démo visuelle) */
const eti = (S) => S.mats.find((m) => m.id === "eti");
cfg.script = [
  { title: "Les ordres de fabrication, en un coup d'œil", text: "On lance l'ordre <b>OF-1042</b> : les matières sont réservées et la ligne démarre.",
    steps: [{ go: "of", wait: 1200 }, { hover: '[data-of="OF-1042"]', wait: 900 }, { click: '[data-act="start"][data-id="OF-1042"]', wait: 2200 }] },
  { title: "Votre ligne, en direct", text: "Chaque flacon est compté. Cadence, rebuts et <b>TRS</b> (le rendement de la ligne) se calculent en continu.",
    steps: [{ hover: '[data-live="ring"]', wait: 1400 }, { hover: ".stations", wait: 1200 }, { hover: '[data-live="spark"]', wait: 1200 }] },
  { title: "Plus vite ? L'outil vous montre le prix à payer", text: "Au-delà de 50 flacons par minute, les rebuts augmentent : <b>LOOP vous prévient</b> tout de suite.",
    steps: [{ range: ["#cad", 55], wait: 2400 }] },
  { title: "Une panne ? Tout le monde est prévenu", text: "La boucheuse se bloque : la ligne s'arrête, le technicien reçoit l'alerte, et <b>chaque arrêt est tracé</b> avec sa cause.",
    steps: [{ until: (S) => !!S.panne || S.panneDone, max: 25000, wait: 1200 }, { click: ".st.is-down", wait: 1800 }, { hover: ".ai-tip", wait: 1600 }, { click: "dialog.modal button[type=submit]", wait: 1800 }] },
  { title: "La matière est commandée avant la rupture", text: "Les étiquettes passent sous le seuil. L'autonomie restante est calculée et <b>la commande part en un clic</b>.",
    steps: [{ until: (S) => eti(S).q < eti(S).seuil, max: 25000, wait: 600 }, { go: "mat", wait: 1300 }, { click: '[data-act="orderMat"]', wait: 1800 }, { go: "live", wait: 800 }] },
  { title: "Ordre terminé, rapport envoyé", text: "Quand les 400 flacons sont faits, le <b>rapport de production</b> part tout seul au responsable et au client.",
    steps: [{ until: (S) => S.ofs.find((o) => o.id === "OF-1042").st === "done", max: 60000, wait: 2600 }] },
  { title: "Une IA qui connaît votre atelier", text: "On lui demande comment gagner en rendement : elle répond avec <b>vos chiffres</b> et règle la cadence idéale.",
    steps: [{ ask: "Comment améliorer mon TRS ?", wait: 3600 }, { click: '[data-act="aiCad"]', wait: 1800 }, { closeAI: true, wait: 400 }] },
  { title: "Tout ce qui se répète est automatisé", text: "Alertes de panne, réapprovisionnement, rapports, traçabilité des lots : <b>LOOP le fait pour vous</b>.",
    steps: [{ go: "auto", wait: 1500 }, { hover: ".switch", wait: 1200 }, { scroll: ".card:nth-child(2) .list", wait: 2400 }] },
];

cfg.actions.aiCad = (app) => {
  app.update((S) => { S.cad = 45; });
  app.toast("Cadence réglée à 45 / min", "Le meilleur équilibre vitesse / qualité.", "ok");
};

addAchats(cfg, (now) => ({
  fourn: [
    { n: "Verpack Industrie", cat: "Flacons PET", delai: "5 jours", ok: 91 },
    { n: "Pompes & Capsules SA", cat: "Bouchons pompe", delai: "1 semaine", ok: 68 },
    { n: "Imprimerie Lumière", cat: "Étiquettes", delai: "3 jours", ok: 95 },
    { n: "Cartonnages du Rhône", cat: "Cartons d'expédition", delai: "4 jours", ok: 89 },
  ],
  pos: [
    { id: "BC-2207", f: "Pompes & Capsules SA", n: "Bouchons pompe blancs", q: 10000, u: "u", pu: 0.12, due: now - 2 * DAY_A, st: "envoye" },
    { id: "BC-2208", f: "Imprimerie Lumière", n: "Étiquettes « Agrume »", q: 5000, u: "u", pu: 0.04, due: now + 1 * DAY_A, st: "envoye" },
    { id: "BC-2209", f: "Verpack Industrie", n: "Flacons vides 250 ml", q: 8000, u: "u", pu: 0.21, due: now + 4 * DAY_A, st: "envoye" },
    { id: "BC-2205", f: "Cartonnages du Rhône", n: "Cartons 12 flacons", q: 600, u: "u", pu: 0.55, due: now - 5 * DAY_A, st: "recu" },
  ],
}));

createApp(cfg);
