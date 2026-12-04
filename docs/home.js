"use strict";

/* ---------------------------------------------------------------------------
 * Snowtify — home page motion
 * i18n · hero word reveal · ambient snow that settles on the app frame ·
 * scroll-linked frame tilt, statement and self-repair scene · in-app update
 * card · installer terminal replay · reveals. Everything honours
 * prefers-reduced-motion and pauses when off-screen.
 * ------------------------------------------------------------------------- */

const REPO = "BySnow0/snowtify";
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);

/* ---------- i18n ---------- */

const es = {
  skip: "Saltar al contenido",
  "nav.repair": "Auto-reparación",
  "nav.updates": "Actualizaciones",
  "nav.install": "Instalar",
  "nav.docs": "Docs",
  "hero.pill": "Auto-reparación y actualizaciones en la app",
  "hero.t1": "Spotify,",
  "hero.t2": "bajo cero.",
  "hero.lead": "Temas, extensiones y Marketplace para Spotify. Personalízalo una vez: se queda así, incluso cuando Spotify se actualiza.",
  "hero.hint": "Windows · PowerShell · se conservan tus temas y extensiones",
  statement: "Spotify se actualiza solo cada pocas semanas. Cada vez, tus temas y extensiones desaparecen. Snowtify los devuelve antes de que te des cuenta.",
  "repair.label": "Auto-reparación",
  "repair.t1": "Spotify se actualizó.",
  "repair.t2": "Ya está arreglado.",
  "repair.s1a": "Spotify se actualiza solo",
  "repair.s1b": "La versión nueva sustituye tu tema y tus extensiones.",
  "repair.s2a": "El guardián lo detecta",
  "repair.s2b": "Una comprobación mínima cada pocos segundos ve el cambio.",
  "repair.s3a": "Todo vuelve",
  "repair.s3b": "Se reaplica tu configuración exacta y Spotify se reinicia.",
  "updates.label": "Actualizaciones en la app",
  "updates.t1": "¿Versión nueva?",
  "updates.t2": "Se instala sola.",
  "updates.lead": "La nueva versión de Snowtify aparece dentro de Spotify. Se descarga, reaplica tu configuración y reinicia: sin PowerShell, sin copiar y pegar.",
  "updates.f1a": "Mantiene tu configuración",
  "updates.f1b": "Temas, extensiones y ajustes se quedan como están.",
  "updates.f2a": "Al día con Spicetify",
  "updates.f2b": "Las versiones de Spicetify se integran en horas.",
  "updates.f3a": "Nunca se queda roto",
  "updates.f3b": "Si algo falla, vuelve el Spotify original.",
  "install.label": "Instalar",
  "install.t1": "Un comando.",
  "install.t2": "Y empieza a nevar.",
  "install.replay": "Repetir",
  "install.hint": "Ejecútalo como usuario normal. ¿Ya usas Spicetify? No pierdes nada: misma configuración, mismo Marketplace.",
  "footer.by": "Un proyecto independiente basado en Spicetify CLI. Sin relación con Spotify.",
  "footer.releases": "Versiones",
  "uc.label": "Actualización disponible",
  "uc.title": "Actualizando Snowtify",
  "uc.done": "Snowtify está al día",
  "uc.s1": "Descargando la nueva versión",
  "uc.s2": "Aplicando tu tema y extensiones",
  "uc.s3": "Reiniciando Spotify",
  "uc.step": "Paso {n} de 3",
  "uc.finished": "Listo",
  "uc.kept": "Tus temas, extensiones y ajustes se quedan tal cual.",
  "g.idle": "guard · vigilando Spotify {v}",
  "g.warn": "Spotify actualizado {a} → {b}",
  "g.work": "Falta la personalización · reparando…",
  "g.ok": "✓ Reparado en 2,1 s",
  "t.find": "Buscando la última versión",
  "t.down": "Descargando Snowtify",
  "t.unpack": "Descomprimiendo",
  "t.path": "Añadiendo snowtify al PATH",
};

