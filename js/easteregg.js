// Easter egg: 5 rýchlych klikov na logo ukáže vpravo hore mačku, klik na ňu rozvlní stránku.
// Vypne sa druhým klikom, klávesom Esc alebo sám po 20 sekundách. Tlače a PDF sa netýka.
const CLICKS = 5, PAUSE = 1000, DURATION = 20000;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

document.head.append(Object.assign(document.createElement("style"), { textContent: `
#emblem { user-select: none; -webkit-user-select: none; touch-action: manipulation; }
#cat { position: fixed; top: 14px; right: 14px; z-index: 20; width: 64px; height: 64px; padding: 0; border: 0; background: none; cursor: pointer; animation: cat-in .35s ease-out; }
#cat img { display: block; width: 100%; height: 100%; border-radius: 8px; }
#trip { position: fixed; inset: 0; z-index: 10; pointer-events: none; mix-blend-mode: multiply;
  background: linear-gradient(115deg, #ff5fa2, #ffd34d, #5dffa0, #4dc9ff, #b679ff, #ff5fa2, #ffd34d, #5dffa0, #4dc9ff, #b679ff, #ff5fa2) 0 0 / 300% 300%;
  animation: trip-flow 9s linear infinite; }
@keyframes cat-in { from { transform: scale(0) rotate(-90deg); } }
@keyframes trip-flow { to { background-position: 150% 150%; } }
@keyframes trip-hue { to { filter: hue-rotate(360deg) saturate(1.6); } }
@keyframes trip-sway { 0%, 100% { transform: rotate(-.9deg) skewX(-2deg) scale(1.01); } 50% { transform: rotate(.9deg) skewX(2deg) scale(1.03); } }
@keyframes trip-shake { 0%, 100% { translate: 0 0; } 20% { translate: -3px 2px; } 40% { translate: 3px -2px; } 60% { translate: -2px -3px; } 80% { translate: 2px 3px; } }
@media screen {
  html.trip body { overflow-x: clip; }
  html.trip { overflow-x: hidden; filter: hue-rotate(0deg) saturate(1.6); animation: trip-hue 7s linear infinite; }
}
@media screen and (prefers-reduced-motion: no-preference) {
  html.trip :is(body > header, body > main, body > footer) { filter: url(#trip-wave); animation: trip-sway 2.6s ease-in-out infinite, trip-shake .28s linear infinite; }
  html.trip body > main { animation-direction: reverse, normal; }
}
@media (prefers-reduced-motion: reduce) { #cat, #trip { animation: none; } html.trip { animation-duration: 20s; } }
@media print { #cat, #trip, #trip-filter { display: none !important; } }
` }));

let clicks = 0, last = 0, cat = null, stop = null;

document.getElementById("emblem").addEventListener("click", () => {
  const now = Date.now();
  clicks = now - last < PAUSE ? clicks + 1 : 1;
  last = now;
  if (clicks < CLICKS) return;
  clicks = 0;
  if (cat) { stop?.(); cat.remove(); cat = null; } else showCat();
});

function showCat() {
  cat = Object.assign(document.createElement("button"), { id: "cat", type: "button", title: "Mňau" });
  cat.append(Object.assign(new Image(), { src: "img/macka.webp", alt: "Mačka" }));
  cat.addEventListener("click", () => stop ? stop() : start());
  document.body.append(cat);
}

function start() {
  const overlay = Object.assign(document.createElement("div"), { id: "trip" });
  const holder = Object.assign(document.createElement("div"), { id: "trip-filter", innerHTML:
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="trip-wave" x="-3%" y="-3%" width="106%" height="106%">
      <feTurbulence type="fractalNoise" baseFrequency=".006 .014" numOctaves="1" seed="4" result="noise"/>
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter></svg>` });
  document.body.append(overlay, holder);
  document.documentElement.classList.add("trip");

  const noise = holder.querySelector("feTurbulence"), wave = holder.querySelector("feDisplacementMap");
  const began = performance.now();
  let frame = 0, drawn = 0;
  const step = now => {
    frame = requestAnimationFrame(step);
    if (now - drawn < 33) return;
    drawn = now;
    const t = (now - began) / 1000;
    wave.setAttribute("scale", (Math.min(1, t / 1.5) * (85 + 30 * Math.sin(t * 2.1))).toFixed(1));
    noise.setAttribute("baseFrequency", `${(.006 + .002 * Math.sin(t * .9)).toFixed(5)} ${(.014 + .005 * Math.sin(t * 1.3)).toFixed(5)}`);
  };
  if (!calm.matches) frame = requestAnimationFrame(step);

  const onKey = e => { if (e.key === "Escape") stop(); };
  const timer = setTimeout(() => stop?.(), DURATION);
  addEventListener("keydown", onKey);
  stop = () => {
    stop = null;
    cancelAnimationFrame(frame); clearTimeout(timer); removeEventListener("keydown", onKey);
    document.documentElement.classList.remove("trip");
    overlay.remove(); holder.remove();
  };
}
