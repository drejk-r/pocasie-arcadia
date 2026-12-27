// Predpoveď z MET Norway prepočítaná na dni v Bratislave.
export const TZ = "Europe/Bratislava";
export const API = "https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=48.1486&lon=17.1077";

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23",
});

export function local(date) {
  const p = Object.fromEntries(parts.formatToParts(date).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

export function addDays(day, n) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function iconFor(code = "") {
  if (code.includes("thunder")) return code.startsWith("heavy") ? "heavystorm" : "storm";
  if (code.includes("sleet")) return "sleet";
  const light = code.startsWith("light");
  if (code.includes("snow")) return light ? "lightsnow" : "snow";
  if (code.includes("rain")) return light ? "drizzle" : "rain";
  if (code.startsWith("fog")) return "fog";
  if (code.startsWith("clearsky")) return "sun";
  if (code.startsWith("fair") || code.startsWith("partly")) return "partly";
  return "overcast";
}

// Najvyššia teplota dňa a počasie cez deň (približne 7:00 až 19:00).
export function daily(data, day) {
  const temps = [], byHour = new Map();
  for (const item of data?.properties?.timeseries ?? []) {
    const date = new Date(item.time), at = local(date);
    if (at.day !== day) continue;
    byHour.set(date.getUTCHours(), item.data);
    temps.push(item.data.instant?.details?.air_temperature);
    // Šesťhodinové okno po 18:00 už siaha do ďalšieho dňa.
    if (at.hour <= 18) temps.push(item.data.next_6_hours?.details?.air_temperature_max);
  }
  const known = temps.filter(Number.isFinite);
  const code = (hour, period) => byHour.get(hour)?.[period]?.summary?.symbol_code;
  const symbol = code(6, "next_12_hours") ?? code(12, "next_6_hours") ?? code(6, "next_6_hours")
    ?? [...byHour.keys()].map(h => code(h, "next_6_hours") ?? code(h, "next_1_hours")).find(Boolean);
  if (!known.length || !symbol) return null;
  return { temp: Math.round(Math.max(...known)) || 0, icon: iconFor(symbol) };
}