const en = {
  "uc.label": "Update available",
  "uc.title": "Updating Snowtify",
  "uc.done": "Snowtify is up to date",
  "uc.s1": "Downloading the new version",
  "uc.s2": "Applying your theme and extensions",
  "uc.s3": "Restarting Spotify",
  "uc.step": "Step {n} of 3",
  "uc.finished": "Done",
  "uc.kept": "Your themes, extensions and settings stay exactly as they are.",
  "g.idle": "guard · watching Spotify {v}",
  "g.warn": "Spotify updated {a} → {b}",
  "g.work": "Customization missing · repairing…",
  "g.ok": "✓ Repaired in 2.1 s",
  "t.find": "Finding the latest version",
  "t.down": "Downloading Snowtify",
  "t.unpack": "Unpacking",
  "t.path": "Adding snowtify to your PATH",
};

const i18nNodes = $$("[data-i18n]");
i18nNodes.forEach((n) => (en[n.dataset.i18n] ??= n.innerHTML));

let lang = "en";
const t = (k) => (lang === "es" ? es[k] : undefined) ?? en[k] ?? k;

function setLanguage(next) {
  lang = next === "es" ? "es" : "en";
  document.documentElement.lang = lang;
  i18nNodes.forEach((n) => (n.innerHTML = t(n.dataset.i18n)));
  $$("[data-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === lang)));
  try {
    localStorage.setItem("snowtify-lang", lang);
  } catch {}
  splitHeadline(true);
  splitStatement();
  document.dispatchEvent(new CustomEvent("languagechange"));
}

$$("[data-lang]").forEach((b) => b.addEventListener("click", () => setLanguage(b.dataset.lang)));

/* ---------- Headline: word-by-word reveal ---------- */

function splitHeadline(instant) {
  const h1 = $("[data-split]");
  if (!h1) return;
  let i = 0;
  h1.querySelectorAll("[data-i18n]").forEach((part) => {
    part.innerHTML = part.textContent
      .trim()
      .split(/\s+/)
      .map((word) => `<span class="w" style="--d:${instant ? 0 : 150 + i++ * 110}ms">${word}</span>`)
      .join(" ");
  });
}

/* ---------- Statement: words light up as you scroll ---------- */

const KEYWORDS = /^(snowtify|disappear|desaparecen|notice\.?|cuenta\.?)/i;
let statementWords = [];

function splitStatement() {
  const p = $("[data-words]");
  if (!p) return;
  p.innerHTML = p.textContent
    .trim()
    .split(/\s+/)
    .map((w) => `<span class="w${KEYWORDS.test(w) ? " k" : ""}">${w}</span>`)
    .join(" ");
  statementWords = $$(".w", p);
}

/* ---------- Boot language ---------- */

let saved = null;
try {
  saved = localStorage.getItem("snowtify-lang");
} catch {}
setLanguage(saved || ((navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en"));
splitHeadline(false);

/* ---------- Intro + reveals ---------- */

requestAnimationFrame(() => {
  $("[data-split]")?.classList.add("in");
  $$("[data-rise]").forEach((n, i) => {
    n.style.setProperty("--d", `${450 + i * 120}ms`);
    n.classList.add("in");
  });
  $("[data-frame]")?.classList.add("in");
});

const revealer = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      revealer.unobserve(e.target);
    }),
  { threshold: 0.2, rootMargin: "0px 0px -8% 0px" },
);
$$("[data-reveal]").forEach((n) => revealer.observe(n));

/* ---------- Nav ---------- */

const nav = $("[data-nav]");

/* ---------- Copy ---------- */

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  const text = document.getElementById(button.dataset.copy)?.textContent.trim();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = Object.assign(document.createElement("textarea"), { value: text });
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  button.classList.add("done");
  clearTimeout(button._t);
  button._t = setTimeout(() => button.classList.remove("done"), 1800);
});

