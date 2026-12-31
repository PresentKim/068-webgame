import { expect, it } from "vitest";
import { inflateSync } from "node:zlib";
import { messages } from "../src/i18n";
import { modes } from "../src/game/modes";
import { encodePuzzle } from "../src/game/share";
import { shareUrl } from "../src/shareUrl";
import worker from "../worker";
import art from "../worker/art.json";

const site = "https://presentkim.github.io/068-webgame/";
const base = "https://068-share.debe3721.workers.dev";
const get = (path: string, method = "GET") =>
  worker.fetch(new Request(base + path, { method }));

it("shares previews from Pages and preserves standalone game origins", () => {
  expect(shareUrl(site + "?p=old#test", "PCAAx2o", "ko").href).toBe(
    base + "/ko/PCAAx2o",
  );
  expect(shareUrl(site + "index.html", "6t7", "en").href).toBe(
    base + "/en/6t7",
  );
  expect(shareUrl("http://localhost:5189/?old#test", "6t7", "ko").href).toBe(
    "http://localhost:5189/?p=6t7",
  );
});

it("serves a static social card and a fixed Pages destination before any script runs", async () => {
  const html = await get("/ko/PCAAx2o?next=https://example.com").text();
  expect(html).toContain("거리의 제약 · 카드 12장");
  expect(html).toContain("숫자 총합 80");
  expect(html).toContain("4 0 8 8 9 9 9 5 9 1 9 9");
  expect(html).toContain(
    `property="og:image" content="${base}/ko/PCAAx2o.png"`,
  );
  expect(html).toContain(
    `name="twitter:image" content="${base}/ko/PCAAx2o.png"`,
  );
  expect(html).toContain(`href="${site}?p=PCAAx2o"`);
  expect(html).not.toContain("example.com");
  expect(await get("/en/6t7").text()).toContain("Classic · 4 cards");
});

it("keeps both languages in sync with all game modes", () => {
  for (const lang of ["en", "ko"] as const)
    for (const mode of modes) {
      expect(art.names[lang][mode]).toBe(messages[lang].modes[mode][0]);
      expect(art.rects).toHaveProperty(lang + mode);
    }
});

it("renders a decodable indexed PNG for every layout and changes with card order", async () => {
  for (const n of [4, 6, 8, 10, 12]) {
    const digits = [7, 5, ...Array<number>(n - 2).fill(0)];
    const image = async () => {
      const response = get("/en/" + encodePuzzle("classic", digits) + ".png");
      expect(response.headers.get("Content-Type")).toBe("image/png");
      const bytes = Buffer.from(await response.arrayBuffer());
      expect(bytes.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(bytes.readUInt32BE(16)).toBe(1200);
      expect(bytes.readUInt32BE(20)).toBe(630);
      const offset = bytes.indexOf("IDAT");
      const raw = inflateSync(
        bytes.subarray(offset + 4, offset + 4 + bytes.readUInt32BE(offset - 4)),
      );
      expect(raw).toHaveLength(1201 * 630);
      return raw;
    };
    const first = await image();
    digits.reverse();
    expect(first.equals(await image())).toBe(false);
  }
});

it("handles HEAD, unsupported methods and untrusted codes", async () => {
  for (const path of ["/ko/6t7", "/ko/6t7.png"]) {
    expect(get(path, "HEAD").status).toBe(200);
    expect(get(path, "HEAD").body).toBeNull();
    expect(get(path, "POST").status).toBe(405);
  }
  for (const invalid of [
    "/ko/zzz",
    "/ko/000.png",
    "/ko/%22test",
    "/fr/6t7",
    "/en/6t7/extra",
  ])
    expect(get(invalid).status).toBe(404);
});
