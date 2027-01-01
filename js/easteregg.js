// Easter egg: 5 rýchlych klikov na logo privolá mačku, ktorá komentuje dianie na stránke.
// Pred myšou uteká. Keď sa unaví, dá sa chytiť a spustí chaos.
// Chaos skončí sám, klikom na mačku alebo klávesom Esc. Tlače a PDF sa netýka.
import { ICONS } from "./icons.js?v=5abb6900cf";

const CLICKS = 5, PAUSE = 1000, ESCAPES = 6, SIZE = 72, NEAR = 105;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// ---------- čo mačka hovorí ----------
const SAY = {
  hello: ["Mňau. Vyzerá to, že robíš predpoveď počasia. Pomôžem ti? Nie? Aj tak tu ostanem."],
  back: ["Zase ja. Chýbam ti, priznaj sa."],
  idle: ["Sedím tu a súdim ťa.", "Predpoveď na dnes: 100 % šanca, že budem spať.", "Check-out? Ja neodchádzam nikdy.",
    "Vieš, že oblak je len mačka bez nôh?", "Friendly luxury? To som ja.", "Nenápadne ti pripomínam granule.",
    "Keby som mala palce, robím to za teba.", "Ten plagát by chcel viac mačiek.", "Skús ma chytiť. Trúfneš si?",
    "Pracuješ, alebo len tak klikáš?", "Meteorológ háda. Ja viem.", "Kde je najbližší radiátor?"],
  run: ["Haha, nechytíš ma!", "Vedľa!", "Pomalyyy.", "Skoro. Ale nie.", "Moja babka kliká rýchlejšie.", "Tu som! Už nie som.",
    "To je všetko, čo máš?", "Mám štyri nohy, ty jednu myš.", "Hahaha, zase nič!", "Ešte raz, toto ma baví!"],
  tired: ["Počkaj… nevládzem… dobre, dobre, chytaj.", "Uf. Pauza. Teraz ma asi chytíš.", "Priveľa granúl. Vzdávam sa."],
  rested: ["Nechytáš? Tak nič, už zase vládzem."],
  caught: ["CHYTENÁ?! Ja?! Toto ešte oľutuješ.", "Aha, tak takto? Dobre. Za následky neručím."],
  waves: ["Cítiš to? To je more. Alebo tá klobása."], fall: ["Ups. Gravitácia."], cats: ["CHLAPCI, NÁSTUP!"],
  hole: ["Dobre, upratujem. Všetko dnu!"],
  after: ["Nič sa nestalo. Nikomu ani slovo.", "Čo pozeráš? Takto to tu vyzeralo aj predtým.", "Ešte raz? Najprv ma chyť."],
  stopped: ["Kazíš zábavu."], bye: ["Odchádzam. Ale toto si zapamätám."],
  download: ["PDF! Za mojich čias sme škrabali do gauča."], print: ["Tlačiareň zožerie papier. Ja by som si dala lososa."],
  reload: ["Obnoviť, obnoviť… Trpezlivosť, človeče."], temp: ["Ty len tak meníš počasie? Rešpekt.", "Pridaj, mne je zima."],
  pick: ["Vyber ten pekný. Nie, ten druhý."], link: ["Ty si ma ideš overovať? Urážlivé."],
};
const used = {};
function line(kind) {
  if (!used[kind]?.length) used[kind] = [...SAY[kind]].sort(() => Math.random() - .5);
  return used[kind].pop();
}
function weatherLine() {
  const row = document.querySelector(".row"), temp = parseInt(row?.querySelector("input")?.value.replace("−", "-"), 10);
  const label = row?.querySelector(".pick")?.getAttribute("aria-label") ?? "";
  if (/búrka/i.test(label)) return "Búrka? Ak ma budeš hľadať, som pod posteľou.";
  if (/sne[hž]/i.test(label)) return "Sneh! Studený piesok zadarmo.";
  if (/dážď/i.test(label)) return "Dážď. Ako mačka s tým zásadne nesúhlasím.";
  if (/slnečno/i.test(label)) return "Slnko! Zaberám parapet.";
  if (temp <= 0) return `${String(temp).replace("-", "−")} °C? Ty choď von, ja strážim radiátor.`;
  return Number.isFinite(temp) ? `${temp} °C. Na kožuch akurát, na teba neviem.` : line("idle");
}

