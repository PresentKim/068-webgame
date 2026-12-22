export interface OptimalSolution {
  total: number;
  count8: number;
  count6: number;
  count0: number;
  maxScore: number;
}

// Four sixes can always become three eights and a zero for five extra points.
// Thus the residue of S/2 modulo four uniquely determines the optimal sixes.
export function calculateOptimalSolution(
  total: number,
  length: number,
): OptimalSolution | null {
  if (
    !Number.isSafeInteger(length) ||
    length < 1 ||
    !Number.isSafeInteger(total) ||
    total < 0 ||
    total % 2 ||
    total > 8 * length
  )
    return null;
  const count6 = (4 - ((total / 2) % 4)) % 4;
  const count8 = (total - 6 * count6) / 8;
  const count0 = length - count8 - count6;
  if (count0 < 0 || count8 < 0) return null;
  return { total, count8, count6, count0, maxScore: 3 * count8 + count6 };
}
