import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stamped } from "../tools/version.mjs";

test("verzie súborov sú aktuálne (inak spusti npm run version)", () => {
  for (const [file, text] of stamped()) assert.equal(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), text, file);
});
