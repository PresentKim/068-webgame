import { repeatPlan } from "./repetition";
import { evaluateDigits } from "./evaluator";
import { difficulties, type Puzzle } from "./generator";
import type { Mode } from "./modes";
import { calculateOptimalSolution } from "./solver";

const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
// Stable wire IDs, independent of menu order. Keep the original seven slots for existing links.
const ids: readonly Mode[] = [
  "classic",
  "challenge",
  "daily",
  "efficiency",
  "sprint",
  "broken",
  "repeat",
  "direction",
];
const slots = 7;

function puzzleFor(mode: Mode, initialDigits: number[]): Puzzle | null {
  const n = initialDigits.length;
  if (
    !difficulties.has(n) ||
    (mode === "daily" && n !== 6) ||
    (mode === "sprint" && n > 8)
  )
    return null;
  const { total, isValid } = evaluateDigits(initialDigits);
  const solution = calculateOptimalSolution(total, n);
  if (isValid || !solution?.maxScore) return null;
  const puzzle = { initialDigits, solution };
  return mode === "repeat" && !repeatPlan(puzzle) ? null : puzzle;
}

export function encodePuzzle(mode: Mode, digits: number[]) {
  const id = ids.indexOf(mode);
  if (id < 0 || !puzzleFor(mode, digits))
    throw new RangeError("Invalid puzzle");
  // Each consecutive pair 2k, 2k+1 has exactly one even digit sum.
  // Even the largest packed value is below 62^7 and Number.MAX_SAFE_INTEGER.
  const half = Math.floor(Number(digits.join("")) / 2);
  // Direction uses spare capacity above the seven-slot range through
  // ten cards. At twelve cards slot 4 is unused (Time Attack ends at eight).
  const n = digits.length;
  let value =
    mode !== "direction"
      ? half * slots + id
      : n === 12
        ? half * slots + 4
        : (slots * 10 ** n) / 2 + half;
  let code = "";
  do {
    code = alphabet[value % 62] + code;
    value = Math.floor(value / 62);
  } while (value);
  return code.padStart(digits.length / 2 + 1, "0");
}

export function decodePuzzle(code: string) {
  if (!/^[0-9A-Za-z]{3,7}$/.test(code)) return null;
  let value = 0;
  for (const c of code) value = value * 62 + alphabet.indexOf(c);
  const n = 2 * (code.length - 1);
  const offset = (slots * 10 ** n) / 2;
  const extra = n < 12 && value >= offset;
  const mode =
    extra || (n === 12 && value % slots === 4)
      ? "direction"
      : ids[value % slots];
  const even = (extra ? value - offset : Math.floor(value / slots)) * 2;
  if (!mode || even >= 10 ** n) return null;
  const digits = String(even).padStart(n, "0").split("").map(Number);
  // The last digit is even, so adding one can never carry.
  digits[n - 1] += evaluateDigits(digits).total % 2;
  const puzzle = puzzleFor(mode, digits);
  return puzzle ? { mode, puzzle } : null;
}