document.head.append(Object.assign(document.createElement("style"), { textContent: `
#emblem { user-select: none; -webkit-user-select: none; touch-action: manipulation; }
#cat, #cat-bubble { position: fixed; top: 0; left: 0; z-index: 30; transition: transform .38s cubic-bezier(.3, 1.3, .5, 1); }
#cat { width: ${SIZE}px; height: ${SIZE}px; padding: 0; border: 0; background: none; cursor: pointer; touch-action: manipulation; }
#cat img { display: block; width: 100%; height: 100%; border-radius: 12px; animation: cat-breathe 3s ease-in-out infinite; pointer-events: none; }
#cat[data-mood=run] img { animation: cat-run .16s linear infinite; }
#cat[data-mood=tired] img { animation: cat-pant .45s ease-in-out infinite; }
#cat[data-mood=mad] img { animation: cat-mad .5s ease-in-out infinite; }
#cat-bubble { box-sizing: border-box; width: max-content; max-width: min(250px, calc(100vw - 20px)); padding: 10px 13px; border: 1px solid #3a3320; border-radius: 8px; background: #ffffcf; color: #1e1a10; font: 400 15px/1.4 Tahoma, "Inter", sans-serif; pointer-events: none; }
#cat-bubble[hidden] { display: none; }
#cat-bubble::after { content: ""; position: absolute; left: var(--tail); width: 13px; height: 13px; background: inherit; border: solid #3a3320; border-width: 1px 0 0 1px; }
#cat-bubble[data-side=below]::after { top: -7px; transform: rotate(45deg); }
#cat-bubble[data-side=above]::after { bottom: -7px; transform: rotate(225deg); }
#cat-bubble .rest { visibility: hidden; }
#cat-voice { position: fixed; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
#trip, #trip-canvas { position: fixed; pointer-events: none; }
#trip { z-index: 10; left: 50vw; top: 50vh; width: 300vmax; height: 300vmax; margin: -150vmax; mix-blend-mode: multiply; animation: trip-spin 14s linear infinite; }
#trip[data-phase=waves] { background: repeating-linear-gradient(90deg, #ff5fa2, #ffd34d 30vmax, #5dffa0 60vmax, #4dc9ff 90vmax, #b679ff 120vmax, #ff5fa2 150vmax); }
#trip[data-phase=fall] { background: repeating-radial-gradient(circle, #ffd34d, #ff7b4d 14vmax, #ff5fa2 28vmax, #b679ff 42vmax, #ffd34d 56vmax); }
#trip[data-phase=cats] { background: repeating-conic-gradient(#ff5fa2 0deg, #ffd34d 15deg, #5dffa0 30deg, #4dc9ff 45deg, #ff5fa2 60deg); }
#trip[data-phase=hole] { background: conic-gradient(#b679ff, #4dc9ff, #5dffa0, #ffd34d, #ff5fa2, #b679ff); animation-duration: 5s; }
#trip-canvas { inset: 0; width: 100%; height: 100%; z-index: 20; }
@keyframes cat-breathe { 50% { transform: scale(1.04, .97); } }
@keyframes cat-run { 0%, 100% { transform: translateY(0) rotate(-9deg); } 50% { transform: translateY(-9px) rotate(9deg); } }
@keyframes cat-pant { 50% { transform: scale(1.1, .88) translateY(4px); } }
@keyframes cat-mad { 0%, 100% { transform: rotate(-14deg) scale(1.25); } 50% { transform: rotate(14deg) scale(1.5); } }
@keyframes trip-spin { to { transform: rotate(360deg); } }
@keyframes trip-hue { to { filter: hue-rotate(360deg) saturate(1.5); } }
@keyframes trip-sway { 0%, 100% { transform: rotate(-1.5deg) skewX(-4deg) scale(1.02); } 50% { transform: rotate(1.5deg) skewX(4deg) scale(1.06); } }
@keyframes trip-shake { 0%, 100% { translate: 0 0; } 20% { translate: -5px 3px; } 40% { translate: 5px -4px; } 60% { translate: -4px -4px; } 80% { translate: 4px 5px; } }
@media screen {
  html.trip { overflow-x: hidden; filter: hue-rotate(0deg) saturate(1.5); animation: trip-hue 8s linear infinite; }
  html.trip body { overflow: clip; }
  html.trip[data-phase=waves] :is(body > header, body > main, body > footer) { filter: url(#trip-wave); animation: trip-sway 2.4s ease-in-out infinite, trip-shake .26s linear infinite; }
  html.trip[data-phase=waves] body > main { animation-direction: reverse, normal; }
  html.trip[data-phase=fall] :is(body > header, body > main) { animation: trip-shake .2s linear .75s 4; }
}
@media (prefers-reduced-motion: reduce) { #cat, #cat-bubble { transition: none; } #cat img, #trip { animation: none !important; } html.trip { animation-duration: 20s; } }
@media print { #cat, #cat-bubble, #cat-voice, #trip, #trip-canvas, #trip-filter { display: none !important; } }
` }));

