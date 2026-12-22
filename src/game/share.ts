import { evaluateDigits } from "./evaluator";
import { difficulties, type Puzzle } from "./generator";
import type { Mode } from "./modes";
import { calculateOptimalSolution } from "./solver";

const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
// Stable wire IDs, independent of menu order. Reserve 5 and 6 for future modes.
const ids: readonly Mode[] = [
  "classic",
  "challenge",
  "daily",
  "efficiency",
  "sprint",
];
const slots = 7;

function puzzleFor(mode: Mode, initialDigits: number[]): Puzzle | null {
  const n = initialDigits.length;
  if (
    !difficulties.has(n) ||
    (mode === "daily" && n !== 6) ||
    (mode === "sprint" && n !== 4)
  )
    return null;
  const { total, isValid } = evaluateDigits(initialDigits);
  const solution = calculateOptimalSolution(total, n);
  return !isValid && solution?.maxScore ? { initialDigits, solution } : null;
}

export function encodePuzzle(mode: Mode, digits: number[]) {
  const id = ids.indexOf(mode);
  if (id < 0 || !puzzleFor(mode, digits))
    throw new RangeError("Invalid puzzle");
  // Each consecutive pair 2k, 2k+1 has exactly one even digit sum.
  // Even the largest packed value is below 62^7 and Number.MAX_SAFE_INTEGER.
  let value = Math.floor(Number(digits.join("")) / 2) * slots + id;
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
  const mode = ids[value % slots];
  const n = 2 * (code.length - 1);
  const even = Math.floor(value / slots) * 2;
  if (!mode || even >= 10 ** n) return null;
  const digits = String(even).padStart(n, "0").split("").map(Number);
  // The last digit is even, so adding one can never carry.
  digits[n - 1] += evaluateDigits(digits).total % 2;
  const puzzle = puzzleFor(mode, digits);
  return puzzle ? { mode, puzzle } : null;
}
