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

// Ornament zo šablóny recepcie.
export const EMBLEM = [
  line(circle(50, 50, 47), 2.6), line(circle(50, 50, 37), 2.2),
  line("M23.8 23.800L16.8 16.800M76.2 23.800L83.2 16.800M23.8 76.200L16.8 83.200M76.2 76.200L83.2 83.2", 4),
  line("M50 14C40 23 41 34 50 42L58 50C66 59 77 60 86 50M86 50C77 40 66 41 58 50L50 58C41 66 40 77 50 86"
    + "M50 86C60 77 59 66 50 58L42 50C34 41 23 40 14 50M14 50C23 60 34 59 42 50L50 42C59 34 60 23 50 14", 1.8),
];

export function shapesToSvg(shapes, ink = "currentColor", paper = "none") {
  return shapes.map(s => {
    const fill = s.fill === "ink" ? ink : s.fill === "paper" ? paper : "none";
    return `<path d="${s.d}" style="fill:${fill}" stroke="${s.w ? ink : "none"}" stroke-width="${s.w ?? 0}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join("");
}

export const iconSvg = key =>
  `<svg viewBox="0 0 100 100" aria-hidden="true">${shapesToSvg(ICONS[key].shapes, "currentColor", "var(--paper)")}</svg>`;