// ---------- mačka a bublina ----------
let cat = null, bubble, voice, home = true, energy = ESCAPES, runs = 0, fleeing = 0, pos = { x: 0, y: 0 };
let typing, hiding, idling, resting, visits = 0, chaos = null;
const corner = () => ({ x: document.documentElement.clientWidth - SIZE - 16, y: 14 });
const mood = m => { cat.dataset.mood = m; };

function place() {
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  pos.x = clamp(pos.x, 8, vw - SIZE - 8); pos.y = clamp(pos.y, 8, vh - SIZE - 8);
  cat.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  if (bubble.hidden) return;
  const w = bubble.offsetWidth, h = bubble.offsetHeight, below = pos.y < vh / 2;
  const x = clamp(pos.x + SIZE / 2 - w / 2, 10, vw - w - 10);
  bubble.dataset.side = below ? "below" : "above";
  bubble.style.setProperty("--tail", `${clamp(pos.x + SIZE / 2 - x - 7, 10, w - 24)}px`);
  bubble.style.transform = `translate(${x}px, ${below ? pos.y + SIZE + 14 : pos.y - h - 14}px)`;
}

function say(text) {
  if (!cat) return;
  clearInterval(typing); clearTimeout(hiding);
  const shown = document.createElement("span"), rest = Object.assign(document.createElement("span"), { className: "rest", textContent: text });
  bubble.replaceChildren(shown, rest);
  bubble.hidden = false; voice.textContent = text;
  place();
  let n = 0;
  typing = setInterval(() => {
    n += 1; shown.textContent = text.slice(0, n); rest.textContent = text.slice(n);
    if (n >= text.length) clearInterval(typing);
  }, 24);
  hiding = setTimeout(() => { bubble.hidden = true; }, 2600 + text.length * 75);
  clearTimeout(idling);
  idling = setTimeout(() => { if (!chaos && !document.hidden) say(Math.random() < .3 ? weatherLine() : line("idle")); }, 17000);
}

function flee(px, py) {
  const now = performance.now();
  if (now - fleeing < 260) return;
  fleeing = now; home = false; energy -= 1; runs += 1;
  const vw = document.documentElement.clientWidth, vh = innerHeight, far = Math.min(340, Math.hypot(vw, vh) * .38);
  let best = null;
  for (let n = 0; n < 24; n++) {
    const p = { x: rand(8, vw - SIZE - 8), y: rand(8, vh - SIZE - 8) };
    p.d = Math.hypot(p.x + SIZE / 2 - px, p.y + SIZE / 2 - py);
    if (!best || p.d > best.d) best = p;
    if (p.d > far) { best = p; break; }
  }
  pos = { x: best.x, y: best.y };
  mood("run"); place();
  setTimeout(() => { if (cat && !chaos) mood(energy > 0 ? "sit" : "tired"); }, 420);
  if (energy <= 0) say(line("tired")); else if (runs % 2 || bubble.hidden) say(line("run"));
  clearTimeout(resting);
  resting = setTimeout(() => {
    if (!cat || chaos) return;
    const gaveUp = energy <= 0;
    energy = ESCAPES; home = true; pos = corner(); mood("sit"); place();
    if (gaveUp) say(line("rested"));
  }, 9000);
}

