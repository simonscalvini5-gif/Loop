/* ==========================================================================
   LOOP · Démo : moteur commun aux 4 mini-ERP
   - état sauvegardé dans le navigateur (localStorage), rien n'est envoyé
   - missions guidées, notifications, palette Ctrl + K, fenêtres, toasts
   - aucune dépendance, aucun outil de compilation (modules JavaScript natifs)
   ========================================================================== */

/* -------------------------------------------------------------------------- */
/* Petits outils                                                              */
/* -------------------------------------------------------------------------- */
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const fmt0 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const fmt1 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 });
const eur0 = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const eur2 = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const num = (n) => fmt0.format(n);
export const num1 = (n) => fmt1.format(n);
export const eur = (n, cents = false) => (cents ? eur2 : eur0).format(n);
export const pct = (n) => fmt0.format(n) + " %";
export const uid = (p = "") => p + Math.random().toString(36).slice(2, 7).toUpperCase();
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const sum = (arr, f = (x) => x) => arr.reduce((t, x) => t + f(x), 0);
export const today = () => new Date();
export const dateFr = (d, opts = { day: "numeric", month: "short" }) =>
  new Date(d).toLocaleDateString("fr-FR", opts);
export const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* -------------------------------------------------------------------------- */
/* Icônes (traits fins, 24 × 24)                                              */
/* -------------------------------------------------------------------------- */
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  site: '<path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6h6v6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  truck: '<path d="M2 6h12v10H2zM14 9h4l3 3.5V16h-7"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.9.7 3.1 2.5 3.5 5.2"/>',
  factory: '<path d="M3 21V10l6 4v-4l6 4V5h6v16z"/><path d="M7 18h2M12 18h2M17 18h2"/>',
  alert: '<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  check: '<path d="M4 12.5 9.5 18 20 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  chart: '<path d="M4 20V11M10 20V4M16 20v-8M2 20h20"/>',
  euro: '<path d="M18 6.5a7 7 0 1 0 0 11"/><path d="M4 10h9M4 14h9"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5L12 19a2.1 2.1 0 0 1-3-3l7.7-7.7a4 4 0 0 1-5-5z"/>',
  left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  pen: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  play: '<path d="M7 4.5v15l12-7.5z"/>',
  pause: '<path d="M7 4h3.5v16H7zM13.5 4H17v16h-3.5z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12.5h12L22 7H6"/>',
  trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4.5a3.5 3.5 0 0 0 4 4.5M16 6h3.5a3.5 3.5 0 0 1-4 4.5M12 13v4M8 21h8M9.5 17h5"/>',
  send: '<path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.5 18a9 9 0 1 1 17 0"/>',
  kanban: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="10" rx="1.5"/><rect x="17" y="4" width="4" height="13" rx="1.5"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>',
  pin: '<path d="M12 21s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
  hammer: '<path d="m15 12-8.5 8.5a2.1 2.1 0 0 1-3-3L12 9"/><path d="M17.6 15 22 10.6 13.4 2 9 6.4z"/>',
  drop: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>',
  shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  move: '<path d="M12 3v18M3 12h18M8 7l4-4 4 4M8 17l4 4 4-4M7 8l-4 4 4 4M17 8l4 4-4 4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
};
export const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;

export const LOGO =
  '<svg class="logo" viewBox="99 73 254 104" aria-hidden="true"><mask id="lg-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="600" height="300"><rect width="600" height="300" fill="#fff"/><path d="M213.5,139.1 L238.5,110.9" stroke="#000" stroke-width="40"/></mask><path d="M226,125 C245,100 265,82 292,82 C322,82 344,100 344,125 C344,150 322,168 292,168 C265,168 245,150 226,125 C205,100 185,82 160,82 C130,82 108,100 108,125 C108,150 130,168 160,168 C185,168 205,150 226,125 Z" fill="none" stroke="currentColor" stroke-width="18" stroke-linejoin="round" mask="url(#lg-cut)"/><path d="M209,144 L243,106" fill="none" stroke="currentColor" stroke-width="18"/></svg>';

/* Version téléchargée : la page est ouverte hors du site, les liens repartent vers erp-loop.fr */
const BASE = window.__loopBase || "";
export const SITE = BASE + "/";
export const QUOTE = BASE + "/#devis";
/* Mode libre (fichier téléchargé, ou ?libre dans l'adresse) : pas de visite guidée, on clique partout */
export const FREE = !!window.__loopFree || new URLSearchParams(location.search).has("libre");

/* -------------------------------------------------------------------------- */
/* Graphiques (SVG)                                                           */
/* -------------------------------------------------------------------------- */

/** Barres verticales. data = [{ label, a, b? }] ; a = noir, b = couleur */
export function bars(data, { h = 190, fmtTop = null, keyA = "a", keyB = "b" } = {}) {
  const W = 600, pad = 22, base = h - 22;
  const max = Math.max(1, ...data.map((d) => Math.max(d[keyA] || 0, d[keyB] || 0))) * 1.1;
  const step = (W - pad) / data.length;
  const two = data.some((d) => d[keyB] != null);
  const bw = Math.min(two ? 18 : 30, step * (two ? 0.32 : 0.6));
  let g = "";
  for (let i = 1; i <= 3; i++) {
    const y = base - (base - 8) * (i / 3);
    g += `<line class="gl" x1="${pad}" x2="${W}" y1="${y}" y2="${y}"/>`;
  }
  data.forEach((d, i) => {
    const cx = pad + step * i + step / 2;
    const ha = ((d[keyA] || 0) / max) * (base - 8);
    if (two) {
      const hb = ((d[keyB] || 0) / max) * (base - 8);
      g += `<rect class="b1 anim" style="animation-delay:${i * 40}ms" x="${cx - bw - 2}" y="${base - ha}" width="${bw}" height="${ha}" rx="4"/>`;
      g += `<rect class="b2 anim" style="animation-delay:${i * 40 + 80}ms" x="${cx + 2}" y="${base - hb}" width="${bw}" height="${hb}" rx="4"/>`;
    } else {
      g += `<rect class="${d.hi ? "b2" : "b1"} anim" style="animation-delay:${i * 40}ms" x="${cx - bw / 2}" y="${base - ha}" width="${bw}" height="${ha}" rx="5"/>`;
      if (fmtTop && d.hi) g += `<text x="${cx}" y="${base - ha - 7}" text-anchor="middle" style="fill:var(--ink);font-weight:700">${esc(fmtTop(d[keyA]))}</text>`;
    }
    g += `<text x="${cx}" y="${h - 4}" text-anchor="middle">${esc(d.label)}</text>`;
  });
  return `<svg class="chart" viewBox="0 0 ${W} ${h}" role="img" aria-label="Graphique">${g}</svg>`;
}

