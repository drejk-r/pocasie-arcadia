// Pred každým zverejnením: npm run version
// Prilepí k skriptom a štýlom odtlačok obsahu, aby prehliadač nikdy nezmiešal starú a novú verziu.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url);
const files = ["index.html", "styles.css", "js/app.js", "js/forecast.js", "js/icons.js", "js/poster.js", "js/easteregg.js"];
const clean = text => text.replace(/(\.(?:js|css))\?v=[0-9a-f]+/g, "$1");
const read = file => readFileSync(new URL(file, root), "utf8");

export function stamped() {
  const hash = createHash("sha256");
  for (const file of files) hash.update(file).update(clean(read(file)));
  const version = hash.digest("hex").slice(0, 10);
  return files.map(file => [file, clean(read(file))
    .replace(/((?:from |import\(|src=|href=)"[^":]+\.(?:js|css))"/g, `$1?v=${version}"`)]);
}
if (process.argv[1]?.endsWith("version.mjs")) {
  for (const [file, text] of stamped()) writeFileSync(new URL(file, root), text);
}
