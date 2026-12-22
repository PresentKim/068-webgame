import { isDigit } from "./evaluator";
// Reject an oversized fixed amount in full. Only MAX may adapt to capacity.
export function transferValue(
  digits: readonly number[],
  from: number,
  to: number,
  amount: number | "max" = 1,
) {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= digits.length ||
    to >= digits.length ||
    !digits.every(isDigit)
  )
    return null;
  const capacity = Math.min(digits[from], 9 - digits[to]);
  const value = amount === "max" ? capacity : amount;
  if (!Number.isInteger(value) || value < 1 || value > capacity) return null;
  const next = [...digits];
  next[from] -= value;
  next[to] += value;
  return next;
}
