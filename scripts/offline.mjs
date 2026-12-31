import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
const urls = [
  "index.html",
  "favicon.svg",
  "manifest.json",
  "icon-192.png",
  "icon-512.png",
  ...readdirSync("dist/assets").map((name) => "assets/" + name),
];
const worker = readFileSync("scripts/worker.js", "utf8");
const hash = createHash("sha256").update(worker);
for (const url of urls) hash.update(url).update(readFileSync("dist/" + url));
writeFileSync(
  "dist/sw.js",
  "const urls=" +
    JSON.stringify(urls) +
    ", version='068-" +
    hash.digest("hex").slice(0, 16) +
    "';\n" +
    worker,
);
