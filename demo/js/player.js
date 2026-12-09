/* ==========================================================================
   LOOP · Démo : lecture automatique
   Un faux curseur rejoue un scénario (cfg.script) comme une vidéo :
   le visiteur regarde, il n'a rien à faire.
   ========================================================================== */
import { icon, esc, QUOTE, reduceMotion } from "./core.js";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const visible = (el) => !!el && !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length) && getComputedStyle(el).visibility !== "hidden";
const RESTART = Symbol("restart");

export function play(app) {
  const cfg = app.cfg;
  const scenes = cfg.script;
  const root = document.getElementById("root");
  const pop = "popover" in HTMLElement.prototype;
  let paused = false, restart = false, scene = 0, x = innerWidth / 2, y = innerHeight / 2;

  /* ---- Curseur ---------------------------------------------------------- */
  const cur = document.createElement("div");
  cur.className = "cursor";
  cur.innerHTML = '<i></i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2.8v16.6l4.3-4.1 3 6.7 2.8-1.2-3-6.6 6.1-.3z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  /* ---- Barre de lecture --------------------------------------------------- */
  const bar = document.createElement("div");
  bar.className = "player";
  if (pop) { cur.popover = "manual"; bar.popover = "manual"; }
  root.append(cur, bar);
  const raise = () => {
    if (!pop) return;
    for (const el of [bar, cur]) { try { if (el.matches(":popover-open")) el.hidePopover(); el.showPopover(); } catch {} }
  };
  const place = (nx, ny, ms = 0) => {
    x = nx; y = ny;
    cur.style.transition = ms ? `transform ${ms}ms cubic-bezier(.5,.05,.2,1)` : "none";
    cur.style.transform = `translate(${x}px, ${y}px)`;
  };
  place(x, y);

  function paintBar(end = false) {
    const sc = scenes[scene];
    bar.innerHTML = `
      <div class="player-top">
        <span class="player-live"><i></i>${end ? "Fin de la démo" : `Étape ${scene + 1} sur ${scenes.length}`}</span>
        <div class="player-ctrl">
          <button type="button" data-p="toggle" aria-label="${paused ? "Lecture" : "Pause"}">${icon(paused ? "play" : "pause")}</button>
          <button type="button" data-p="restart" aria-label="Revoir depuis le début">${icon("reset")}</button>
        </div>
      </div>
      ${end ? `
        <b class="player-title">Et le vôtre ressemblerait à quoi ?</b>
        <p class="player-text">Ce que vous venez de voir a été construit pour une entreprise fictive. Le vôtre sera pensé autour de votre métier.</p>
        <div class="player-end"><a class="btn btn--ac btn--sm" href="${QUOTE}">Demander un devis</a><a class="btn btn--ghost btn--sm" href="../">Autres démos</a></div>`
      : `
        <b class="player-title">${esc(sc.title)}</b>
        <p class="player-text">${sc.text}</p>`}
      <div class="player-steps">${scenes.map((_, i) => `<span class="${i < scene || end ? "is-done" : i === scene ? "is-now" : ""}"><i></i></span>`).join("")}</div>
      <p class="player-hint">Cette démo se joue toute seule : regardez, LOOP s'occupe du reste.</p>`;
    raise();
  }
  bar.addEventListener("click", (e) => {
    const b = e.target.closest("[data-p]");
    if (!b) return;
    if (b.dataset.p === "toggle") { paused = !paused; window.__paused = paused; paintBar(scene >= scenes.length); }
    else { restart = true; paused = false; window.__paused = false; }
  });

  /* ---- Outils de geste ---------------------------------------------------- */
  async function gate(ms = 0) {
    const t0 = performance.now();
    do {
      if (restart) throw RESTART;
      while (paused || document.hidden) { await sleep(150); if (restart) throw RESTART; }
      await sleep(Math.min(120, ms || 0));
    } while (performance.now() - t0 < ms);
  }
  async function find(sel, max = 4000) {
    const t0 = performance.now();
    for (;;) {
      const el = typeof sel === "string" ? [...document.querySelectorAll(sel)].find(visible) : sel;
      if (el) return el;
      if (performance.now() - t0 > max) { console.warn("Démo : élément introuvable", sel); return null; }
      await gate(120);
    }
  }
  async function reveal(el) {
    const r = el.getBoundingClientRect();
    // Zone visible : l'écran encadré (ordinateur ou téléphone) ou la fenêtre
    const box = el.closest(".app");
    const framed = box && getComputedStyle(box).overflowY !== "visible";
    const b = framed ? box.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    const mt = framed ? 90 : 120, mb = framed ? 90 : 170;
    if (r.top < b.top + mt || r.bottom > b.bottom - mb) {
      el.scrollIntoView({ block: "center", behavior: reduceMotion ? "auto" : "smooth" });
      await gate(650);
    }
  }
  async function moveTo(el, fx = 0.5, fy = 0.5) {
    await reveal(el);
    const r = el.getBoundingClientRect();
    const nx = r.left + r.width * fx, ny = r.top + r.height * fy;
    const d = Math.hypot(nx - x, ny - y);
    const ms = Math.round(Math.min(1100, 380 + d * 0.7));
    place(nx, ny, ms);
    await gate(ms + 60);
  }
  async function press() {
    cur.classList.remove("is-click"); void cur.offsetWidth; cur.classList.add("is-click");
    await gate(160);
  }
  const ptr = (el, type, cx, cy) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: cx, clientY: cy, pointerId: 7, pointerType: "mouse", button: 0, buttons: type === "pointerup" ? 0 : 1, isPrimary: true }));

  async function click(sel) {
    const el = await find(sel);
    if (!el) return;
    await moveTo(el);
    await press();
    el.focus?.({ preventScroll: true });
    el.click();
    raise();
  }
  async function type(sel, text) {
    const el = await find(sel);
    if (!el) return;
    await moveTo(el, 0.3);
    await press();
    el.focus?.({ preventScroll: true });
    el.value = "";
    for (const ch of text) {
      el.value += ch;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      await gate(reduceMotion ? 0 : 38 + Math.random() * 40);
    }
  }
  async function range(sel, to) {
    const el = await find(sel);
    if (!el) return;
    const min = +el.min, max = +el.max, step = +el.step || 1;
    const fx = (v) => 0.02 + ((v - min) / (max - min)) * 0.96;
    await moveTo(el, fx(+el.value));
    await press();
    const dir = Math.sign(to - el.value);
    while (+el.value !== to) {
      el.value = +el.value + dir * step;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      const r = el.getBoundingClientRect();
      place(r.left + r.width * fx(+el.value), r.top + r.height / 2, 160);
      await gate(190);
    }
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }
  async function drag(sel, dx, dy = 0, toSel = null) {
    const el = await find(sel);
    if (!el) return;
    if (typeof dx === "function") dx = dx(el);
    await moveTo(el, 0.3);
    if (toSel) {
      const t = await find(toSel);
      const a = el.getBoundingClientRect(), b = t.getBoundingClientRect();
      dx = b.left + b.width / 2 - (a.left + a.width * 0.3);
      dy = b.top + Math.min(70, b.height / 2) - (a.top + a.height / 2);
    }
    const sx = x, sy = y;
    ptr(el, "pointerdown", sx, sy);
    await press();
    const n = 26;
    for (let i = 1; i <= n; i++) {
      const k = i / n, e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      place(sx + dx * e, sy + dy * e, 0);
      ptr(el, "pointermove", sx + dx * e, sy + dy * e);
      await gate(28);
    }
    await gate(150);
    ptr(el, "pointerup", sx + dx, sy + dy);
    raise();
  }
  async function draw(sel) {
    const cv = await find(sel);
    if (!cv) return;
    await moveTo(cv, 0.15, 0.6);
    const r = cv.getBoundingClientRect();
    const P = (t) => {
      // une signature : boucle, vague, trait final
      const px = 0.12 + t * 0.74;
      const py = 0.58 + 0.2 * Math.sin(t * 14) * Math.exp(-t * 1.4) - 0.1 * Math.sin(t * 5) + (t > 0.85 ? (t - 0.85) * 0.9 : 0);
      return [r.left + r.width * px, r.top + r.height * py];
    };
    let [cx, cy] = P(0);
    place(cx, cy, 200); await gate(220);
    ptr(cv, "pointerdown", cx, cy);
    for (let i = 1; i <= 60; i++) {
      [cx, cy] = P(i / 60);
      place(cx, cy, 0);
      ptr(cv, "pointermove", cx, cy);
      await gate(22);
    }
    ptr(cv, "pointerup", cx, cy);
  }
  async function ask(q) {
    if (!app.aiEl.open) { await click('[data-core="ai"]'); await gate(450); }
    await type("[data-ai-form] input", q);
    await gate(250);
    const btn = await find('[data-ai-form] button[type="submit"]');
    await moveTo(btn); await press();
    app.aiEl.querySelector("[data-ai-form]").requestSubmit();
    raise();
    await gate(2600);
  }

  async function step(s) {
    if (s.go) {
      const el = await find(`[data-go="${s.go}"]`);
      if (el) { await moveTo(el); await press(); el.click(); }
    }
    else if (s.click) await click(s.click);
    else if (s.type) await type(s.type[0], s.type[1]);
    else if (s.range) await range(s.range[0], s.range[1]);
    else if (s.drag) await drag(s.drag[0], s.drag[1] || 0, s.drag[2] || 0, s.drag[3] || null);
    else if (s.draw) await draw(s.draw);
    else if (s.ask) await ask(s.ask);
    else if (s.hover) { const el = await find(s.hover); if (el) await moveTo(el); }
    else if (s.scroll) { const el = await find(s.scroll); if (el) { el.scrollIntoView({ block: s.block || "center", behavior: "smooth" }); await gate(700); } }
    else if (s.until) { const t0 = performance.now(); while (!s.until(app.S, app) && performance.now() - t0 < (s.max || 30000)) await gate(200); }
    else if (s.run) s.run(app);
    else if (s.closeAI) { const b = await find('[data-core="ai-close"]'); if (b) { await moveTo(b); await press(); app.closeAI(); } }
    raise();
    await gate(s.wait ?? 700);
  }

  /* ---- Boucle ------------------------------------------------------------- */
  async function loop() {
    for (;;) {
      try {
        restart = false;
        app.reset();
        scene = 0;
        paintBar();
        place(innerWidth / 2, innerHeight * 0.45, 600);
        await gate(1200);
        for (scene = 0; scene < scenes.length; scene++) {
          paintBar();
          await gate(900);
          for (const s of scenes[scene].steps) await step(s);
          await gate(scenes[scene].hold ?? 1400);
        }
        paintBar(true);
        place(innerWidth - 60, innerHeight - 60, 900);
        await gate(12000);
      } catch (e) {
        if (e !== RESTART) { console.error(e); await sleep(1500); }
      }
    }
  }
  if (pop) { bar.showPopover(); cur.showPopover(); }
  loop();

  // Appelé quand le visiteur clique dans la démo
  return () => {
    bar.classList.remove("is-hint"); void bar.offsetWidth; bar.classList.add("is-hint");
    raise();
  };
}
