import { Buffer } from "node:buffer";
import { crc32, deflateSync, inflateSync } from "node:zlib";
import { columns, type Mode } from "../src/game/modes";
import art from "./art.json";

const width = 1200,
  height = 630;
const pixels = inflateSync(Buffer.from(art.data, "base64"));
const rects: Record<string, number[]> = art.rects;

function chunk(type: string, data: Buffer) {
  const bytes = Buffer.alloc(data.length + 12);
  bytes.writeUInt32BE(data.length, 0);
  bytes.write(type, 4);
  bytes.set(data, 8);
  bytes.writeUInt32BE(crc32(bytes.subarray(4, -4)), bytes.length - 4);
  return bytes;
}

// Indexed PNG, filter 0. The zero-filled canvas also supplies the row filter bytes.
const header = Buffer.alloc(13);
header.writeUInt32BE(width, 0);
header.writeUInt32BE(height, 4);
header.set([8, 3], 8);
const prefix = Buffer.concat([
  Buffer.from("89504e470d0a1a0a", "hex"),
  chunk("IHDR", header),
  chunk("PLTE", Buffer.from(art.palette)),
]);
const end = chunk("IEND", Buffer.alloc(0));

export function render(
  lang: keyof typeof art.names,
  mode: Mode,
  digits: number[],
) {
  const canvas = Buffer.alloc((width + 1) * height);
  function stamp(key: string, x: number, y: number) {
    const [start, w, h] = rects[key];
    for (let i = 0; i < h; i++) {
      const offset = start + i * w;
      canvas.set(
        pixels.subarray(offset, offset + w),
        (y + i) * (width + 1) + x + 1,
      );
    }
  }
  stamp("logo", 70, 124);
  stamp(lang + mode, 76, 282);
  stamp(lang, 78, 398);
  const cols = columns(digits.length);
  const rows = digits.length / cols;
  const size =
    rows === 4 || cols === 5 ? 120 : cols === 4 ? 144 : cols === 3 ? 178 : 210;
  digits.forEach((digit, i) =>
    stamp(
      size + "-" + digit,
      855 - (cols * size) / 2 + (i % cols) * size,
      315 - (rows * size) / 2 + Math.floor(i / cols) * size,
    ),
  );
  return Buffer.concat([
    prefix,
    chunk("IDAT", deflateSync(canvas, { level: 1 })),
    end,
  ]);
}
