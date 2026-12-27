import { API, TZ, local, addDays, daily } from "./forecast.js";
import { ICONS, EMBLEM, iconSvg, shapesToSvg } from "./icons.js";
import { posterSvg, posterPdf, loadPosterFonts } from "./poster.js";

const $ = id => document.getElementById(id);
const CACHE = "arcadia-pocasie", COPIES = "arcadia-kopie";
const HOUR = 3600e3, CHOICES = 6;
const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* bez úložiska */ } };

const state = {
  forecast: null, savedAt: 0, expires: 0, loading: false, failed: false,
  today: local(new Date()).day, offset: 1, copies: 3,
  edits: new Map(), // ručné úpravy podľa dátumu
  noteUntil: 0,     // dokedy ukazovať odpoveď na tlačidlo Obnoviť
  picking: null,    // riadok s otvoreným výberom piktogramu
};
const slovak = (day, options) => new Intl.DateTimeFormat("sk-SK", { timeZone: "UTC", ...options }).format(new Date(`${day}T12:00:00Z`));
const shortDate = day => `${Number(day.slice(8))}. ${Number(day.slice(5, 7))}.`;
const minus = t => String(t).replace("-", "−");
const capital = s => s[0].toUpperCase() + s.slice(1);
const clock = time => new Date(time).toLocaleTimeString("sk-SK", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
const dayName = n => ["Dnes", "Zajtra", "Pozajtra"][n];

function weather(day) {
  const base = daily(state.forecast, day), edit = state.edits.get(day);
  return {
    day, known: Boolean(base) || edit?.temp !== undefined, edited: Boolean(edit),
    temp: edit?.temp ?? base?.temp ?? null, icon: edit?.icon ?? base?.icon ?? "overcast",
  };
}
const shown = () => [0, 1, 2, 3].map(n => weather(addDays(state.today, state.offset + n)));

function change(day, patch) {
  state.edits.set(day, { ...state.edits.get(day), ...patch });
}

// ---------- vykreslenie ----------
function drawStatus() {
  const age = Date.now() - state.savedAt, days = shown();
  const time = new Date(state.savedAt).toLocaleString("sk-SK", { timeZone: TZ, day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
  let level = "ok", message = `Predpoveď je aktuálna, stiahnutá ${time}`;
  if (state.loading && !state.forecast) [level, message] = ["wait", "Sťahujem predpoveď…"];
  else if (!state.forecast) [level, message] = ["bad", "Predpoveď sa nepodarilo stiahnuť. Skontrolujte internet a skúste to znova, alebo hodnoty vyplňte ručne."];
  else if (age > 6 * HOUR) [level, message] = ["bad", `Pozor, predpoveď je stará. Stiahnutá bola ${time}.`];
  else if (state.failed) [level, message] = ["warn", `Obnova sa nepodarila. Platí predpoveď stiahnutá ${time}.`];
  else if (days.some(d => !d.known)) [level, message] = ["warn", "Pre niektorý deň predpoveď chýba. Doplňte ho ručne."];
  else if (state.offset === 0 && local(new Date()).hour >= 14) [level, message] = ["warn", "Pri dnešku je teplota už len maximum na zvyšok dňa."];
  if (level === "ok" && Date.now() < state.noteUntil) message = `Máte najnovšiu predpoveď. Ďalšia bude k dispozícii po ${clock(state.expires)}.`;
  if (state.loading && state.forecast) [level, message] = ["wait", "Sťahujem predpoveď…"];
  $("status").dataset.level = level;
  if ($("statusText").textContent !== message) $("statusText").textContent = message;
  $("reload").disabled = state.loading;
}

function drawChoices() {
  $("choices").innerHTML = Array.from({ length: CHOICES }, (_, n) => {
    const d = weather(addDays(state.today, n));
    return `<label class="choice"><input type="radio" name="first" value="${n}" ${n === state.offset ? "checked" : ""}>
      <span><b>${dayName(n) ?? capital(slovak(d.day, { weekday: "long" }))}</b><small>${shortDate(d.day)}</small>
      ${iconSvg(d.icon)}<em>${d.temp === null ? "–" : `${minus(d.temp)} °C`}</em></span></label>`;
  }).join("");
}

function drawRows() {
  $("rows").innerHTML = shown().map((d, n) => {
    const name = capital(slovak(d.day, { weekday: "long" }));
    const open = state.picking === n;
    return `<li class="row" data-row="${n}" data-day="${d.day}">
      <div class="label"><b>${name}</b><small>${shortDate(d.day)}${n === 0 ? ", hore na plagáte" : ""}</small></div>
      <button class="undo" type="button" data-do="undo" ${d.edited ? "" : "hidden"}>Vrátiť</button>
      <button class="pick" type="button" data-do="pick" aria-expanded="${open}" aria-label="${name}: ${ICONS[d.icon].name}. Zmeniť piktogram" title="Zmeniť piktogram">${iconSvg(d.icon)}<i aria-hidden="true"></i></button>
      <div class="temp" role="group" aria-label="${name}: teplota">
        <button type="button" data-do="less" aria-label="O stupeň menej">−</button>
        <input inputmode="text" maxlength="3" value="${minus(d.temp ?? "")}" aria-label="Teplota v °C"><span>°C</span>
        <button type="button" data-do="more" aria-label="O stupeň viac">+</button>
      </div>
      ${open ? `<div class="icons" role="group" aria-label="Piktogramy">${Object.entries(ICONS).map(([key, i]) =>
        `<button type="button" data-icon="${key}" aria-pressed="${key === d.icon}">${iconSvg(key)}<span>${i.name}</span></button>`).join("")}</div>` : ""}
    </li>`;
  }).join("");
}

function drawPoster() {
  $("poster").innerHTML = posterSvg(shown());
  $("copies").value = state.copies;
}
function draw() { drawStatus(); drawChoices(); drawRows(); drawPoster(); }
const focusRow = (n, selector) => $("rows").querySelector(`[data-row="${n}"] ${selector}`)?.focus();

// ---------- dáta ----------
async function load() {
  if (state.loading) return;
  if (state.forecast && !state.failed && Date.now() < state.expires) { drawStatus(); return; }
  state.loading = true;
  drawStatus();
  const control = new AbortController(), timer = setTimeout(() => control.abort(), 20000);
  try {
    const response = await fetch(API, { signal: control.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const forecast = await response.json();
    if (!forecast.properties?.timeseries?.length) throw new Error("Prázdna predpoveď");
    const savedAt = Date.now();
    // Dovtedy služba novšie dáta nemá a prosí, aby sme sa znova nepýtali.
    const expires = Date.parse(response.headers.get("Expires")) || savedAt + HOUR / 2;
    Object.assign(state, { forecast, savedAt, expires, failed: false });
    write(CACHE, { forecast, savedAt, expires });
  } catch (error) {
    console.error(error);
    state.failed = true;
  }
  clearTimeout(timer);
  state.loading = false;
  // Neprekresľuj riadok, do ktorého niekto práve píše.
  if ($("rows").contains(document.activeElement)) { drawStatus(); drawChoices(); drawPoster(); } else draw();
}

// ---------- ovládanie ----------
$("choices").addEventListener("change", e => {
  state.offset = Number(e.target.value);
  state.picking = null;
  drawStatus(); drawRows(); drawPoster();
});

$("rows").addEventListener("click", e => {
  const button = e.target.closest("button"), row = e.target.closest(".row");
  if (!button || !row) return;
  const n = Number(row.dataset.row), day = row.dataset.day, action = button.dataset.do;
  if (action === "pick") state.picking = state.picking === n ? null : n;
  if (action === "less" || action === "more") {
    const step = action === "more" ? 1 : -1;
    change(day, { temp: Math.max(-40, Math.min(50, (weather(day).temp ?? 0) + step)) });
  }
  if (action === "undo") state.edits.delete(day);
  if (button.dataset.icon) { change(day, { icon: button.dataset.icon }); state.picking = null; }
  draw();
  if (action === "pick" && state.picking === n) focusRow(n, "[aria-pressed=true]");
  else focusRow(n, action && action !== "undo" ? `[data-do=${action}]` : ".pick");
});

$("rows").addEventListener("input", e => {
  const value = e.target.value.trim().replace("−", "-");
  if (!/^-?\d{1,2}$/.test(value)) return;
  const row = e.target.closest(".row");
  change(row.dataset.day, { temp: Number(value) || 0 });
  row.querySelector(".undo").hidden = false;
  drawStatus(); drawChoices(); drawPoster();
});
$("rows").addEventListener("change", e => { // nezmysel vráť na poslednú platnú hodnotu
  e.target.value = minus(weather(e.target.closest(".row").dataset.day).temp ?? "");
});
$("rows").addEventListener("keydown", e => {
  if (e.key !== "Escape" || state.picking === null) return;
  const n = state.picking;
  state.picking = null; drawRows(); focusRow(n, ".pick");
});

$("poster").addEventListener("click", e => {
  const slot = e.target.closest("[data-slot]");
  if (!slot) return;
  state.picking = Number(slot.dataset.slot);
  drawRows();
  $("rows").querySelector(`[data-row="${state.picking}"]`).scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  $("rows").querySelector("[aria-pressed=true]").focus({ preventScroll: true });
});

$("copies").addEventListener("change", e => { state.copies = Number(e.target.value); write(COPIES, state.copies); });
$("reload").addEventListener("click", () => {
  if (state.forecast && !state.failed && Date.now() < state.expires) {
    state.noteUntil = Date.now() + 8000;
    setTimeout(drawStatus, 8100);
    drawStatus();
  } else load();
});

function complete() {
  $("problem").textContent = shown().some(d => d.temp === null) ? "Najprv doplňte chýbajúcu teplotu." : "";
  return !$("problem").textContent;
}
$("download").addEventListener("click", async () => {
  if (!complete()) return;
  const button = $("download"), days = shown();
  button.disabled = true; button.textContent = "Pripravujem PDF…";
  try {
    const url = URL.createObjectURL(await posterPdf(days, state.copies));
    const link = Object.assign(document.createElement("a"), { href: url, download: `pocasie-${days[0].day}.pdf` });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60e3);
  } catch (error) {
    console.error(error);
    $("problem").textContent = "PDF sa nepodarilo vytvoriť. Skúste to znova alebo použite Vytlačiť.";
  }
  button.disabled = false; button.textContent = "Stiahnuť PDF";
});
$("print").addEventListener("click", () => { if (complete()) window.print(); });
addEventListener("beforeprint", () => { $("sheets").innerHTML = posterSvg(shown()).repeat(state.copies); });
addEventListener("afterprint", () => { $("sheets").innerHTML = ""; });

// Stránka môže ostať otvorená: o polnoci prejde na nový deň, predpoveď si obnovuje sama.
function tick() {
  const today = local(new Date()).day;
  if (today !== state.today) {
    Object.assign(state, { today, offset: 1, picking: null });
    for (const day of state.edits.keys()) if (day < today) state.edits.delete(day);
    draw();
  }
  if (Date.now() >= Math.max(state.expires, state.savedAt + HOUR)) load(); else drawStatus();
}
setInterval(tick, 5 * 60e3);
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });

// ---------- štart ----------
const cached = read(CACHE), copies = read(COPIES);
if (cached?.forecast?.properties?.timeseries) Object.assign(state, cached);
if (copies >= 1 && copies <= 5) state.copies = copies;
$("emblem").innerHTML = shapesToSvg(EMBLEM);
draw();
load();
loadPosterFonts().then(drawPoster, console.error);
