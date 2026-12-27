// Piktogramy ako čiary v štvorci 100 × 100. Tie isté tvary idú na obrazovku aj do PDF.
const circle = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
const line = (d, w = 4) => ({ d, w });
const solid = d => ({ d, fill: "ink" });
const cloud = (dy = 0) => ({ d: `M27 ${62 + dy}a16 16 0 0 1 -1 -32a22 22 0 0 1 42 -5a18.5 18.5 0 0 1 5 37Z`, w: 4, fill: "paper" });
const drop = (x, y) => solid(`M${x} ${y}c-3 5 -5 7 -5 10a5 5 0 0 0 10 0c0 -3 -2 -5 -5 -10Z`);
const flake = (x, y) => line(`M${x - 6} ${y}h12M${x - 3} ${y - 5}l6 10M${x + 3} ${y - 5}l-6 10`, 2.5);
const rays = (cx, cy, a, b) => line(Array.from({ length: 8 }, (_, k) => {
  const c = Math.cos(k * Math.PI / 4), s = Math.sin(k * Math.PI / 4), n = v => v.toFixed(1);
  return `M${n(cx + a * c)} ${n(cy + a * s)}L${n(cx + b * c)} ${n(cy + b * s)}`;
}).join(""));

export const ICONS = {
  sun: { name: "Slnečno", shapes: [line(circle(50, 50, 19)), rays(50, 50, 29, 39)] },
  partly: { name: "Polooblačno", shapes: [line(circle(66, 36, 13)), rays(66, 36, 20, 27), cloud(14)] },
  cloud: { name: "Oblačno", shapes: [line("M42 28a17 17 0 0 1 32 -2a14 14 0 0 1 10 24"), cloud(18)] },
  fog: { name: "Hmla", shapes: [cloud(), line("M18 74h64M28 86h44")] },
  wind: { name: "Veterno", shapes: [line("M14 40h46a11 11 0 1 0 -11 -11M14 54h64a11 11 0 1 1 -11 11M14 68h32a9 9 0 1 1 -9 9")] },
  rain: { name: "Dážď", shapes: [cloud(), drop(32, 68), drop(50, 78), drop(68, 68)] },
  storm: { name: "Búrka", shapes: [cloud(), solid("M52 56L38 77h10l-5 19l20 -26H52l7 -14Z"), drop(25, 70), drop(75, 70)] },
  sleet: { name: "Dážď so snehom", shapes: [cloud(), drop(32, 68), flake(50, 84), drop(68, 68)] },
  snow: { name: "Sneženie", shapes: [cloud(), flake(30, 75), flake(50, 87), flake(70, 75)] },
};

// Logo zo šablóny recepcie, prekreslené podľa fotky.
export const EMBLEM = [
  line(circle(50, 50, 47), 2.6), line(circle(50, 50, 37.6), 2.6),
  line("M22.07 22.07L18.11 18.11M77.93 22.07L81.89 18.11M22.07 77.93L18.11 81.89M77.93 77.93L81.89 81.89", 4.2),
  line("M50 14.3C42 22.5 42 35 50 42.8L57.2 50C65 58 77.5 58 85.7 50M85.7 50C77.5 42 65 42 57.2 50L50 57.2C42 65 42 77.5 50 85.7M50 85.7C58 77.5 58 65 50 57.2L42.8 50C35 42 22.5 42 14.3 50M14.3 50C22.5 58 35 58 42.8 50L50 42.8C58 35 58 22.5 50 14.3", 1.6),
];

export function shapesToSvg(shapes, ink = "currentColor", paper = "none") {
  return shapes.map(s => {
    const fill = s.fill === "ink" ? ink : s.fill === "paper" ? paper : "none";
    return `<path d="${s.d}" style="fill:${fill}" stroke="${s.w ? ink : "none"}" stroke-width="${s.w ?? 0}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join("");
}

export const iconSvg = key =>
  `<svg viewBox="0 0 100 100" aria-hidden="true">${shapesToSvg(ICONS[key].shapes, "currentColor", "var(--paper)")}</svg>`;