const canFlee = () => cat && !chaos && energy > 0 && !calm.matches;
addEventListener("pointermove", e => {
  if (e.pointerType === "touch" || !canFlee()) return;
  if (Math.hypot(pos.x + SIZE / 2 - e.clientX, pos.y + SIZE / 2 - e.clientY) < NEAR) flee(e.clientX, e.clientY);
});
addEventListener("resize", () => { if (!cat) return; if (home) pos = corner(); place(); });
addEventListener("keydown", e => { if (e.key === "Escape" && chaos) chaos.stop(true); });

document.addEventListener("click", e => {
  if (!cat || chaos) return;
  const hit = s => e.target.closest?.(s);
  if (hit("#download")) say(line("download"));
  else if (hit("#print")) say(line("print"));
  else if (hit("#reload")) say(line("reload"));
  else if (hit(".verify a")) say(line("link"));
  else if (hit(".pick, [data-slot]")) say(line("pick"));
  else if (hit(".icons button") || hit(".choice input")) setTimeout(() => say(weatherLine()), 50);
  else if (hit("[data-do=more], [data-do=less]")) { if (bubble.hidden) say(line("temp")); }
}, true);

function enter() {
  cat = Object.assign(document.createElement("button"), { id: "cat", type: "button" });
  cat.append(Object.assign(new Image(), { src: "img/macka.webp", alt: "Mačka", draggable: false }));
  bubble = Object.assign(document.createElement("div"), { id: "cat-bubble", hidden: true });
  bubble.setAttribute("aria-hidden", "true");
  voice = Object.assign(document.createElement("div"), { id: "cat-voice" });
  voice.setAttribute("role", "status");
  cat.addEventListener("click", e => {
    if (chaos) return chaos.stop(true);
    if (e.detail && canFlee()) return flee(e.clientX, e.clientY); // e.detail 0 = klávesnica
    start();
  });
  document.body.append(cat, bubble, voice);
  energy = ESCAPES; home = true; pos = { x: corner().x, y: -SIZE * 2 };
  cat.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  cat.offsetWidth; pos = corner(); mood("sit"); place();
  say(line(visits++ ? "back" : "hello"));
}
function leave() {
  const [c, b, v] = [cat, bubble, voice];
  chaos?.stop(false); say(line("bye"));
  [typing, hiding, idling, resting].slice(1).forEach(clearTimeout);
  cat = null;
  setTimeout(() => { c.style.transform = `translate(${pos.x}px, -200px)`; b.remove(); v.remove(); clearInterval(typing); }, 1900);
  setTimeout(() => c.remove(), 2400);
}

let clicks = 0, last = 0;
$("emblem").addEventListener("click", () => {
  const now = Date.now();
  clicks = now - last < PAUSE ? clicks + 1 : 1;
  last = now;
  if (clicks < CLICKS) return;
  clicks = 0;
  if (cat) leave(); else if (!$("cat")) enter();
});

