// Inline the production bundle, fonts and shared favicon for a single-file preview.
import { readFileSync, writeFileSync } from "node:fs";
const html = readFileSync("dist/index.html", "utf8");
const icon = readFileSync("dist/favicon.svg").toString("base64");
const read = (file) => readFileSync("dist/assets/" + file);
const css = read(html.match(/assets\/([^"]+\.css)/)[1])
  .toString()
  .replace(
    /url\(["']?[^)]*?\/(manrope-[\w-]+\.woff2)["']?\)/g,
    (_, file) =>
      "url(data:font/woff2;base64," + read(file).toString("base64") + ")",
  );
const js = read(html.match(/assets\/([^"]+\.js)/)[1])
  .toString()
  .replace(/<\/script/gi, "<\\/script");
writeFileSync(
  "dist/068.html",
  html
    .replace(/<link[^>]+>/g, (tag) =>
      tag.includes('rel="icon"')
        ? `<link rel="icon" href="data:image/svg+xml;base64,${icon}">`
        : "",
    )
    .replace(
      /<script.*?<\/script>/,
      () =>
        "<style>" + css + '</style><script type="module">' + js + "</script>",
    ),
);