/** Courbe simple. values = [n, n, …] */
export function spark(values, { w = 600, h = 120, fill = true, max = null } = {}) {
  const m = max ?? Math.max(1, ...values) * 1.15;
  const n = Math.max(2, values.length);
  const pts = values.map((v, i) => [(i / (n - 1)) * w, h - (v / m) * (h - 6) - 3]);
  const d = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");
  const area = fill && pts.length ? `<path d="${d} L${pts[pts.length - 1][0]},${h} L0,${h} Z" fill="color-mix(in oklab, var(--ac) 22%, transparent)"/>` : "";
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">${area}<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}

/** Anneau de progression */
export function ring(p, { size = 120, stroke = 11, color = "var(--ac)", label = "", sub = "" } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const off = c * (1 - clamp(p, 0, 100) / 100);
  return `<div class="ring" style="width:${size}px;height:${size}px">
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--track)" stroke-width="${stroke}"/>
      <circle class="ring-p" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
    </svg>
    <div class="ring-val"><b>${esc(label)}</b><span>${esc(sub)}</span></div>
  </div>`;
}

/* -------------------------------------------------------------------------- */
/* Glisser-déposer (souris et doigt, via Pointer Events)                      */
/* -------------------------------------------------------------------------- */
export function draggable(el, { onStart, onMove, onEnd, zones = null, axis = null, threshold = 5 } = {}) {
  let sx = 0, sy = 0, on = false, id = null, zone = null;
  el.style.touchAction = axis === "x" ? "pan-y" : "none";
  el.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || e.target.closest("button, a, input, select")) return;
    sx = e.clientX; sy = e.clientY; id = e.pointerId; on = false;
    try { el.setPointerCapture(id); } catch {}
  });
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!on) {
      if (Math.hypot(dx, dy) < threshold) return;
      on = true; el.classList.add("dragging"); onStart?.(e);
    }
    if (onMove) onMove(axis === "y" ? 0 : dx, axis === "x" ? 0 : dy, e);
    else el.style.transform = `translate(${axis === "y" ? 0 : dx}px, ${axis === "x" ? 0 : dy}px) rotate(${clamp(dx / 30, -3, 3)}deg)`;
    if (zones) {
      el.style.pointerEvents = "none";
      const under = document.elementFromPoint(e.clientX, e.clientY);
      el.style.pointerEvents = "";
      const z = under && under.closest(zones);
      if (z !== zone) { zone?.classList.remove("drop-on"); zone = z; zone?.classList.add("drop-on"); }
    }
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!on) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    el.classList.remove("dragging");
    zone?.classList.remove("drop-on");
    const z = zone; zone = null; on = false;
    onEnd?.(dx, dy, z, e);
    if (!onMove) el.style.transform = "";
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}

/* -------------------------------------------------------------------------- */
/* Confettis (fin de visite)                                                  */
/* -------------------------------------------------------------------------- */
export function confetti() {
  if (reduceMotion) return;
  const cv = document.createElement("canvas");
  cv.className = "confetti";
  document.body.append(cv);
  const ctx = cv.getContext("2d");
  const dpr = Math.min(2, devicePixelRatio || 1);
  const W = (cv.width = innerWidth * dpr), H = (cv.height = innerHeight * dpr);
  const ac = getComputedStyle(document.documentElement).getPropertyValue("--ac").trim() || "#a3e635";
  const cols = [ac, "#111111", "#ffffff", ac, "#d4d4d4"];
  const P = Array.from({ length: 170 }, () => ({
    x: W / 2 + (Math.random() - 0.5) * W * 0.3, y: H * 0.35,
    vx: (Math.random() - 0.5) * 26 * dpr, vy: (-Math.random() * 22 - 8) * dpr,
    w: (6 + Math.random() * 6) * dpr, h: (3 + Math.random() * 4) * dpr,
    r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: cols[(Math.random() * cols.length) | 0],
  }));
  const t0 = performance.now();
  (function f(t) {
    const k = (t - t0) / 2600;
    ctx.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += 0.75 * dpr; p.vx *= 0.985; p.vy *= 0.985;
      p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - k * k);
      ctx.fillStyle = p.c; ctx.strokeStyle = "rgba(0,0,0,.15)";
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (k < 1) requestAnimationFrame(f); else cv.remove();
  })(t0);
}

