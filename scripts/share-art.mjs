// Render reusable text and cards once. The Worker never loads a browser or fonts.
import { chromium } from "@playwright/test";
import { readFile, writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";
import { messages } from "../src/i18n.ts";

const logo = await readFile("public/favicon.svg", "base64");
const font = await readFile(
  "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  "base64",
);
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const sprites = await page.evaluate(
    async ({ logo, font, names }) => {
      const face = new FontFace(
        "Manrope",
        "url(data:font/woff2;base64," + font + ")",
        { weight: "200 800" },
      );
      document.fonts.add(await face.load());
      const icon = new Image();
      icon.src = "data:image/svg+xml;base64," + logo;
      await icon.decode();
      const bg = "#f7f6f2",
        black = "#292b29",
        muted = "#676d69",
        white = "#ffffff";
      const colors = { 0: "#969b96", 6: "#b58b36", 8: "#26976a" };
      const images = {};
      function draw(key, w, h, paint) {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const c = canvas.getContext("2d");
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
        paint(c);
        images[key] = { w, h, pixels: c.getImageData(0, 0, w, h).data };
      }
      draw("logo", 420, 122, (c) => {
        c.drawImage(icon, 0, 0, 122, 122);
        c.fillStyle = black;
        c.font = "800 88px Manrope";
        c.fillText("068", 145, 94);
      });
      for (const [lang, labels] of Object.entries(names)) {
        const ko = lang === "ko";
        draw(lang, 450, 66, (c) => {
          c.font = "700 31px Manrope, Malgun Gothic, sans-serif";
          c.fillStyle = muted;
          c.fillText(
            ko
              ? "모든 카드를 0, 6, 8로 만드세요"
              : "Turn every card into 0, 6 or 8",
            0,
            45,
            445,
          );
        });
        for (const [mode, label] of Object.entries(labels)) {
          draw(lang + mode, 450, 102, (c) => {
            c.font = "800 68px Manrope, Malgun Gothic, sans-serif";
            c.fillStyle = black;
            c.fillText(label, 0, 78, 435);
          });
        }
      }
      for (const size of [120, 144, 178, 210]) {
        for (let d = 0; d < 10; d++)
          draw(size + "-" + d, size, size, (c) => {
            for (const [dy, fill] of [
              [6, "#deded7"],
              [0, colors[d] || white],
            ]) {
              c.beginPath();
              c.roundRect(7, 5 + dy, size - 14, size - 18, size * 0.16);
              c.fillStyle = fill;
              c.fill();
            }
            c.fillStyle = colors[d] ? white : black;
            c.font = "800 " + Math.round(size * 0.56) + "px Manrope";
            c.textAlign = "center";
            c.fillText(String(d), size / 2, size * 0.7 - 4);
          });
      }
      // Index the flat fills and their antialiasing ramps for one byte per pixel.
      const palette = [];
      for (const hex of [
        bg,
        black,
        muted,
        ...Object.values(colors),
        "#4788dd",
        "#deded7",
        white,
      ]) {
        const rgb = hex
          .slice(1)
          .match(/../g)
          .map((c) => parseInt(c, 16));
        for (let i = 0; i < 28; i++)
          palette.push(
            ...rgb.map((v, j) => Math.round(v + ((255 - v) * i) / 27)),
          );
      }
      const lookup = new Map();
      const pixels = [];
      const rects = {};
      for (const [key, { w, h, pixels: data }] of Object.entries(images)) {
        rects[key] = [pixels.length, w, h];
        for (let i = 0; i < data.length; i += 4) {
          const rgb = (data[i] << 16) + (data[i + 1] << 8) + data[i + 2];
          if (!lookup.has(rgb)) {
            let best = Infinity;
            for (let j = 0; j < palette.length; j += 3) {
              const distance =
                (data[i] - palette[j]) ** 2 +
                (data[i + 1] - palette[j + 1]) ** 2 +
                (data[i + 2] - palette[j + 2]) ** 2;
              if (distance < best) {
                best = distance;
                lookup.set(rgb, j / 3);
              }
            }
          }
          pixels.push(lookup.get(rgb));
        }
      }
      const bytes = new Uint8Array(pixels);
      let data = "";
      for (let i = 0; i < bytes.length; i += 32768)
        data += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return { rects, palette, names, data: btoa(data) };
    },
    {
      logo,
      font,
      names: Object.fromEntries(
        Object.entries(messages).map(([lang, t]) => [
          lang,
          Object.fromEntries(
            Object.entries(t.modes).map(([mode, [label]]) => [mode, label]),
          ),
        ]),
      ),
    },
  );
  sprites.data = deflateSync(Buffer.from(sprites.data, "base64"), {
    level: 9,
  }).toString("base64");
  await writeFile("worker/art.json", JSON.stringify(sprites) + "\n");
} finally {
  await browser.close();
}
