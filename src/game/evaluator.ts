export const points = new Map([
  [0, 0],
  [6, 1],
  [8, 3],
]);
export function isDigit(n: number) {
  return Number.isInteger(n) && n >= 0 && n <= 9;
}

// A partial score is useful during play but does not imply a valid submission.
export function evaluateDigits(digits: readonly number[]) {
  let total = 0,
    score = 0,
    invalidCount = 0;
  for (const digit of digits) {
    if (!isDigit(digit)) throw new RangeError("Invalid digit");
    total += digit;
    const value = points.get(digit);
    if (value === undefined) invalidCount++;
    else score += value;
  }
  return {
    total,
    score,
    invalidCount,
    isValid: digits.length > 0 && !invalidCount,
  };
}