// ---------- chaos ----------
function start() {
  clearTimeout(resting); clearTimeout(idling);
  let alive = true, frame = 0;
  const root = document.documentElement, title = document.title, animations = [], started = performance.now();
  const trip = Object.assign(document.createElement("div"), { id: "trip" });
  const canvas = Object.assign(document.createElement("canvas"), { id: "trip-canvas" });
  const holder = Object.assign(document.createElement("div"), { id: "trip-filter", innerHTML:
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="trip-wave" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency=".006 .014" numOctaves="1" seed="${Math.floor(rand(1, 99))}" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>` });
  const finish = () => {
    alive = false; chaos = null;
    cancelAnimationFrame(frame);
    animations.forEach(a => a.cancel());
    root.classList.remove("trip"); delete root.dataset.phase;
    document.title = title;
    trip.remove(); canvas.remove(); holder.remove();
    if (!cat) return;
    energy = ESCAPES; home = true; pos = corner(); mood("sit"); place();
  };
  chaos = { stop(early) { if (!alive) return; finish(); if (early) say(line("stopped")); } };

  const phase = name => { root.dataset.phase = trip.dataset.phase = name; if (SAY[name]) say(line(name)); };
  document.body.append(trip, holder, canvas);
  root.classList.add("trip"); mood("mad"); document.title = "MŇAU MŇAU MŇAU";

  if (calm.matches) { // bez pohybu len farby
    phase("waves");
    setTimeout(() => { if (alive) { finish(); say(line("after")); } }, 9000);
    return;
  }

  // Kúsky stránky, ktoré budú lietať. Stredy v súradniciach dokumentu.
  const pieces = [...document.querySelectorAll("#emblem, h1, #status, .verify, legend, h2, .choice, .row, .actions button, #poster, footer")].map(el => {
    const r = el.getBoundingClientRect();
    return { el, x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY, h: r.height };
  });
  const move = (p, frames, options) => { const a = p.el.animate(frames, { fill: "forwards", ...options }); animations.push(a); return a; };
  const at = (x, y, turn, size) => `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${size})`;

  // Častice: piktogramy počasia a mačky.
  const ctx = canvas.getContext("2d"), shapes = Object.values(ICONS).map(i => i.shapes.map(s => new Path2D(s.d)));
  const face = cat.querySelector("img"), colors = ["#ff2e88", "#ff8a00", "#00a86b", "#0077ff", "#8a2be2", "#e0b000"];
  const ratio = Math.min(devicePixelRatio || 1, 1.5);
  const fit = () => { canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio; };
  fit();
  let bits = [], mode = "";
  const bit = o => bits.push({ x: 0, y: 0, vx: 0, vy: 0, a: rand(0, 6), va: rand(-3, 3), s: rand(34, 78), c: colors[Math.floor(rand(0, 6))], p: shapes[Math.floor(rand(0, shapes.length))], cat: false, ...o });
  const wave = holder.querySelector("feDisplacementMap"), noise = holder.querySelector("feTurbulence");
  let before = started, waved = 0, spawn = 0;
  const pointer = e => { if (bits.length < 130) bit({ x: e.clientX, y: e.clientY, vx: rand(-160, 160), vy: rand(-320, -80), s: rand(18, 34), life: 1.3 }); };
  addEventListener("pointermove", pointer);

  const step = now => {
    if (!alive) { removeEventListener("pointermove", pointer); return; }
    frame = requestAnimationFrame(step);
    const dt = Math.min(.05, (now - before) / 1000), t = (now - started) / 1000, vw = innerWidth, vh = innerHeight;
    before = now;
    if (mode === "waves" && now - waved > 33) {
      waved = now;
      wave.setAttribute("scale", (Math.min(1, t / 1.2) * (115 + 60 * Math.sin(t * 2.6))).toFixed(1));
      noise.setAttribute("baseFrequency", `${(.007 + .003 * Math.sin(t * 1.3)).toFixed(5)} ${(.015 + .007 * Math.sin(t * 1.9)).toFixed(5)}`);
    }
    spawn += dt;
    if (mode === "waves" && spawn > .16) { spawn = 0; bit({ x: rand(0, vw), y: vh + 50, vx: rand(-30, 30), vy: rand(-260, -120), s: rand(30, 60) }); }
    if (mode === "fall" && spawn > .045 && bits.length < 90) { spawn = 0; bit({ x: rand(0, vw), y: -50, vx: rand(-60, 60), vy: rand(50, 300) }); }
    if (canvas.width !== Math.floor(vw * ratio) || canvas.height !== Math.floor(vh * ratio)) fit();
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    bits = bits.filter(b => {
      const r = b.s / 2;
      if (b.life !== undefined && (b.life -= dt) <= 0) return false;
      if (mode === "hole") {
        const dx = vw / 2 - b.x, dy = vh / 2 - b.y, d = Math.hypot(dx, dy) + 1;
        b.vx += (dx / d * 2200 - dy / d * 1300) * dt; b.vy += (dy / d * 2200 + dx / d * 1300) * dt;
        b.vx *= .97; b.vy *= .97; b.va += 12 * dt;
        if (d < 45) return false;
        b.k = Math.min(1, d / 260);
      } else if (mode === "fall" || mode === "burst" || b.life !== undefined) {
        b.vy += 900 * dt;
        if (mode === "fall" && b.y > vh - r && b.vy > 0) { b.vy *= -.62; b.y = vh - r; }
      } else if (mode === "cats") {
        if (b.x < r || b.x > vw - r) { b.vx = Math.abs(b.vx) * (b.x < r ? 1 : -1); b.va *= -1; }
        if (b.y < r || b.y > vh - r) b.vy = Math.abs(b.vy) * (b.y < r ? 1 : -1);
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      if (b.y < -160 || b.y > vh + 160 || b.x < -160 || b.x > vw + 160) return mode === "cats";
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.a);
      const size = b.s * (b.k ?? 1);
      if (b.cat) ctx.drawImage(face, -size / 2, -size / 2, size, size);
      else { ctx.scale(size / 100, size / 100); ctx.translate(-50, -50); ctx.fillStyle = b.c; b.p.forEach(p => ctx.fill(p)); }
      ctx.restore();
      return true;
    });
  };
  frame = requestAnimationFrame(step);

  (async () => {
    // 0. urazená mačka, 1. vlny
    phase("waves"); say(line("caught")); mode = "waves";
    await wait(2300); if (!alive) return;
    say(line("waves"));
    await wait(3200); if (!alive) return;

    // 2. všetko spadne
    phase("fall"); mode = "fall"; spawn = 0;
    for (const p of pieces) {
      const room = scrollY + innerHeight - p.y - p.h / 2, dy = Math.max(rand(30, 90), room + rand(-50, 25)), x = rand(-90, 90), turn = rand(-38, 38);
      move(p, [
        { transform: at(0, 0, 0, 1), easing: "cubic-bezier(.5, 0, 1, .6)" },
        { transform: at(x * .5, dy, turn * .5, 1), offset: .45, easing: "ease-out" },
        { transform: at(x * .75, dy - Math.min(130, dy * .35), turn * .8, 1), offset: .63, easing: "ease-in" },
        { transform: at(x, dy, turn, 1) },
      ], { duration: rand(1100, 1700), delay: rand(0, 700) });
    }
    await wait(4300); if (!alive) return;

    // 3. nájazd mačiek
    phase("cats"); mode = "cats";
    const many = innerWidth < 600 ? 16 : 30;
    for (let n = 0; n < many; n++) bit({ cat: true, s: rand(54, 150), x: rand(0, innerWidth), y: rand(0, innerHeight), vx: rand(160, 430) * (Math.random() < .5 ? -1 : 1), vy: rand(140, 380) * (Math.random() < .5 ? -1 : 1) });
    for (const b of bits) if (!b.cat) { b.vx = rand(-320, 320); b.vy = rand(-320, 320); }
    for (const p of pieces) {
      const spot = () => at(rand(.08, .92) * innerWidth + scrollX - p.x, rand(.08, .92) * innerHeight + scrollY - p.y, rand(-200, 200), rand(.55, 1.35));
      move(p, [{ transform: spot() }, { transform: spot() }, { transform: spot() }, { transform: spot() }].map(f => ({ ...f, easing: "ease-in-out" })), { duration: 6200, delay: 0, composite: "replace" });
    }
    await wait(5600); if (!alive) return;

    // 4. mačka všetko nasaje a vyprskne späť
    phase("hole"); mode = "hole"; home = false;
    pos = { x: innerWidth / 2 - SIZE / 2, y: innerHeight / 2 - SIZE / 2 }; place();
    for (const p of pieces) move(p, [{ transform: at(innerWidth / 2 + scrollX - p.x, innerHeight / 2 + scrollY - p.y, 900, 0) }], { duration: rand(1100, 1900), easing: "cubic-bezier(.6, 0, .9, .5)" });
    await wait(2300); if (!alive) return;
    mode = "burst"; bits = [];
    for (let n = 0; n < 70; n++) { const a = rand(0, 7), v = rand(250, 950); bit({ cat: n % 5 === 0, x: innerWidth / 2, y: innerHeight / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250, va: rand(-9, 9) }); }
    for (const p of pieces) move(p, [{ transform: at(0, 0, 0, 1) }], { duration: rand(700, 1100), easing: "cubic-bezier(.2, 1.5, .4, 1)" });
    await wait(1400); if (!alive) return;
    finish(); say(line("after"));
  })();
}