/* -------------------------------------------------------------------------- */
/* Vue commune : Automatisations                                              */
/* -------------------------------------------------------------------------- */
function autoView(cfg) {
  return {
    id: "auto", label: "Automatisations", short: "Auto", icon: "sparkle",
    title: "Automatisations",
    sub: "Ce que LOOP fait à votre place",
    render(S, app) {
      const on = cfg.automations.filter((a) => app.auto(a.id)).length;
      const ago = (t) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
      return `
      <div class="hello"><h2>Tout ce qui se répète peut être automatisé.</h2><p>${on} automatisations actives. Elles travaillent pour vous, même quand vous êtes sur le terrain.</p></div>
      <div class="cols">
        <div class="card">
          <div class="card-head"><div><h3>Vos règles</h3><p>Quand… alors… : chaque règle se met en pause d'un clic.</p></div></div>
          <div class="list">
            ${cfg.automations.map((a) => `
              <div class="rule ${app.auto(a.id) ? "" : "is-off"}">
                <span class="row-ico row-ico--ac">${icon(a.icon || "sparkle")}</span>
                <div class="rule-main">
                  <b>${esc(a.name)}</b>
                  <p><span class="rule-k">Quand</span> ${esc(a.when)}</p>
                  <p><span class="rule-k">Alors</span> ${esc(a.then)}</p>
                </div>
                <button class="switch" type="button" role="switch" aria-checked="${app.auto(a.id)}" data-core="auto-toggle" data-id="${a.id}" aria-label="${esc(a.name)}"><i></i></button>
              </div>`).join("")}
          </div>
        </div>
        <div class="card">
          <div class="card-head"><div><h3>Journal automatique</h3><p>Ce que LOOP a fait tout seul</p></div></div>
          <div class="list">
            ${S._log.length ? S._log.map((l) => `<div class="row"><span class="row-ico">${icon("check")}</span><div class="row-main" style="white-space:normal"><b style="white-space:normal">${esc(l.text)}</b><span>${esc(l.rule)} · ${ago(l.at)}</span></div></div>`).join("") : `<p class="empty">Rien pour l'instant. Utilisez l'outil : les actions automatiques apparaîtront ici en direct.</p>`}
          </div>
        </div>
      </div>
      <div class="card card-pad ai-promo">
        <span class="ai-mark">${icon("sparkle")}</span>
        <div><b>Et avec l'intelligence artificielle</b><p class="small muted">Posez vos questions en français, faites lire vos bons de livraison et factures fournisseurs, obtenez des prévisions. L'IA s'intègre à votre outil, sur vos propres données.</p></div>
        <button class="btn btn--sm" type="button" data-core="ai">Essayer l'assistant</button>
      </div>`;
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Application                                                                */
/* -------------------------------------------------------------------------- */
/* Clavier de l'ordinateur portable (décor de la vue ordinateur, AZERTY) */
const KEYS = [
  [["esc", 1.3], "F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9", "F10", "F11", "F12", ["", 1.1]],
  ["@", "&", "é", "\"", "'", "(", "§", "è", "!", "ç", "à", ")", "-", ["⌫", 1.5]],
  [["⇥", 1.5], "A", "Z", "E", "R", "T", "Y", "U", "I", "O", "P", "^", "$", ["", 1]],
  [["⇪", 1.8], "Q", "S", "D", "F", "G", "H", "J", "K", "L", "M", "ù", "`", ["↩", 1.2]],
  [["⇧", 1.3], "<", "W", "X", "C", "V", "B", "N", ",", ";", ":", "=", ["⇧", 2.45]],
  ["fn", "⌃", "⌥", ["⌘", 1.3], ["", 5.2], ["⌘", 1.3], "⌥", "◀", ["▲▼", 1, "ud"], "▶"],
];
const KEYBOARD = `<span class="deck"><span class="hinge"></span><span class="kb-wrap"><span class="spk"></span><span class="kb">${KEYS.map((row, r) =>
  `<span class="kb-row${r === 0 ? " kb-fn" : ""}">${row.map((k) => {
    const [t, w = 1, c = ""] = Array.isArray(k) ? k : [k];
    return c === "ud" ? `<span class="key ud" style="flex:${w}"><i>▲</i><i>▼</i></span>` : `<span class="key" style="flex:${w}">${t}</span>`;
  }).join("")}</span>`).join("")}</span><span class="spk"></span></span><span class="pad"></span></span><span class="lip"></span>`;

export function createApp(cfg) {
  const KEY = `loop-demo:${cfg.id}:v1`;
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} },
  };
  const fresh = () => {
    const s = cfg.initial();
    s._m = [];
    s._n = (cfg.notifs ? cfg.notifs() : []).map((n, i) => ({ id: "n" + i, at: Date.now() - (i + 1) * 3.6e6 * 3, unread: false, ...n }));
    return s;
  };
  const AUTO = !!cfg.script && !FREE;
  let playerHint = null;
  window.__autoplay = AUTO;
  let S = AUTO ? fresh() : ls.get(KEY) || fresh();
  S._auto ||= {};
  S._log ||= [];
  if (cfg.automations && !cfg.views.some((v) => v.id === "auto")) cfg.views.push(autoView(cfg));
  const ids = cfg.views.map((v) => v.id);
  let view = ids.includes(location.hash.slice(1)) ? location.hash.slice(1) : ids[0];
  let minimized = ls.get("loop-demo:min") ?? false;
  let finished = S._m.length >= cfg.missions.length;

  // Vue ordinateur ou téléphone (le visiteur choisit, sur grand écran)
  const DKEY = `loop-demo:${cfg.id}:device`;
  let device = ls.get(DKEY) || (cfg.layout === "mobile" ? "phone" : "pc");
  const pcLayout = cfg.layout === "mobile" ? cfg.pcLayout || "side" : cfg.layout || "side";
  const applyDevice = () => { document.documentElement.dataset.layout = device === "phone" ? "mobile" : pcLayout; };
  applyDevice();
  if (cfg.theme) document.documentElement.dataset.theme = cfg.theme;
  document.documentElement.style.setProperty("--ac", cfg.accent);
  document.documentElement.style.setProperty("--ac-ink", cfg.accentInk || "#111");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = "#050505";

  /* ---- Coquille ---------------------------------------------------------- */
  const root = document.getElementById("root");
  root.innerHTML = `
    <div class="ribbon">
      <a class="ribbon-back" href="${BASE ? BASE + "/demo/" : "../"}">${icon("left")}<span>Toutes les démos</span></a>
      <div class="device" role="group" aria-label="Affichage">
        <button type="button" data-device="pc" aria-pressed="${device === "pc"}">${icon("grid")}<span>Ordinateur</span></button>
        <button type="button" data-device="phone" aria-pressed="${device === "phone"}">${icon("phone")}<span>Téléphone</span></button>
      </div>
      <div class="ribbon-end">
        <button class="ribbon-ask" type="button" data-core="ask" title="Recevoir cette démo par e-mail">${icon("send")}<span>Recevoir la démo</span></button>
        <a class="ribbon-cta" href="${QUOTE}">Le même pour moi</a>
      </div>
    </div>
    <div class="mac">
    <div class="screen">
    <div class="app">
      <aside class="side" aria-label="Menu">
        <div class="side-brand"><span class="brand-mark">${icon(cfg.icon)}</span><div><b>${esc(cfg.name)}</b><span>${esc(cfg.sector)}</span></div></div>
        <nav class="side-nav">
          <p class="side-label">Menu</p>
          ${cfg.views.map((v) => `<button class="nav-item" type="button" data-go="${v.id}">${icon(v.icon)}<span>${esc(v.label)}</span><span class="count" hidden></span></button>`).join("")}
        </nav>
        <div class="side-foot">
          <div class="side-card"><b>${esc(cfg.user.name)}</b><br>${esc(cfg.user.role)}</div>
          <button class="side-reset" type="button" data-core="reset">${icon("reset")}Recommencer la démo</button>
        </div>
      </aside>
      <div class="main">
        <header class="top">
          <div class="top-brand"><span class="brand-mark">${icon(cfg.icon)}</span><span class="top-co"><b>${esc(cfg.name)}</b><span>${esc(cfg.sector)}</span></span><div class="top-title"><h1 data-title></h1><p data-sub></p></div></div>
          <div class="top-actions">
            <button class="ai-btn" type="button" data-core="ai">${icon("sparkle")}<span>Assistant IA</span></button>
            <button class="search-btn" type="button" data-core="palette">${icon("search")}<span>Rechercher</span><kbd>Ctrl K</kbd></button>
            <button class="icon-btn only-m" type="button" data-core="palette" aria-label="Rechercher">${icon("search")}</button>
            <button class="icon-btn" type="button" data-core="notifs" aria-label="Notifications" popovertarget="notifs">${icon("bell")}<span class="dot" hidden></span></button>
            <span class="avatar" title="${esc(cfg.user.name)}">${esc(cfg.user.initials)}</span>
          </div>
        </header>
        <nav class="topnav" aria-label="Menu">
          ${cfg.views.map((v) => `<button class="topnav-item" type="button" data-go="${v.id}">${icon(v.icon)}<span>${esc(v.label)}</span><span class="count" hidden></span></button>`).join("")}
        </nav>
        <main class="view" id="view"></main>
      </div>
    </div>
    <div class="toasts" aria-live="polite"></div>
    </div>
    <span class="mac-chin" aria-hidden="true"></span>
    <span class="stand" aria-hidden="true">${KEYBOARD}</span>
    </div>
    <span class="island" aria-hidden="true"></span>
    <nav class="tabbar" aria-label="Menu">
      ${cfg.views.map((v) => `<button class="tab" type="button" data-go="${v.id}">${icon(v.icon)}<span>${esc(v.short || v.label)}</span></button>`).join("")}
    </nav>
    <aside class="phone-side">
      <span class="brand-mark">${icon(cfg.icon)}</span>
      <h2>${esc(cfg.name)}</h2>
      <p>${esc(cfg.pitch || "")}</p>
    </aside>
    <section class="mission" aria-live="polite"></section>
    <div class="notifs" id="notifs" popover></div>
    <dialog class="modal" data-modal></dialog>
    <dialog class="ai" data-ai>
      <div class="ai-head"><span class="ai-mark">${icon("sparkle")}</span><div><b>Assistant LOOP</b><small>Posez vos questions en français</small></div><button class="modal-x" type="button" data-core="ai-close" aria-label="Fermer">${icon("x")}</button></div>
      <div class="ai-msgs" data-ai-msgs></div>
      <div class="ai-chips" data-ai-chips></div>
      <form class="ai-form" data-ai-form><input class="input" name="q" autocomplete="off" placeholder="Ex. : ${esc(cfg.ai?.placeholder || "Que dois-je faire aujourd'hui ?")}" aria-label="Votre question"><button class="btn btn--ac" type="submit" aria-label="Envoyer">${icon("send")}</button></form>
      <p class="ai-note">Démo : les réponses sont simulées à partir des données affichées.</p>
    </dialog>
    <dialog class="ask" data-ask aria-labelledby="ask-title">
      <button class="modal-x" type="button" data-core="ask-close" aria-label="Fermer">${icon("x")}</button>
      <form class="ask-form" data-ask-form novalidate>
        <h2 id="ask-title">Recevoir la démo ${esc(cfg.name)}</h2>
        <p class="ask-lead">Laissez votre adresse e-mail : nous vous envoyons la démo, sous 48 h ouvrées.</p>
        <input type="hidden" name="_subject" value="Demande de démo ${esc(cfg.name)}">
        <input type="hidden" name="_template" value="table">
        <input type="hidden" name="_captcha" value="false">
        <input type="hidden" name="demo" value="${esc(cfg.name)}">
        <input class="ask-hp" type="text" name="_honey" tabindex="-1" autocomplete="off" aria-hidden="true">
        <label class="ask-field">Votre e-mail<input class="input" type="email" name="email" autocomplete="email" required placeholder="nom@entreprise.fr"></label>
        <label class="ask-field">Entreprise <small>(facultatif)</small><input class="input" type="text" name="entreprise" autocomplete="organization"></label>
        <p class="ask-status" role="status" aria-live="polite"></p>
        <button class="btn btn--ac ask-send" type="submit">${icon("send")}<span>Recevoir la démo</span></button>
      </form>
      <div class="ask-done" hidden>
        <span class="ask-ok">${icon("check")}</span>
        <h2>Demande envoyée</h2>
        <p>Merci ! Nous vous envoyons la démo par e-mail, sous 48 h ouvrées.</p>
        <button class="btn" type="button" data-core="ask-close">Continuer la visite</button>
      </div>
    </dialog>
    <dialog class="palette" data-palette>
      <div class="palette-in">${icon("search")}<input type="search" placeholder="Rechercher une page, un client, un produit…" aria-label="Rechercher" data-pal-input></div>
      <div class="palette-list" data-pal-list></div>
    </dialog>`;
  const $ = (s) => root.querySelector(s);
  const viewEl = $("#view");
  const missionEl = $(".mission");
  const toastsEl = $(".toasts");
  const notifEl = $("#notifs");
  const modalEl = $("[data-modal]");
  const palEl = $("[data-palette]");
  const topEl = $(".top");
  const aiEl = $("[data-ai]");
  // La loupe seule n'apparaît que sur petit écran
  const styleM = document.createElement("style");
  styleM.textContent = "@media (min-width:1000px){html:not([data-layout=mobile]) .only-m{display:none!important}}";
  document.head.append(styleM);

  /* ---- API --------------------------------------------------------------- */
  const app = {
    cfg,
    ui: {},
    get S() { return S; },
    get view() { return view; },
    el: viewEl,
    save() { if (!AUTO) ls.set(KEY, S); },
    /** Remet la démo à zéro (utilisé par la lecture automatique) */
    reset() {
      S = fresh(); S._auto = {}; S._log = [];
      app.ui = {};
      if (modalEl.open) modalEl.close();
      if (palEl.open) palEl.close();
      if (aiEl.open) { aiEl.classList.remove("is-open"); aiEl.close(); }
      aiMsgs.innerHTML = "";
      if (hasPopover && notifEl.matches(":popover-open")) notifEl.hidePopover();
      view = ids[0];
      cfg.reset?.(app);
      render();
      window.scrollTo({ top: 0 }); root.querySelector(".app").scrollTop = 0;
    },
    get aiEl() { return aiEl; },
    get modalEl() { return modalEl; },
    openAI: (q) => openAI(q),
    closeAI: () => closeAI(),
    update(fn, { render: r = true } = {}) { fn(S); app.save(); if (r) render(); else paintChrome(); },
    render: () => render(),
    go(id, ui) {
      if (ui) Object.assign(app.ui, ui);
      const changed = id !== view;
      view = id;
      history.replaceState(null, "", "#" + id);
      const run = () => { render(true); if (changed) { window.scrollTo({ top: 0 }); root.querySelector(".app").scrollTop = 0; } };
      if (changed && document.startViewTransition && !reduceMotion) document.startViewTransition(run);
      else run();
      app.emit("view:" + id);
    },
    emit,
    toast,
    notify(text, tone = "info", sub = "") {
      S._n.unshift({ id: uid("n"), text, tone, sub, at: Date.now(), unread: true });
      S._n = S._n.slice(0, 30);
      app.save(); paintChrome();
      const bell = root.querySelector('[data-core="notifs"]');
      bell?.animate?.([{ transform: "rotate(0)" }, { transform: "rotate(14deg)" }, { transform: "rotate(-12deg)" }, { transform: "rotate(0)" }], { duration: 600 });
    },
    modal(html, { wide = false, onOpen } = {}) {
      modalEl.className = "modal" + (wide ? " modal--wide" : "");
      modalEl.innerHTML = html;
      if (!modalEl.open) modalEl.showModal();
      onOpen?.(modalEl);
      return modalEl;
    },
    closeModal() { if (modalEl.open) modalEl.close(); },
    flash(sel) {
      requestAnimationFrame(() => root.querySelectorAll(sel).forEach((el) => {
        el.classList.remove("is-flash"); void el.offsetWidth; el.classList.add("is-flash");
      }));
    },
    done: (id) => S._m.includes(id),
    /** Une automatisation est-elle active ? (toutes le sont au départ) */
    auto: (id) => S._auto[id] !== false,
    /** Inscrit une action faite automatiquement dans le journal */
    log(id, text) {
      const r = cfg.automations?.find((a) => a.id === id);
      S._log.unshift({ at: Date.now(), text, rule: r ? r.name : "" });
      S._log = S._log.slice(0, 40);
      app.save();
    },
    ask: (q) => openAI(q),
  };

  /* ---- Rendu ------------------------------------------------------------- */
  const V = () => cfg.views.find((v) => v.id === view);
  function render(anim = false) {
    const v = V();
    viewEl.innerHTML = v.render(S, app);
    viewEl.classList.toggle("view-anim", anim && !document.startViewTransition);
    v.mount?.(viewEl, app);
    root.querySelector("[data-title]").textContent = v.title || v.label;
    root.querySelector("[data-sub]").textContent = typeof v.sub === "function" ? v.sub(S) : v.sub || cfg.name;
    paintChrome();
  }
  function paintChrome() {
    root.querySelectorAll("[data-go]").forEach((b) => {
      const on = b.dataset.go === view;
      b.classList.toggle("is-on", on);
      if (on) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
      const v = cfg.views.find((x) => x.id === b.dataset.go);
      const c = b.querySelector(".count");
      if (c && v.count) { const n = v.count(S); c.hidden = !n; c.textContent = n; }
    });
    const unread = S._n.filter((n) => n.unread).length;
    const dot = root.querySelector('[data-core="notifs"] .dot');
    dot.hidden = !unread; dot.textContent = unread;
    paintMission();
  }

  /* ---- Missions ---------------------------------------------------------- */
  const M = cfg.missions;
  const current = () => M.find((m) => !S._m.includes(m.id));
  function emit(ev, data) {
    const cur = current();
    if (!AUTO) for (const m of M) {
      if (S._m.includes(m.id) || m.ev !== ev) continue;
      if (m.seq && m !== cur) continue;
      if (m.test && !m.test(data, S)) continue;
      S._m.push(m.id);
      app.save();
      toast(m.done || "Mission réussie", "Mission " + (M.indexOf(m) + 1) + " sur " + M.length + " terminée", "ok");
      minimized = true; ls.set("loop-demo:min", true);
      missionEl.classList.remove("is-pop"); void missionEl.offsetWidth; missionEl.classList.add("is-pop");
      if (S._m.length >= M.length && !finished) { finished = true; setTimeout(finish, 900); }
      break;
    }
    cfg.on?.(ev, data, app);
    paintMission();
  }
  function paintMission() {
    if (AUTO) { missionEl.hidden = true; return; }
    const cur = current();
    const n = S._m.length, T = M.length;
    const c = 2 * Math.PI * 15;
    missionEl.classList.toggle("is-min", minimized);
    missionEl.innerHTML = `
      <button class="mission-head" type="button" data-core="mintoggle" aria-expanded="${!minimized}">
        <span class="mission-ring"><svg viewBox="0 0 36 36"><circle class="tr" cx="18" cy="18" r="15"/><circle class="pr" cx="18" cy="18" r="15" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - n / T)}"/></svg><span>${n}/${T}</span></span>
        <span class="mission-now"><small>${cur ? "Mission " + (M.indexOf(cur) + 1) : "Visite terminée"}</small><b>${esc(cur ? cur.title : "Bravo, vous avez tout vu !")}</b></span>
        ${icon("chev")}
      </button>
      <div class="mission-body">
        <p class="mission-hint">${cur ? cur.hint : "Vous pouvez continuer à explorer librement, ou recommencer la démo."}</p>
        <div class="mission-actions">
          ${cur ? `<button class="btn btn--ac btn--sm" type="button" data-core="show">${icon("eye")}Me montrer</button>` : `<a class="btn btn--ac btn--sm" href="${QUOTE}">Demander un devis</a>`}
          <button class="btn btn--ghost btn--sm" type="button" data-core="mintoggle">Réduire</button>
        </div>
        <div class="mission-steps">
          ${M.map((m, i) => {
            const d = S._m.includes(m.id), now = m === cur;
            return `<div class="mission-step ${d ? "is-done" : ""} ${now ? "is-now" : ""}"><i>${d ? icon("check") : i + 1}</i><span>${esc(m.title)}</span></div>`;
          }).join("")}
        </div>
      </div>`;
    missionEl.querySelector(".mission-head > svg")?.classList.add("mission-chev");
    paintTarget();
  }
  function targetEl() {
    const cur = current();
    if (!cur) return null;
    if (cur.view && cur.view !== view) {
      return [...root.querySelectorAll(`[data-go="${cur.view}"]`)].find(visible) || null;
    }
    if (!cur.target) return null;
    const t = typeof cur.target === "function" ? cur.target(S, app) : cur.target;
    return [...root.querySelectorAll(t)].find(visible) || null;
  }
  const visible = (el) => !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden";
  function paintTarget() {
    root.querySelectorAll(".is-target").forEach((e) => e.classList.remove("is-target"));
    const el = targetEl();
    el?.classList.add("is-target");
  }
  function finish() {
    confetti();
    app.modal(`
      <div class="finish">
        <div class="finish-badge">${icon("trophy")}</div>
        <h2>Visite terminée !</h2>
        <p>${cfg.finish || "Vous venez d'utiliser un outil fait sur mesure."} Imaginez le même, à votre nom, pensé autour de votre façon de travailler.</p>
        <div class="finish-actions">
          <a class="btn btn--ac" href="${QUOTE}">Demander un devis gratuit</a>
          <a class="btn btn--ghost" href="../">Essayer une autre démo</a>
        </div>
        <button class="btn btn--ghost btn--sm" type="button" data-close style="margin-top:12px;border:0">Continuer à explorer</button>
      </div>`);
  }

  /* ---- Toasts ------------------------------------------------------------ */
  function toast(text, sub = "", tone = "ok") {
    const t = document.createElement("div");
    t.className = "toast toast--" + tone;
    t.innerHTML = `${icon(tone === "ok" ? "check" : tone === "bad" ? "alert" : tone === "warn" ? "alert" : "bell")}<div>${esc(text)}${sub ? `<small>${esc(sub)}</small>` : ""}</div>`;
    toastsEl.append(t);
    while (toastsEl.children.length > 2) toastsEl.firstElementChild.remove();
    setTimeout(() => { t.classList.add("is-out"); setTimeout(() => t.remove(), 400); }, 3400);
  }

  /* ---- Notifications ------------------------------------------------------ */
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return "à l'instant";
    if (m < 60) return `il y a ${m} min`;
    const h = Math.round(m / 60);
    return h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`;
  };
  const toneIcon = { bad: ["alert", "var(--red)"], warn: ["alert", "var(--orange)"], ok: ["check", "var(--green)"], info: ["bell", "var(--ink-3)"] };
  function paintNotifs() {
    notifEl.innerHTML = `<div class="notifs-head"><b>Notifications</b><span class="small muted">${S._n.length}</span></div>` +
      (S._n.length ? S._n.map((n) => {
        const [ic, col] = toneIcon[n.tone] || toneIcon.info;
        return `<div class="notif ${n.unread ? "is-new" : ""}"><span style="color:${col}">${icon(ic)}</span><div>${esc(n.text)}<small>${esc(n.sub ? n.sub + " · " : "")}${ago(n.at)}</small></div></div>`;
      }).join("") : `<p class="empty">Aucune notification.</p>`);
  }
  const hasPopover = typeof HTMLElement !== "undefined" && "popover" in HTMLElement.prototype;
  if (hasPopover) {
    notifEl.addEventListener("toggle", (e) => {
      if (e.newState === "open") {
        paintNotifs();
        if (S._n.some((n) => n.unread)) { S._n.forEach((n) => (n.unread = false)); app.save(); paintChrome(); }
      }
    });
  } else {
    notifEl.hidden = true;
    notifEl.style.display = "block";
  }

  /* ---- Palette Ctrl + K ---------------------------------------------------- */
  let palItems = [], palIdx = 0;
  const palInput = palEl.querySelector("[data-pal-input]");
  const palList = palEl.querySelector("[data-pal-list]");
  function openPalette() {
    palInput.value = "";
    paintPalette();
    palEl.showModal();
    palInput.focus();
  }
  function paintPalette() {
    const q = palInput.value.trim().toLowerCase();
    const pages = cfg.views.map((v) => ({ group: "Pages", label: v.label, icon: v.icon, run: () => app.go(v.id) }));
    const extra = (cfg.search ? cfg.search(S, q, app) : []).map((x) => ({ group: x.group || "Résultats", ...x }));
    const core = [
      { group: "Démo", label: "Recommencer la démo", icon: "reset", run: () => resetAsk() },
      { group: "Démo", label: "Voir les autres démos", icon: "grid", run: () => (location.href = "../") },
    ];
    const all = [...pages, ...extra, ...core];
    palItems = q ? all.filter((x) => (x.label + " " + (x.sub || "") + " " + (x.keys || "")).toLowerCase().includes(q)) : [...pages, ...core];
    palIdx = 0;
    let g = "";
    palList.innerHTML = palItems.length ? palItems.map((x, i) => {
      const head = x.group !== g ? `<p class="palette-group">${esc((g = x.group))}</p>` : "";
      return head + `<button class="palette-item ${i === 0 ? "is-on" : ""}" type="button" data-pal="${i}">${icon(x.icon || "right")}<span>${esc(x.label)}</span>${x.sub ? `<small>${esc(x.sub)}</small>` : ""}</button>`;
    }).join("") : `<p class="empty">Aucun résultat pour « ${esc(q)} ».</p>`;
  }
  function runPal(i) {
    const it = palItems[i];
    if (!it) return;
    palEl.close();
    it.run(app);
    emit("palette:pick", { item: it, q: palInput.value.trim().toLowerCase() });
  }
  palInput.addEventListener("input", paintPalette);
  palInput.addEventListener("keydown", (e) => {
    const btns = palList.querySelectorAll("[data-pal]");
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      palIdx = (palIdx + (e.key === "ArrowDown" ? 1 : -1) + btns.length) % Math.max(1, btns.length);
      btns.forEach((b, i) => b.classList.toggle("is-on", i === palIdx));
      btns[palIdx]?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") { e.preventDefault(); runPal(palIdx); }
  });
  palList.addEventListener("click", (e) => { const b = e.target.closest("[data-pal]"); if (b) runPal(+b.dataset.pal); });
  palEl.addEventListener("click", (e) => { if (e.target === palEl) palEl.close(); });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palEl.open ? palEl.close() : openPalette(); }
  });

  /* ---- Assistant IA (simulé) ------------------------------------------------ */
  const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const aiMsgs = aiEl.querySelector("[data-ai-msgs]");
  const aiChips = aiEl.querySelector("[data-ai-chips]");
  const aiForm = aiEl.querySelector("[data-ai-form]");
  function bubble(html, who) {
    const b = document.createElement("div");
    b.className = "ai-msg ai-msg--" + who;
    b.innerHTML = html;
    aiMsgs.append(b);
    aiMsgs.scrollTop = aiMsgs.scrollHeight;
    return b;
  }
  function paintChips() {
    const sug = cfg.ai?.suggestions || [];
    aiChips.innerHTML = sug.map((q) => `<button class="chip" type="button" data-ai-q="${esc(q)}">${esc(q)}</button>`).join("");
  }
  function openAI(q) {
    if (!aiEl.open) aiEl.show();
    aiEl.classList.add("is-open");
    if (!aiMsgs.children.length) {
      bubble(`Bonjour ${esc(cfg.user.name.split(" ")[0])} 👋 Je connais toutes les données de ${esc(cfg.name)}. Posez-moi une question, ou demandez-moi de faire quelque chose à votre place.`, "bot");
      paintChips();
    }
    if (q) askAI(q);
    else setTimeout(() => aiForm.q.focus(), 50);
  }
  function askAI(q) {
    bubble(esc(q), "me");
    const typing = bubble('<span class="ai-dots"><i></i><i></i><i></i></span>', "bot");
    const n = norm(q);
    const intent = (cfg.ai?.intents || []).find((it) => it.match.some((m) => n.includes(m)));
    setTimeout(() => {
      typing.innerHTML = intent ? intent.answer(S, app) : (cfg.ai?.fallback || "Je n'ai pas compris. Essayez une des questions proposées ci-dessous.");
      aiMsgs.scrollTop = aiMsgs.scrollHeight;
      emit("ai:ask", { intent: intent?.id, q: n });
    }, reduceMotion ? 50 : 650 + Math.random() * 400);
  }
  aiForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = aiForm.q.value.trim();
    if (!q) return;
    aiForm.q.value = "";
    askAI(q);
  });
  aiEl.addEventListener("click", (e) => {
    const c = e.target.closest("[data-ai-q]");
    if (c) askAI(c.dataset.aiQ);
  });

  /* ---- Recommencer -------------------------------------------------------- */
  function resetAsk() {
    app.modal(`
      <div class="modal-head"><div><h2>Recommencer la démo ?</h2><p>Toutes vos modifications seront effacées et les missions remises à zéro.</p></div><button class="modal-x" type="button" data-close aria-label="Fermer">${icon("x")}</button></div>
      <div class="modal-foot"><button class="btn btn--ghost" type="button" data-close>Annuler</button><button class="btn" type="button" data-core="reset-ok">Recommencer</button></div>`);
  }

  /* ---- Demande de démo par e-mail (FormSubmit) --------------------------- */
  const askEl = root.querySelector("[data-ask]");
  const askForm = askEl.querySelector("[data-ask-form]");
  const askDone = askEl.querySelector(".ask-done");
  const askStatus = askEl.querySelector(".ask-status");
  const askBtn = askEl.querySelector(".ask-send");
  const openAsk = () => { askForm.hidden = false; askDone.hidden = true; askStatus.textContent = ""; askEl.showModal(); askForm.email.focus(); };
  askEl.addEventListener("click", (e) => { if (e.target === askEl || e.target.closest('[data-core="ask-close"]')) askEl.close(); });
  askForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = askForm.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { askStatus.textContent = "Indiquez une adresse e-mail valide."; askForm.email.focus(); return; }
    askBtn.disabled = true; askStatus.textContent = "Envoi en cours…";
    fetch("https://formsubmit.co/ajax/simon.scalvini@erp-loop.fr", { method: "POST", body: new FormData(askForm), headers: { Accept: "application/json" } })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => { if (d && String(d.success) === "false") throw new Error(d.message); askForm.reset(); askStatus.textContent = ""; askForm.hidden = true; askDone.hidden = false; })
      .catch(() => { askStatus.textContent = "L'envoi n'a pas fonctionné. Réessayez, ou écrivez-nous à simon.scalvini@erp-loop.fr."; })
      .finally(() => { askBtn.disabled = false; });
  });

  /* ---- Événements --------------------------------------------------------- */
  root.addEventListener("click", (e) => {
    if (e.target.closest('[data-core="ask"]')) { openAsk(); return; }
    const dv = e.target.closest("[data-device]");
    if (dv) {
      device = dv.dataset.device; ls.set(DKEY, device);
      const swap = () => { applyDevice(); root.querySelectorAll("[data-device]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.device === device)); render(); };
      document.startViewTransition && !reduceMotion ? document.startViewTransition(swap) : swap();
      return;
    }
    const go = e.target.closest("[data-go]");
    if (go) { e.preventDefault(); app.go(go.dataset.go, go.dataset.ui ? JSON.parse(go.dataset.ui) : null); return; }
    const close = e.target.closest("[data-close]");
    if (close) { e.preventDefault(); app.closeModal(); return; }
    const core = e.target.closest("[data-core]");
    if (core) {
      const k = core.dataset.core;
      if (k === "palette") openPalette();
      else if (k === "ai") aiEl.open ? closeAI() : openAI();
      else if (k === "ai-close") closeAI();
      else if (k === "auto-toggle") {
        const id = core.dataset.id;
        S._auto[id] = !app.auto(id); app.save(); render();
        toast(app.auto(id) ? "Automatisation activée" : "Automatisation mise en pause", cfg.automations.find((a) => a.id === id)?.name || "", app.auto(id) ? "ok" : "warn");
        emit("auto:toggle", { id, on: app.auto(id) });
      }
      else if (k === "reset") resetAsk();
      else if (k === "reset-ok") { ls.del(KEY); location.hash = ""; location.reload(); }
      else if (k === "mintoggle") { minimized = !minimized; ls.set("loop-demo:min", minimized); paintMission(); }
      else if (k === "show") showTarget();
      else if (k === "notifs" && !hasPopover) { notifEl.hidden = !notifEl.hidden; if (!notifEl.hidden) paintNotifs(); }
      return;
    }
    const act = e.target.closest("[data-act]");
    if (act && act.tagName !== "FORM") {
      const fn = cfg.actions[act.dataset.act];
      if (fn) { e.preventDefault(); fn(app, act.dataset, act, e); }
    }
  });
  root.addEventListener("submit", (e) => {
    const f = e.target.closest("form[data-act]");
    if (!f) return;
    e.preventDefault();
    const fn = cfg.actions[f.dataset.act];
    if (fn) fn(app, Object.fromEntries(new FormData(f)), f, e);
  });
  root.addEventListener("change", (e) => {
    const t = e.target.closest("[data-change]");
    if (t) cfg.actions[t.dataset.change]?.(app, t.type === "checkbox" ? t.checked : t.value, t, e);
  });
  root.addEventListener("input", (e) => {
    const t = e.target.closest("[data-input]");
    if (t) cfg.actions[t.dataset.input]?.(app, t.value, t, e);
  });
  modalEl.addEventListener("click", (e) => { if (e.target === modalEl) app.closeModal(); });
  const appEl = root.querySelector(".app");
  const stuck = () => topEl.classList.toggle("is-stuck", scrollY > 4 || appEl.scrollTop > 4);
  addEventListener("scroll", stuck, { passive: true });
  appEl.addEventListener("scroll", stuck, { passive: true });

  function closeAI() { aiEl.classList.remove("is-open"); setTimeout(() => aiEl.close(), 300); }
  aiEl.addEventListener("cancel", (e) => { e.preventDefault(); closeAI(); });

  function showTarget() {
    const cur = current();
    if (!cur) return;
    if (cur.view && cur.view !== view) app.go(cur.view);
    minimized = true; ls.set("loop-demo:min", true); paintMission();
    setTimeout(() => {
      const el = targetEl();
      if (el) {
        el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        el.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.04)" }, { transform: "scale(1)" }], { duration: 600, delay: 350 });
      }
    }, 80);
  }

  /* ---- Démarrage ----------------------------------------------------------- */
  render();
  cfg.start?.(app);
  if (AUTO) {
    // Lecture automatique : les gestes du visiteur sont ignorés, seul le scénario agit
    const allowed = (t) => t.closest?.(".ribbon, .player, .ai-msg a, dialog.ask");
    const block = (e) => {
      if (!e.isTrusted || allowed(e.target)) return;
      if (e.type === "keydown" && !["Enter", " ", "Escape"].includes(e.key) && !((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) return;
      e.stopPropagation(); e.preventDefault();
      if (e.type === "click") playerHint?.();
    };
    ["pointerdown", "click", "keydown", "input", "change", "dblclick", "contextmenu"].forEach((t) => window.addEventListener(t, block, true));
    import("./player.js").then((m) => { playerHint = m.play(app); });
    return app;
  }
  if (!S._welcomed) {
    S._welcomed = true; app.save();
    minimized = false;
    paintMission();
  }
  return app;
}
