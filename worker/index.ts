import { decodePuzzle } from "../src/game/share";
import { render } from "./image";
import art from "./art.json";

const game = "https://presentkim.github.io/068-webgame/";
const escape = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export default {
  fetch(request: Request) {
    const { method } = request;
    if (method !== "GET" && method !== "HEAD")
      return new Response(null, {
        status: 405,
        headers: { Allow: "GET, HEAD" },
      });
    const url = new URL(request.url);
    if (url.pathname === "/") return Response.redirect(game, 302);
    const match = /^\/(en|ko)\/([A-Za-z0-9]{3,7})(\.png)?$/.exec(url.pathname);
    const board = match && decodePuzzle(match[2]);
    if (!match || !board)
      return new Response("Unknown puzzle", { status: 404 });
    const [, language, code, image] = match;
    const lang = language === "ko" ? "ko" : "en";
    const {
      mode,
      puzzle: {
        initialDigits: digits,
        solution: { total },
      },
    } = board;
    const headers = {
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    };
    if (image)
      return new Response(
        method === "HEAD" ? null : render(lang, mode, digits),
        {
          headers: { ...headers, "Content-Type": "image/png" },
        },
      );

    const ko = lang === "ko";
    const name = escape(art.names[lang][mode]);
    const title = ko
      ? `068 · ${name} · 카드 ${digits.length}장`
      : `068 · ${name} · ${digits.length} cards`;
    const description = ko
      ? `숫자 총합 ${total} · 카드 사이에서 1씩 옮겨 모든 숫자를 0, 6, 8로 만드세요.`
      : `Sum ${total} · Move one unit at a time to turn every card into 0, 6 or 8.`;
    const alt = (ko ? "시작 카드 " : "Starting cards ") + digits.join(" ");
    const canonical = escape(url.origin + url.pathname);
    // Crawlers get complete metadata in the first response. Only a browser
    // navigates to Pages, where the player can review before replacing a save.
    const html = `<!doctype html>
<html lang="${lang}"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="068">
<meta property="og:locale" content="${ko ? "ko_KR" : "en_US"}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${canonical}">
<meta property="og:image" content="${canonical}.png">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${alt}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${canonical}.png">
<meta name="twitter:image:alt" content="${alt}">
<link rel="icon" href="${game}favicon.svg">
<style>body{background:#f7f6f2;text-align:center;font:600 1.3rem system-ui;margin:15vh auto}a{color:#147452}img{display:block;width:min(100%,600px);margin:auto}</style>
</head><body><a href="${game}?p=${code}">${ko ? "퍼즐 열기" : "Open puzzle"} · ${name}</a>
<script>location.replace(document.querySelector("a").href)</script>
<noscript><img src="${canonical}.png" alt="${alt}"></noscript>
</body></html>`;
    return new Response(method === "HEAD" ? null : html, {
      headers: { ...headers, "Content-Type": "text/html; charset=utf-8" },
    });
  },
};
