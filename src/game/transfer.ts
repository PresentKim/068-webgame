import { isDigit } from "./evaluator";
// Each successful tap moves exactly one unit and creates one undo step.
export function transferValue(
  digits: readonly number[],
  from: number,
  to: number,
) {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= digits.length ||
    to >= digits.length ||
    !digits.every(isDigit) ||
    digits[from] === 0 ||
    digits[to] === 9
  )
    return null;
  const next = [...digits];
  next[from]--;
  next[to]++;
  return next;
}
