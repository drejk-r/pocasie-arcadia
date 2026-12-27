// Plagát A4. Rozloženie je opísané raz v milimetroch a kreslí sa do SVG aj do PDF.
import { ICONS, EMBLEM, shapesToSvg } from "./icons.js";

export const WISH = "Arcadia Team Wishes You a Nice Day!";
export const FOOTER = "Friendly luxury";
const INK = "#2b2725", GREY = "#9a948f", RULE = "#aaa49e", EMBLEM_INK = "#8d867f";
const PT = 25.4 / 72;
const FONTS = {
  serif: { family: "Crimson Text", weight: 400, file: "fonts/CrimsonText-Regular.ttf" },
  regular: { family: "Open Sans", weight: 400, file: "fonts/OpenSans-400.ttf" },
  semi: { family: "Open Sans", weight: 600, file: "fonts/OpenSans-600.ttf" },
  bold: { family: "Open Sans", weight: 700, file: "fonts/OpenSans-700.ttf" },
};

const english = (day, options) =>
  new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(new Date(`${day}T12:00:00Z`));
export const weekday = day => english(day, { weekday: "long" });
export const ordinal = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");
export const longDate = day => `${english(day, { month: "long" })} ${ordinal(Number(day.slice(8)))}, ${day.slice(0, 4)}`;
export const tempText = t => (t === null ? "–" : String(t).replace("-", "−")) + "º C";

const context = document.createElement("canvas").getContext("2d");
function measure(value, font, pt) {
  context.font = `${FONTS[font].weight} 100px "${FONTS[font].family}"`;
  return context.measureText(value).width / 100 * pt * PT;
}

function layout(days) {
  const items = [];
  const text = (x, y, pt, runs, color = INK) => {
    let at = x - runs.reduce((sum, [value, font]) => sum + measure(value, font, pt), 0) / 2;
    for (const [value, font] of runs) {
      items.push({ type: "text", x: at, y, pt, value, font, color });
      at += measure(value, font, pt);
    }
  };
  const art = (shapes, x, y, size, color = INK, slot) => items.push({ type: "art", shapes, x, y, size, color, slot });
  const rule = y => items.push({ type: "rule", x: 80, y, width: 50 });
  const weather = (d, cx, cy, size, gap, pt, font, slot) => {
    const label = tempText(d.temp), width = size + gap + measure(label, font, pt), left = cx - width / 2;
    art(ICONS[d.icon].shapes, left, cy - size / 2, size, INK, slot);
    items.push({ type: "text", x: left + size + gap, y: cy + pt * PT * .36, pt, value: label, font, color: INK });
  };

  art(EMBLEM, 93.5, 15, 23, EMBLEM_INK);
  rule(49.5);
  text(105, 74, 44, [["WEATHER FORECAST", "serif"]]);
  rule(89.5);
  text(105, 111, 27, [[`${weekday(days[0].day)}, `, "regular"], [longDate(days[0].day), "semi"]]);
  weather(days[0], 105, 147, 42, 6, 52, "bold", 0);
  days.slice(1).forEach((d, n) => {
    const x = 14 + 182 * (n + .5) / 3;
    text(x, 185, 20, [[weekday(d.day), "regular"]]);
    weather(d, x, 203, 25, 2, 19, "semi", n + 1);
  });
  text(105, 236, 23, [[WISH, "serif"]]);
  rule(250.5);
  text(105, 269.5, 23, [[FOOTER, "serif"]], GREY);
  text(105, 285.5, 7, [["Weather data: MET Norway (CC BY 4.0), adapted", "regular"]], "#77716c");
  return items;
}

const escape = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");

export function posterSvg(days) {
  const body = layout(days).map(i => {
    if (i.type === "rule") return `<path d="M${i.x} ${i.y}h${i.width}" stroke="${RULE}" stroke-width=".3"/>`;
    if (i.type === "art") {
      const slot = i.slot === undefined ? "" : ` class="slot" data-slot="${i.slot}"`;
      return `<g${slot} transform="translate(${i.x} ${i.y}) scale(${i.size / 100})"><rect width="100" height="100" fill="transparent"/>${shapesToSvg(i.shapes, i.color, "#fff")}</g>`;
    }
    const f = FONTS[i.font];
    return `<text x="${i.x}" y="${i.y}" font-size="${i.pt * PT}" font-family="${f.family}" font-weight="${f.weight}" fill="${i.color}" xml:space="preserve">${escape(i.value)}</text>`;
  }).join("");
  return `<svg class="poster" viewBox="0 0 210 297" role="img" aria-label="Náhľad plagátu s počasím" lang="en"><rect width="210" height="297" fill="#fff"/>${body}</svg>`;
}

export const loadPosterFonts = () =>
  Promise.all(Object.values(FONTS).map(f => document.fonts.load(`${f.weight} 20px "${f.family}"`)));

function script(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src; s.onload = resolve;
    s.onerror = () => { s.remove(); reject(new Error(`Nenačítalo sa: ${src}`)); };
    document.head.append(s);
  });
}
let ready;
function prepare() {
  ready ??= Promise.all([
    script("vendor/pdf-lib.min.js"), script("vendor/fontkit.umd.min.js"),
    ...Object.values(FONTS).map(async f => {
      const r = await fetch(f.file);
      if (!r.ok) throw new Error(`Nenačítalo sa: ${f.file}`);
      f.bytes = await r.arrayBuffer();
    }),
  ]).catch(error => { ready = undefined; throw error; });
  return ready;
}

export async function posterPdf(days, copies) {
  await prepare();
  const { PDFDocument, rgb, setLineJoin, LineJoinStyle, LineCapStyle } = window.PDFLib;
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(window.fontkit);
  pdf.setTitle(`Weather forecast ${days[0].day}`);
  const fonts = {};
  for (const [key, f] of Object.entries(FONTS)) fonts[key] = await pdf.embedFont(f.bytes, { subset: true });
  const color = hex => rgb(...[1, 3, 5].map(n => parseInt(hex.slice(n, n + 2), 16) / 255));
  const mm = 72 / 25.4, page = pdf.addPage([210 * mm, 297 * mm]);
  page.pushOperators(setLineJoin(LineJoinStyle.Round));
  for (const i of layout(days)) {
    const x = i.x * mm, y = (297 - i.y) * mm;
    if (i.type === "rule") {
      page.drawLine({ start: { x, y }, end: { x: x + i.width * mm, y }, thickness: .3 * mm, color: color(RULE) });
    } else if (i.type === "art") {
      for (const s of i.shapes) page.drawSvgPath(s.d, {
        x, y, scale: i.size / 100 * mm,
        color: s.fill === "ink" ? color(i.color) : s.fill === "paper" ? rgb(1, 1, 1) : undefined,
        borderColor: s.w ? color(i.color) : undefined, borderWidth: s.w ?? 0, borderLineCap: LineCapStyle.Round,
      });
    } else {
      page.drawText(i.value, { x, y, size: i.pt, font: fonts[i.font], color: color(i.color) });
    }
  }
  for (let n = 1; n < copies; n++) pdf.addPage((await pdf.copyPages(pdf, [0]))[0]);
  return new Blob([await pdf.save()], { type: "application/pdf" });
}
