import test from "node:test";
import assert from "node:assert/strict";
import { daily, local, addDays, iconFor } from "../js/forecast.js";

const entry = (time, now, max, code) => ({ time, data: {
  instant: { details: { air_temperature: now } },
  next_12_hours: { summary: { symbol_code: code } },
  next_6_hours: { summary: { symbol_code: code }, details: { air_temperature_max: max } },
} });
const data = { properties: { timeseries: [
  entry("2026-12-28T00:00:00Z", 1, 3, "cloudy"),
  entry("2026-12-28T06:00:00Z", 3, 7.4, "lightrain"),
  entry("2026-12-28T12:00:00Z", 6, 7, "cloudy"),
  entry("2026-12-28T18:00:00Z", 4, 15, "clearsky_night"), // okno do ďalšieho dňa sa nepočíta
  entry("2026-12-29T06:00:00Z", -3, -0.4, "heavysnowshowersandthunder_day"),
] } };

test("denné maximum a počasie cez deň", () => {
  assert.deepEqual(daily(data, "2026-12-28"), { temp: 7, icon: "drizzle" });
  assert.ok(Object.is(daily(data, "2026-12-29").temp, 0));
  assert.equal(daily(data, "2026-12-29").icon, "heavystorm");
});
test("chýbajúci deň", () => {
  assert.equal(daily(data, "2027-01-20"), null);
  assert.equal(daily(null, "2026-12-28"), null);
});
test("dátumy v Bratislave", () => {
  assert.deepEqual(local(new Date("2026-12-27T23:30:00Z")), { day: "2026-12-28", hour: 0 });
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-28", 1), "2026-03-29");
});
test("piktogramy", () => {
  assert.deepEqual(["clearsky_day", "fair_day", "cloudy", "fog", "sleet", "snow"].map(iconFor), ["sun", "partly", "overcast", "fog", "sleet", "snow"]);
});
