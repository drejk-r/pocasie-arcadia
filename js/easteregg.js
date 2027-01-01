// Easter egg: 5 rýchlych klikov na logo privolá mačku, ktorá komentuje dianie na stránke.
// Pred myšou uteká. Keď sa unaví, dá sa chytiť a spustí chaos.
// Chaos skončí sám, klikom na mačku alebo klávesom Esc. Tlače a PDF sa netýka.
import { ICONS } from "./icons.js?v=1745e53044";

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
  hunted: ["Ujo, pomalšie, lebo spadneš!", "Ten klobúk ťa brzdí!", "Haha, ani on ma nechytí!", "Poľovník? Skôr turista.", "Sem! Nie, tam! Haha!"],
  slow: ["Uf… priveľa granúl…"], netted: ["Protestujem! Chcem právnika!"], carried: ["Vynechal si kútik.", "Batoh? Ja cestujem prvou triedou."],
  after: ["Nechala som sa chytiť. Naschvál.", "Nič sa nestalo. Nikomu ani slovo.", "Ešte raz? Najprv ma chyť ty."],
  hunterHello: ["STOJ! Kto tu narobil taký neporiadok?!", "Aha! Mačka! Od rána ťa hľadám!"],
  hunterRun: ["Poď sem, ty huňatý živel!", "Už ťa skoro mám!", "Toto na poľovníckom kurze nebolo!", "Aj moja babka beží rýchlejšie… počkať!"],
  hunterGot: ["MÁM ŤA! A teraz to tu pekne uprac… no dobre, urobím to ja."],
  hunterSweep: ["Poriadok musí byť.", "Mráčiky na hromadu, slniečka vedľa…"],
  hunterBye: ["Hotovo. Mačku vám tu nechám, doma už mám tri."],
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
#cat, .bubble, #hunter { position: fixed; top: 0; left: 0; z-index: 30; transition: transform .38s cubic-bezier(.3, 1.3, .5, 1); }
#cat { width: ${SIZE}px; height: ${SIZE}px; padding: 0; border: 0; background: none; cursor: pointer; touch-action: manipulation; }
#cat img { display: block; width: 100%; height: 100%; border-radius: 12px; animation: cat-breathe 3s ease-in-out infinite; pointer-events: none; }
#cat[data-mood=run] img { animation: cat-run .16s linear infinite; }
#cat[data-mood=tired] img { animation: cat-pant .45s ease-in-out infinite; }
#cat[data-mood=mad] img { animation: cat-mad .5s ease-in-out infinite; }
.bubble { box-sizing: border-box; width: max-content; max-width: min(250px, calc(100vw - 20px)); padding: 10px 13px; border: 1px solid #3a3320; border-radius: 8px; background: #ffffcf; color: #1e1a10; font: 400 15px/1.4 Tahoma, "Inter", sans-serif; pointer-events: none; }
.bubble[hidden] { display: none; }
.bubble::after { content: ""; position: absolute; left: var(--tail); width: 13px; height: 13px; background: inherit; border: solid #3a3320; border-width: 1px 0 0 1px; }
.bubble[data-side=below]::after { top: -7px; transform: rotate(45deg); }
.bubble[data-side=above]::after { bottom: -7px; transform: rotate(225deg); }
.bubble .rest { visibility: hidden; }
#cat-voice { position: fixed; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
html.chase #cat, html.chase .bubble, #hunter { transition: none; }
#hunter { z-index: 29; width: 120px; height: 150px; transform-origin: 0 0; pointer-events: none; }
#hunter svg { display: block; width: 100%; height: 100%; overflow: visible; }
#hunter[data-tool=net] .broom, #hunter[data-tool=net] .pack, #hunter[data-tool=broom] .net { display: none; }
#hunter .body { transform-origin: 60px 140px; animation: hunter-bob .3s linear infinite; }
#hunter .leg { transform-origin: 60px 104px; animation: hunter-leg .3s ease-in-out infinite alternate; }
#hunter .leg + .leg { animation-direction: alternate-reverse; }
#hunter .net { transform-origin: 74px 84px; }
#hunter[data-swing] .net { animation: hunter-swing .4s ease-in-out infinite alternate; }
#hunter .broom { transform-origin: 78px 78px; animation: hunter-sweep .36s ease-in-out infinite alternate; }
#hunter[data-still] .leg, #hunter[data-still] .body, #hunter[data-still] .broom { animation: none; }
#hunter-bubble { background: #fff; }
#trip-mask, #trip-canvas { position: fixed; inset: 0; pointer-events: none; }
#trip-mask { z-index: 10; overflow: hidden; mix-blend-mode: multiply; }
#trip { position: absolute; left: 50vw; top: 50vh; width: 300vmax; height: 300vmax; margin: -150vmax; animation: trip-spin 14s linear infinite; }
#trip[data-phase=waves] { background: repeating-linear-gradient(90deg, #ff5fa2, #ffd34d 30vmax, #5dffa0 60vmax, #4dc9ff 90vmax, #b679ff 120vmax, #ff5fa2 150vmax); }
#trip[data-phase=fall] { background: repeating-radial-gradient(circle, #ffd34d, #ff7b4d 14vmax, #ff5fa2 28vmax, #b679ff 42vmax, #ffd34d 56vmax); }
#trip[data-phase=cats] { background: repeating-conic-gradient(#ff5fa2 0deg, #ffd34d 15deg, #5dffa0 30deg, #4dc9ff 45deg, #ff5fa2 60deg); }
#trip:is([data-phase=hunt], [data-phase=sweep]) { background: conic-gradient(#b679ff, #4dc9ff, #5dffa0, #ffd34d, #ff5fa2, #b679ff); animation-duration: 8s; }
#trip-canvas { width: 100%; height: 100%; z-index: 20; }
@keyframes cat-breathe { 50% { transform: scale(1.04, .97); } }
@keyframes cat-run { 0%, 100% { transform: translateY(0) rotate(-9deg); } 50% { transform: translateY(-9px) rotate(9deg); } }
@keyframes cat-pant { 50% { transform: scale(1.1, .88) translateY(4px); } }
@keyframes cat-mad { 0%, 100% { transform: rotate(-14deg) scale(1.25); } 50% { transform: rotate(14deg) scale(1.5); } }
@keyframes hunter-bob { 50% { transform: translateY(-5px) rotate(2deg); } }
@keyframes hunter-leg { from { transform: rotate(-32deg); } to { transform: rotate(32deg); } }
@keyframes hunter-swing { from { transform: rotate(-38deg); } to { transform: rotate(14deg); } }
@keyframes hunter-sweep { from { transform: rotate(-16deg); } to { transform: rotate(16deg); } }
@keyframes trip-spin { to { transform: rotate(360deg); } }
@keyframes trip-hue { to { filter: hue-rotate(360deg) saturate(1.5); } }
@keyframes trip-sway { 0%, 100% { transform: rotate(-1.5deg) skewX(-4deg) scale(1.02); } 50% { transform: rotate(1.5deg) skewX(4deg) scale(1.06); } }
@keyframes trip-shake { 0%, 100% { translate: 0 0; } 20% { translate: -5px 3px; } 40% { translate: 5px -4px; } 60% { translate: -4px -4px; } 80% { translate: 4px 5px; } }
@media screen {
  html.trip { overflow-x: hidden; filter: hue-rotate(0deg) saturate(1.5); animation: trip-hue 8s linear infinite; }
  html.trip body { overflow: clip; }
  html.trip[data-phase=sweep] { filter: none; animation: none; }
  html.trip[data-phase=waves] :is(body > header, body > main, body > footer) { filter: url(#trip-wave); animation: trip-sway 2.4s ease-in-out infinite, trip-shake .26s linear infinite; }
  html.trip[data-phase=waves] body > main { animation-direction: reverse, normal; }
  html.trip[data-phase=fall] :is(body > header, body > main) { animation: trip-shake .2s linear .75s 4; }
}
@media (prefers-reduced-motion: reduce) { #cat, .bubble { transition: none; } #cat img, #trip { animation: none !important; } html.trip { animation-duration: 20s; } }
@media print { #cat, .bubble, #cat-voice, #hunter, #trip-mask, #trip-canvas, #trip-filter { display: none !important; } }
` }));

// ---------- mačka a bublina ----------
let cat = null, bubble, voice, home = true, energy = ESCAPES, runs = 0, fleeing = 0, pos = { x: 0, y: 0 };
let idling, resting, visits = 0, chaos = null;
const corner = () => ({ x: document.documentElement.clientWidth - SIZE - 16, y: 14 });
const mood = m => { cat.dataset.mood = m; };

function place() {
  const vw = document.documentElement.clientWidth, vh = innerHeight;
  pos.x = clamp(pos.x, 8, vw - SIZE - 8); pos.y = clamp(pos.y, 8, vh - SIZE - 8);
  cat.style.transform = `translate(${pos.x}px, ${pos.y}px)`;
  placeBubble(bubble, pos.x + SIZE / 2, pos.y, SIZE);
}
// Bublina nad alebo pod postavou so stredom cx, horným okrajom top a výškou tall.
function placeBubble(b, cx, top, tall) {
  if (b.hidden) return;
  const vw = document.documentElement.clientWidth, w = b.offsetWidth, h = b.offsetHeight;
  const below = top < h + 24, x = clamp(cx - w / 2, 10, vw - w - 10);
  b.dataset.side = below ? "below" : "above";
  b.style.setProperty("--tail", `${clamp(cx - x - 7, 10, w - 24)}px`);
  b.style.transform = `translate(${x}px, ${below ? top + tall + 14 : top - h - 14}px)`;
}

const makeBubble = id => {
  const b = Object.assign(document.createElement("div"), { id, className: "bubble", hidden: true });
  b.setAttribute("aria-hidden", "true");
  return b;
};
function hush(b) { clearInterval(b.typing); clearTimeout(b.hiding); b.hidden = true; }
function speak(b, text) {
  hush(b);
  const shown = document.createElement("span"), rest = Object.assign(document.createElement("span"), { className: "rest", textContent: text });
  b.replaceChildren(shown, rest);
  b.hidden = false; voice.textContent = text;
  let n = 0;
  b.typing = setInterval(() => {
    n += 1; shown.textContent = text.slice(0, n); rest.textContent = text.slice(n);
    if (n >= text.length) clearInterval(b.typing);
  }, 24);
  b.hiding = setTimeout(() => { b.hidden = true; }, 2600 + text.length * 75);
}
function say(text) {
  if (!cat) return;
  speak(bubble, text); place();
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
  bubble = makeBubble("cat-bubble");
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
  clearTimeout(idling); clearTimeout(resting); clearTimeout(b.hiding);
  cat = null;
  setTimeout(() => { c.style.transform = `translate(${pos.x}px, -200px)`; hush(b); b.remove(); v.remove(); }, 1900);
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

// Vlastná postavička: fúzatý lovec so sieťkou a metlou, pozerá doprava.
const HUNTER = `<svg viewBox="0 0 120 150" stroke="#2b2118" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
  <g class="pack"><path fill="#8a5a2b" d="M8 62h28v42H14a6 6 0 0 1-6-6z"/><path fill="#a87339" d="M6 62h32v11H6z"/></g>
  <path class="leg" fill="#6b4a2a" d="M51 102h16v30h9a5 5 0 0 1 5 5v5H51z"/><path class="leg" fill="#7d5833" d="M51 102h16v30h9a5 5 0 0 1 5 5v5H51z"/>
  <g class="body">
    <path fill="#4c7a3d" d="M38 66c6-9 38-9 44 0l4 44H34z"/><path fill="#3a2a1a" d="M35 95h50v8H35z"/><path fill="#e7c04b" d="M55 93h11v12H55z"/>
    <circle fill="#f2c39b" cx="62" cy="44" r="20"/><circle fill="#ef9a7c" cx="82" cy="46" r="6"/>
    <circle fill="#fff" cx="72" cy="38" r="5"/><circle fill="#2b2118" stroke="none" cx="74" cy="38" r="2.4"/><path fill="none" d="M65 30l12 2"/>
    <path fill="#8b4a1f" d="M62 54c6-6 14-5 18-2 5-2 10 0 12 5-7 5-14 5-17 2-4 4-12 3-13-5z"/>
    <path fill="#3f6632" d="M34 29c18-7 40-7 58 0-4 5-54 5-58 0z"/><path fill="#4c7a3d" d="M43 26c1-20 34-24 40 0z"/><path fill="#d9482b" d="M46 18C40 8 34 4 26 2c0 10 6 18 18 23z"/>
    <g class="net"><path fill="none" stroke="#9a6b38" stroke-width="5" d="M70 86l52-44"/><ellipse fill="#ffffff38" cx="146" cy="26" rx="31" ry="29"/>
      <path fill="none" stroke-width="1.2" d="M127 4v44M138-2v56M150-3v58M162 1v50M117 16h58M115 27h62M118 38h56"/><path fill="none" stroke="#4c7a3d" stroke-width="9" d="M56 76l18 9"/><circle fill="#f2c39b" cx="76" cy="84" r="6"/></g>
    <g class="broom"><path fill="none" stroke="#9a6b38" stroke-width="5" d="M70 66l34 62"/><path fill="#e7c04b" d="M95 122l16-9 20 30h-34z"/><path fill="none" stroke-width="1.5" d="M108 124l6 18M114 120l12 22"/><path fill="none" stroke="#4c7a3d" stroke-width="9" d="M56 74l20 5"/><circle fill="#f2c39b" cx="78" cy="79" r="6"/></g>
  </g></svg>`;

// ---------- chaos ----------
function start() {
  clearTimeout(resting); clearTimeout(idling);
  let alive = true, frame = 0;
  const root = document.documentElement, title = document.title, animations = [], started = performance.now();
  const mask = Object.assign(document.createElement("div"), { id: "trip-mask" }), trip = Object.assign(document.createElement("div"), { id: "trip" });
  const hunter = Object.assign(document.createElement("div"), { id: "hunter", innerHTML: HUNTER }), shout = makeBubble("hunter-bubble");
  mask.append(trip); hunter.dataset.tool = "net";
  const canvas = Object.assign(document.createElement("canvas"), { id: "trip-canvas" });
  const holder = Object.assign(document.createElement("div"), { id: "trip-filter", innerHTML:
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="trip-wave" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency=".006 .014" numOctaves="1" seed="${Math.floor(rand(1, 99))}" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>` });
  const finish = () => {
    alive = false; chaos = null;
    cancelAnimationFrame(frame);
    animations.forEach(a => a.cancel());
    root.classList.remove("trip", "chase"); delete root.dataset.phase;
    document.title = title;
    hush(shout);
    for (const el of [mask, canvas, holder, hunter, shout]) el.remove();
    if (cat) { cat.style.zIndex = ""; cat.offsetWidth; }
    if (!cat) return;
    energy = ESCAPES; home = true; pos = corner(); mood("sit"); place();
  };
  chaos = { stop(early) { if (!alive) return; finish(); if (early) say(line("stopped")); } };

  const phase = name => { root.dataset.phase = trip.dataset.phase = name; if (SAY[name]) say(line(name)); };
  document.body.append(mask, holder, canvas);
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

  // Lovec: h.x, h.y je ľavý horný roh, h.dir smer pohľadu, h.k mierka.
  const h = { x: -220, y: 0, dir: 1, k: innerWidth < 600 ? .85 : 1.2, goal: null, time: 0, done: null, front: 0 };
  const putHunter = () => {
    hunter.style.transform = `translate(${h.x + (h.dir < 0 ? 120 * h.k : 0)}px, ${h.y}px) scale(${h.dir * h.k}, ${h.k})`;
    placeBubble(shout, h.x + 60 * h.k, h.y, 150 * h.k);
  };
  const catSay = kind => { hush(shout); say(line(kind)); }, hunterSay = kind => { if (cat) hush(bubble); speak(shout, line(kind)); putHunter(); };
  const netAt = () => ({ x: h.x + (60 + 86 * h.dir) * h.k, y: h.y + 26 * h.k });
  function chase(dt) {
    h.time += dt;
    const vw = innerWidth, vh = innerHeight, tired = h.time > 6.2, c = { x: pos.x + SIZE / 2, y: pos.y + SIZE / 2 };
    // mačka behá medzi náhodnými bodmi čo najďalej od lovca
    if (!h.goal || Math.hypot(h.goal.x - pos.x, h.goal.y - pos.y) < 40) {
      const spots = Array.from({ length: 7 }, () => ({ x: rand(8, vw - SIZE - 8), y: rand(8, vh - SIZE - 8) }));
      const far = p => Math.hypot(p.x - h.x - 60, p.y - h.y - 75);
      h.goal = spots.sort((a, b) => far(b) - far(a))[Math.floor(rand(0, 2))];
    }
    const gx = h.goal.x - pos.x, gy = h.goal.y - pos.y, gd = Math.hypot(gx, gy) || 1, fast = Math.max(380, Math.hypot(vw, vh) * .55);
    const run = Math.min(gd, (tired ? fast * .22 : fast) * dt);
    pos.x += gx / gd * run; pos.y += gy / gd * run; place();
    // lovec beží tak, aby mal mačku v sieťke
    if (Math.abs(c.x - h.x - 60 * h.k) > 50) h.dir = c.x > h.x + 60 * h.k ? 1 : -1;
    const n = netAt(), nx = c.x - n.x, ny = c.y - n.y, nd = Math.hypot(nx, ny) || 1;
    const stride = Math.min(nd, fast * (tired ? 1.1 : .62) * dt);
    h.x += nx / nd * stride; h.y += ny / nd * stride; putHunter();
    hunter.toggleAttribute("data-swing", nd < 260);
    if (tired && (nd < 24 || h.time > 10)) { const done = h.done; h.done = null; done?.(); }
  }
  function hold(size) { // mačka presne na pos, aj mimo okraja, zmenšená okolo stredu
    cat.style.transform = `translate(${pos.x}px, ${pos.y}px) scale(${size})`;
    placeBubble(bubble, pos.x + SIZE / 2, pos.y, SIZE);
  }
  function carry() { // mačka vykúka z batoha
    pos = { x: h.x + 20 * h.k - SIZE / 2, y: h.y + 46 * h.k - SIZE / 2 };
    hold(.68);
  }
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
    if (mode === "hunt" && h.done) chase(dt);
    if (mode === "sweep" && h.front !== null) {
      h.x += (vw + 150 * h.k) / 4.4 * dt; h.front = h.x + 118 * h.k;
      h.y = vh - 150 * h.k - 6 - Math.abs(Math.sin(t * 9)) * 5;
      putHunter(); carry();
      mask.style.clipPath = `inset(0 0 0 ${Math.max(0, h.front)}px)`;
      for (const p of pieces) if (!p.home && p.x - scrollX < h.front) { p.home = true; move(p, [{ transform: at(0, 0, 0, 1) }], { duration: 750, easing: "cubic-bezier(.2, 1.5, .4, 1)" }); }
      if (h.x > vw - 205 * h.k) { h.front = null; const done = h.done; h.done = null; done?.(); }
    }
    if (canvas.width !== Math.floor(vw * ratio) || canvas.height !== Math.floor(vh * ratio)) fit();
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    bits = bits.filter(b => {
      const r = b.s / 2;
      if (b.life !== undefined && (b.life -= dt) <= 0) return false;
      if (b.cat && (mode === "hunt" || mode === "sweep")) { // ostatné mačky zdrhajú
        const dx = b.x - vw / 2, dy = b.y - vh / 2, d = Math.hypot(dx, dy) || 1;
        b.vx += dx / d * 1700 * dt; b.vy += dy / d * 1700 * dt;
      } else if (mode === "hunt" || mode === "sweep") {
        b.vy += 1100 * dt;
        if (b.y > vh - r && b.vy > 0) { b.vy *= -.45; b.vx *= .8; b.va *= .8; b.y = vh - r; }
        if (mode === "hunt" && (b.x < r || b.x > vw - r)) b.vx = Math.abs(b.vx) * (b.x < r ? 1 : -1);
        if (mode === "sweep" && b.x < (h.front ?? vw + 400)) { b.vx = rand(500, 1000); b.vy = rand(-420, -60); b.va = rand(-12, 12); b.x += 12; }
      } else if (mode === "fall" || b.life !== undefined) {
        b.vy += 900 * dt;
        if (mode === "fall" && b.y > vh - r && b.vy > 0) { b.vy *= -.62; b.y = vh - r; }
      } else if (mode === "cats") {
        if (b.x < r || b.x > vw - r) { b.vx = Math.abs(b.vx) * (b.x < r ? 1 : -1); b.va *= -1; }
        if (b.y < r || b.y > vh - r) b.vy = Math.abs(b.vy) * (b.y < r ? 1 : -1);
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt;
      if (b.y < -260 || b.y > vh + 160 || b.x < -160 || b.x > vw + 160) return mode === "cats";
      ctx.save();
      ctx.translate(b.x, b.y); ctx.rotate(b.a);
      const size = b.s;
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

    // 4. lovec naháňa mačku, všetko ostatné popadá na zem
    phase("hunt"); mode = "hunt"; home = false; mood("run"); hush(bubble);
    document.body.append(hunter, shout); root.classList.add("chase");
    if (pos.x < 260 && innerWidth > 600) pos.x = innerWidth * .6;
    place();
    for (const p of pieces) {
      const dy = Math.max(rand(20, 70), scrollY + innerHeight - p.y - p.h / 2 + rand(-60, 20));
      p.home = false;
      move(p, [{ transform: at(rand(-120, 120), dy, rand(-40, 40), 1) }], { duration: rand(700, 1300), easing: "cubic-bezier(.5, 0, 1, .8)" });
    }
    h.y = innerHeight * .45; h.x = -170; putHunter();
    hunter.animate([{ translate: "-120px 0" }, { translate: "0 0" }], { duration: 350, easing: "ease-out" });
    h.x = 10; hunter.toggleAttribute("data-still", true); hunterSay("hunterHello");
    await wait(2000); if (!alive) return;
    hunter.removeAttribute("data-still");
    const caught = new Promise(resolve => { h.done = resolve; });
    catSay("hunted");
    for (const [ms, who, kind] of [[1900, hunterSay, "hunterRun"], [3800, catSay, "hunted"], [5400, hunterSay, "hunterRun"], [7000, catSay, "slow"]])
      setTimeout(() => { if (alive && h.done) who(kind); }, ms);
    await caught; if (!alive) return;

    // 5. chytená v sieťke
    hunter.removeAttribute("data-swing"); hunter.toggleAttribute("data-still", true); mood("tired");
    const n = netAt(); pos = { x: n.x - SIZE / 2, y: n.y - SIZE / 2 };
    cat.style.zIndex = 28;
    catSay("netted"); hold(.72);
    await wait(1700); if (!alive) return;
    hunterSay("hunterGot");
    await wait(2700); if (!alive) return;

    // 6. lovec s mačkou v batohu všetko pozametá
    phase("sweep"); mode = "sweep"; hunter.dataset.tool = "broom"; hunter.removeAttribute("data-still");
    h.dir = 1; h.x = -130 * h.k; hunterSay("hunterSweep");
    setTimeout(() => { if (alive) catSay("carried"); }, 2200);
    await new Promise(resolve => { h.front = h.x; h.done = resolve; }); if (!alive) return;
    hunter.toggleAttribute("data-still", true); hunterSay("hunterBye");
    animations.push(mask.animate([{ clipPath: "inset(0 0 0 100%)" }], { duration: 600, easing: "ease-in", fill: "forwards" }));
    await wait(1900); if (!alive) return;
    root.classList.remove("chase"); cat.style.zIndex = ""; mood("sit"); // vyloží ju z batoha
    pos = { x: h.x - SIZE, y: innerHeight - SIZE - 12 }; place();
    await wait(1300); if (!alive) return;
    hush(shout); hunter.removeAttribute("data-still");
    await hunter.animate([{ translate: "0 0" }, { translate: `${230 * h.k}px 0` }], { duration: 650, easing: "ease-in", fill: "forwards" }).finished; if (!alive) return;
    finish(); say(line("after"));
  })();
}
