const pages = "https://presentkim.github.io/068-webgame/";
const previews = "https://068-share.debe3721.workers.dev";

export function shareUrl(href: string, code: string, language: "en" | "ko") {
  const url = new URL(href);
  url.search = "";
  url.hash = "";
  // Keep local builds, forks and the portable HTML on their own game.
  if (url.href === pages || url.href === pages + "index.html")
    return new URL(`${previews}/${language}/${code}`);
  url.searchParams.set("p", code);
  return url;
}