/* ---------- Live version ---------- */

let latestVersion = "2.46.7-snow.2";
const previousVersion = (v) => {
  const m = v.match(/^(.*-snow\.)(\d+)$/);
  return m && +m[2] > 1 ? `${m[1]}${+m[2] - 1}` : v.replace(/-snow\.\d+$/, "-snow.0");
};

(async () => {
  try {
    const cached = JSON.parse(sessionStorage.getItem("snowtify-release") || "null");
    let version = cached && Date.now() - cached.at < 3600000 ? cached.version : null;
    if (!version) {
      const r = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`);
      if (!r.ok) return;
      version = String((await r.json()).tag_name || "").replace(/^v/, "");
      if (!version) return;
      sessionStorage.setItem("snowtify-release", JSON.stringify({ version, at: Date.now() }));
    }
    latestVersion = version;
    $$("[data-version]").forEach((n) => (n.textContent = `v${version}`));
    document.dispatchEvent(new CustomEvent("languagechange"));
  } catch {}
})();

/* ---------- Ambient snow (settles on the app frame) ---------- */

const frame = $("[data-frame]");

function startSnow(canvas) {
  const ctx = canvas.getContext("2d");
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const sprites = [1.1, 1.6, 2.3, 3.2].map((r) => {
    const px = Math.ceil(r * 4) + 2;
    const c = Object.assign(document.createElement("canvas"), { width: px, height: px });
    const g = c.getContext("2d");
    const grad = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
    grad.addColorStop(0, "rgba(245,252,255,1)");
    grad.addColorStop(0.4, "rgba(220,244,255,0.75)");
    grad.addColorStop(1, "rgba(220,244,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, px, px);
    return { c, size: r * 4 };
  });

  let w = 0;
  let h = 0;
  let flakes = [];
  const mouse = { x: -999, y: -999 };
  const BIN = 4;
  let pile = [];

  const spawn = (anywhere) => {
    const depth = Math.random() ** 2;
    return {
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -8,
      vx: 0,
      depth,
      sprite: sprites[Math.min(3, Math.floor(depth * 4))],
      speed: 9 + depth * 34,
      alpha: 0.15 + depth * 0.6,
      sway: 4 + Math.random() * 12,
      phase: Math.random() * 6.3,
    };
  };

  const resize = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    flakes = Array.from({ length: Math.round(Math.min(120, (w * h) / 14000)) }, () => spawn(true));
  };
  resize();
  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  let last = performance.now();
  const loop = (now) => {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = now / 1000;
    const wind = Math.sin(time / 5) * 8;

    // Where the top edge of the app frame is on screen right now.
    let edge = null;
    if (frame && frame.classList.contains("in")) {
      const r = frame.getBoundingClientRect();
      const k = parseFloat(getComputedStyle(frame).getPropertyValue("--scale")) || 1;
      const width = frame.offsetWidth * k;
      const left = r.left + (r.width - width) / 2;
      if (r.top > -20 && r.top < h) {
        edge = { left: left + 14, right: left + width - 14, top: r.top };
        const bins = Math.ceil((edge.right - edge.left) / BIN);
        if (pile.length !== bins) pile = new Array(bins).fill(0);
      }
    }

    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const dx = f.x - mouse.x;
      const dy = f.y - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 9000) f.vx += (dx / Math.sqrt(d2 + 1)) * 900 * dt * (1 - d2 / 9000);
      f.vx *= 0.94;
      f.x += (wind * f.depth + f.vx) * dt;
      const prevY = f.y;
      f.y += f.speed * dt;

      // Nearer flakes land on the frame and build a soft cap.
      if (edge && f.depth > 0.35 && f.x > edge.left && f.x < edge.right) {
        const b = Math.floor((f.x - edge.left) / BIN);
        const top = edge.top - pile[b];
        if (prevY < top && f.y >= top) {
          for (let j = -2; j <= 2; j++) {
            const n = b + j;
            if (pile[n] !== undefined) pile[n] = Math.min(9, pile[n] + (j === 0 ? 1.1 : 0.45) * f.depth);
          }
          flakes[i] = spawn(false);
          continue;
        }
      }
      if (f.y > h + 10 || f.x < -20 || f.x > w + 20) {
        flakes[i] = spawn(false);
        continue;
      }
      const s = f.sprite.size;
      ctx.globalAlpha = f.alpha;
      ctx.drawImage(f.sprite.c, f.x + Math.sin(time + f.phase) * f.sway - s / 2, f.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;

    if (edge && pile.length) {
      // Smooth, slowly melting snow line.
      for (let b = 0; b < pile.length; b++) {
        const n = (pile[b - 1] ?? pile[b]) * 0.25 + pile[b] * 0.5 + (pile[b + 1] ?? pile[b]) * 0.25;
        pile[b] = Math.max(0, n - dt * 0.05);
      }
      const grad = ctx.createLinearGradient(0, edge.top - 10, 0, edge.top + 1);
      grad.addColorStop(0, "rgba(240,250,255,0.95)");
      grad.addColorStop(1, "rgba(200,236,250,0.55)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(edge.left, edge.top + 1);
      for (let b = 0; b < pile.length; b++) ctx.lineTo(edge.left + b * BIN + BIN / 2, edge.top + 1 - pile[b]);
      ctx.lineTo(edge.right, edge.top + 1);
      ctx.closePath();
      ctx.shadowColor = "rgba(180,235,255,0.6)";
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  };
  requestAnimationFrame(loop);
}

if (!reduced) startSnow($("#snow"));

/* ---------- Hero seek bar ---------- */

const seek = $("[data-seek]");
if (seek && !reduced) {
  const start = performance.now();
  const tick = (now) => {
    seek.style.transform = `scaleX(${0.36 + (((now - start) / 1000 / 232) % 0.64)})`;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- Self-repair scene ---------- */

const repair = $("[data-repair]");
const mini = $("[data-mini]");
const app = $("[data-app]");
let miniApp = null;

if (mini && app) {
  miniApp = app.cloneNode(true);
  miniApp.removeAttribute("data-app");
  miniApp.setAttribute("aria-hidden", "true");
  miniApp.querySelector("[data-seek]")?.removeAttribute("data-seek");
  mini.append(miniApp);
  new ResizeObserver(() => mini.style.setProperty("--k", String(mini.clientWidth / 1100))).observe(mini);
}

const guard = $("[data-guard]");
const guardText = $("[data-guard-text]");
const verNode = $("[data-ver]");
const steps = $$("[data-step]");
const track = $("[data-track]");
let repairMode = "";

function setGuard(mode) {
  if (mode === repairMode) return;
  repairMode = mode;
  guard.dataset.mode = mode;
  const text = t(`g.${mode}`).replace("{v}", mode === "idle" ? "1.3.6" : "1.3.9").replace("{a}", "1.3.6").replace("{b}", "1.3.9");
  guardText.classList.add("swap");
  setTimeout(() => {
    guardText.textContent = text;
    guardText.classList.remove("swap");
  }, 200);
}
document.addEventListener("languagechange", () => {
  const m = repairMode;
  repairMode = "";
  if (guard && m) setGuard(m);
});

function updateRepair() {
  if (!repair || !miniApp) return;
  const r = repair.getBoundingClientRect();
  const p = clamp(-r.top / (r.height - window.innerHeight));
  track?.style.setProperty("--p", String(p));
  const step = p < 0.12 ? -1 : p < 0.4 ? 0 : p < 0.66 ? 1 : 2;
  steps.forEach((s, i) => s.classList.toggle("on", i <= step && (i === step || step === 2)));
  miniApp.classList.toggle("stock", step === 0 || step === 1);
  verNode.textContent = step === -1 ? "Spotify 1.3.6" : "Spotify 1.3.9";
  setGuard(step === -1 ? "idle" : step === 0 ? "warn" : step === 1 ? "work" : "ok");
  // Quick "restart" flash right at the hand-off to the repaired state.
  const flash = clamp(1 - Math.abs(p - 0.66) / 0.025);
  mini.style.setProperty("--flash", String(flash * 0.9));
}

/* ---------- Scroll-linked motion ---------- */

const statement = $("[data-words]");
const wordmark = $("[data-wordmark]");
let ticking = false;

function onScroll() {
  ticking = false;
  const y = window.scrollY;
  const vh = window.innerHeight;
  nav?.classList.toggle("scrolled", y > 40);

  if (frame && !reduced) {
    const p = ease(clamp(y / (vh * 0.55)));
    frame.style.setProperty("--tilt", `${22 * (1 - p)}deg`);
    frame.style.setProperty("--scale", String(0.92 + 0.08 * p));
    frame.style.setProperty("--lift", `${-30 * p}px`);
  }

  if (statement && statementWords.length) {
    const r = statement.getBoundingClientRect();
    const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
    const n = statementWords.length;
    statementWords.forEach((w, i) => w.style.setProperty("--o", String(clamp(p * n * 1.15 - i))));
  }

  updateRepair();

  if (wordmark) {
    const r = wordmark.getBoundingClientRect();
    wordmark.style.setProperty("--wy", `${clamp((r.top - vh * 0.6) / (vh * 0.4)) * 30}%`);
  }
}

window.addEventListener(
  "scroll",
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  },
  { passive: true },
);
window.addEventListener("resize", onScroll);
document.addEventListener("languagechange", onScroll);
onScroll();

/* ---------- Update card ---------- */

const ICON = {
  ring: '<svg viewBox="0 0 60 60" aria-hidden="true"><defs><linearGradient id="ucg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fe3fb" stop-opacity="0"/><stop offset="1" stop-color="#c9f1ff"/></linearGradient></defs><circle cx="30" cy="30" r="28" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1.5"/><circle cx="30" cy="30" r="28" fill="none" stroke="url(#ucg)" stroke-width="2" stroke-linecap="round" stroke-dasharray="70 106"/></svg>',
  arrow: '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="#4d626b" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg>',
  check: '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 6.2 5 8.5l4.5-5"/></svg>',
  shield: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" aria-hidden="true"><path d="M8 1.5 2.5 3.5v4c0 3.3 2.3 5.9 5.5 7 3.2-1.1 5.5-3.7 5.5-7v-4L8 1.5Z"/><path d="m5.6 8 1.7 1.7 3.2-3.4" stroke-linecap="round"/></svg>',
};
const UC_STEPS = [
  { percent: 28, at: 0 },
  { percent: 64, at: 2600 },
  { percent: 92, at: 5400 },
  { percent: 100, at: 7600 },
];

$$("[data-update-card]").forEach((card) => {
  let state = 0;
  let shown = 5;
  let timers = [];
  const render = () => {
    const done = state >= 3;
    card.classList.toggle("complete", done);
    card.innerHTML = `
      <div class="uc-head">
        <div class="uc-mark">${ICON.ring}<img src="assets/snowtify-icon.png" alt=""></div>
        <div><span class="uc-eyebrow">${t("uc.label")}</span><div class="uc-title">${t(done ? "uc.done" : "uc.title")}</div></div>
      </div>
      <div class="uc-versions"><span class="uc-pill">v${previousVersion(latestVersion)}</span>${ICON.arrow}<span class="uc-pill new">v${latestVersion}</span></div>
      <div class="uc-meta"><span>${done ? t("uc.finished") : t("uc.step").replace("{n}", state + 1)}</span><strong>${UC_STEPS[state].percent}%</strong></div>
      <div class="uc-track"><div class="uc-fill"></div></div>
      <ol class="uc-steps">${["uc.s1", "uc.s2", "uc.s3"].map((k, i) => `<li class="${i < state ? "done" : i === state ? "active" : ""}"><span class="uc-dot">${ICON.check}</span><span>${t(k)}</span></li>`).join("")}</ol>
      <p class="uc-foot">${ICON.shield}<span>${t("uc.kept")}</span></p>`;
    const fill = card.querySelector(".uc-fill");
    const target = UC_STEPS[state].percent;
    fill.style.transform = `scaleX(${shown / 100})`;
    requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.transform = `scaleX(${target / 100})`)));
    shown = target;
  };
  const play = () => {
    timers.forEach(clearTimeout);
    shown = 5;
    timers = UC_STEPS.map((s, i) => setTimeout(() => ((state = i), render()), s.at));
    timers.push(setTimeout(play, 12000));
  };
  document.addEventListener("languagechange", render);
  render();
  if (reduced) return;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) play();
    else timers.forEach(clearTimeout);
  }, { threshold: 0.4 }).observe(card);
});

/* ---------- Installer terminal replay ---------- */

const term = $("[data-term]");
const termBody = $("[data-term-body]");

if (term && termBody) {
  const FLAKE = "\u2744";
  const CHECK = "\u2713";
  const SPIN = "⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏";
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let run = 0;
  let raf = 0;

  const measure = () => {
    const probe = Object.assign(document.createElement("span"), { textContent: "x".repeat(100) });
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:pre;font:inherit";
    termBody.append(probe);
    const cw = probe.getBoundingClientRect().width / 100;
    probe.remove();
    const cs = getComputedStyle(termBody);
    const cols = Math.floor((termBody.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) / cw);
    const rows = Math.floor((termBody.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / parseFloat(cs.lineHeight));
    return { cols, rows };
  };

  const prompt = '<span class="m">PS C:\\Users\\you&gt;</span> ';
  const command = "iwr -useb https://raw.githubusercontent.com/BySnow0/snowtify/main/install.ps1 | iex";
  const banner = `   <span class="c">${FLAKE}</span>  <span class="s">S N O W T I F Y</span>   <span class="m">Spotify, customized. And it stays that way.</span>`;
  const wait = (ms, id) => new Promise((res, rej) => setTimeout(() => (id === run ? res() : rej()), ms));

  async function play() {
    const id = ++run;
    cancelAnimationFrame(raf);
    try {
      // 1. Type the command.
      for (let i = 0; i <= command.length; i++) {
        termBody.innerHTML = `${prompt}<span class="s">${esc(command.slice(0, i))}</span><span class="caret"></span>`;
        await wait(i === 0 ? 500 : 26 + Math.random() * 30, id);
      }
      await wait(380, id);
      termBody.innerHTML = `${prompt}<span class="s">${esc(command)}</span>\n\n${banner}`;
      await wait(650, id);

      // 2. Snowfall across the whole terminal while the install runs.
      const { cols, rows } = measure();
      const state = { step: t("t.find"), done: [] };
      const flakes = Array.from({ length: Math.round((cols * rows) / 20) }, () => {
        const layer = Math.floor(Math.random() * 4);
        return { x: Math.floor(Math.random() * cols), y: Math.random() * rows, layer, speed: 0.55 - layer * 0.12, ch: ["*", "*", "+", "."][layer] };
      });
      const script = [
        [0, () => (state.step = t("t.find"))],
        [700, () => (state.done.push(`v${latestVersion}`), (state.step = `${t("t.down")} v${latestVersion}`))],
        [2100, () => (state.done.push(lang === "es" ? "Descargado" : "Downloaded"), (state.step = t("t.unpack")))],
        [2900, () => (state.done.push("%LOCALAPPDATA%\\snowtify"), (state.step = t("t.path")))],
        [3500, () => state.done.push("snowtify → PATH")],
      ];
      const t0 = performance.now();
      let frameNo = 0;
      await new Promise((resolve, reject) => {
        const draw = (now) => {
          if (id !== run) return reject();
          const el = now - t0;
          while (script.length && script[0][0] <= el) script.shift()[1]();
          if (el > 3900) return resolve();
          const grid = Array.from({ length: rows }, () => new Array(cols).fill(null));
          const cardW = Math.min(cols - 4, 44);
          const cardL = Math.floor((cols - cardW) / 2);
          const cardT = Math.max(1, Math.floor(rows / 2) - 4);
          for (const f of flakes) {
            f.y += f.speed * 0.9;
            if (Math.random() < 0.1) f.x += Math.floor(Math.random() * 3) - 1;
            if (f.y >= rows) {
              f.y = 0;
              f.x = Math.floor(Math.random() * cols);
            }
            f.x = clamp(f.x, 0, cols - 1);
            const r = Math.floor(f.y);
            if (r >= cardT - 1 && r <= cardT + 8 && f.x >= cardL - 2 && f.x < cardL + cardW + 2) continue;
            grid[r][f.x] = f;
          }
          const card = [`<span class="s">${FLAKE}  S N O W T I F Y</span>`, "", `<span class="c">${SPIN[frameNo++ % SPIN.length]}  ${esc(state.step)}…</span>`, "", ...state.done.map((d) => `<span class="g">${CHECK}  ${esc(d)}</span>`)];
          let html = "";
          for (let r = 0; r < rows; r++) {
            const ci = r - cardT;
            for (let c = 0; c < cols; c++) {
              if (ci >= 0 && ci < 9 && c === cardL) {
                html += card[ci] ?? "";
                c = cardL + cardW - 1;
                // pad the rest of the card row with spaces
                const visible = (card[ci] ?? "").replace(/<[^>]+>/g, "").replace(/&\w+;/g, "x").length;
                html += " ".repeat(Math.max(0, cardW - visible));
                continue;
              }
              const f = grid[r][c];
              html += f ? `<span class="f${f.layer + 1}">${f.ch}</span>` : " ";
            }
            html += "\n";
          }
          termBody.innerHTML = html;
          raf = requestAnimationFrame(draw);
        };
        raf = requestAnimationFrame(draw);
      });

      // 3. Summary, like the real installer.
      const lines = [`${prompt}<span class="s">${esc(command)}</span>`, "", banner, ""];
      const summary = [`v${latestVersion}`, lang === "es" ? "Descargado" : "Downloaded", lang === "es" ? "Instalado en %LOCALAPPDATA%\\snowtify" : "Installed to %LOCALAPPDATA%\\snowtify", lang === "es" ? 'Disponible como "snowtify"' : 'Available as "snowtify" in new terminals'];
      termBody.innerHTML = lines.join("\n");
      for (const s of summary) {
        lines.push(`   <span class="g">${CHECK}</span> ${esc(s)}`);
        termBody.innerHTML = lines.join("\n");
        await wait(110, id);
      }
      await wait(350, id);
      lines.push("", `   <span class="c">${FLAKE}  ${lang === "es" ? "Snowtify está activo." : "Snowtify is active."}</span>`, "", `${prompt}<span class="caret"></span>`);
      termBody.innerHTML = lines.join("\n");
      await wait(7000, id);
      play();
    } catch {}
  }

  const still = () => {
    termBody.innerHTML = `${prompt}<span class="s">${esc(command)}</span>\n\n${banner}\n\n   <span class="g">${CHECK}</span> ${lang === "es" ? "Instalado" : "Installed"}\n\n   <span class="c">${FLAKE}  Snowtify is active.</span>`;
  };

  if (reduced) still();
  else {
    termBody.innerHTML = `${prompt}<span class="caret"></span>`;
    let started = false;
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) {
        started = true;
        play();
      } else if (!e.isIntersecting && started) {
        started = false;
        run++;
        cancelAnimationFrame(raf);
      }
    }, { threshold: 0.35 }).observe(term);
    $("[data-term-replay]")?.addEventListener("click", () => {
      started = true;
      play();
    });
  }
}
