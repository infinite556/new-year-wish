const fs = require("fs");
const html = fs.readFileSync(
  "F:/Projects/new-Year/happy-new-year/.asset-inspect/sf.html",
  "utf8",
);
const m = html.match(
  /id="js-dom-data-prefetched-data"[^>]*><!--([\s\S]*?)-->/,
);
if (!m) {
  console.log("no data");
  process.exit(1);
}
const raw = m[1]
  .replace(/&#34;/g, '"')
  .replace(/&quot;/g, '"')
  .replace(/&amp;/g, "&")
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">");
const json = JSON.parse(raw);
console.log("KEYS");
console.log(Object.keys(json).join("\n"));

function walk(o, p, depth) {
  if (!o || typeof o !== "object" || depth > 7) return;
  for (const k of Object.keys(o)) {
    const v = o[k];
    const path = `${p}/${k}`;
    if (
      /download|gltf|glb|archive|osgjs|texture/i.test(k) &&
      (typeof v === "string" || typeof v === "boolean" || typeof v === "number" || v == null)
    ) {
      console.log(path, "=", v);
    }
    if (v && typeof v === "object") walk(v, path, depth + 1);
  }
}
walk(json, "", 0);
