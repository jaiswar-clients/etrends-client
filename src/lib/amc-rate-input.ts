// What the AMC Rate field of the licence / customization / additional-service
// forms stores for what the user typed. No imports: the node tests load this
// file directly.

export interface AmcRateValue {
  percentage: number
  amount: number
}

const num = (value: unknown): number => {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

/**
 * The AMC rate to store for the typed `value`, in percentage mode (value is a % of
 * `cost`) or amount mode (value is rupees).
 *
 * - 0, empty (null / undefined), NaN or negative is valid: { percentage: 0, amount: 0 }.
 *   0% means "use the order's AMC rate" on the server, so a stored rate can be reset.
 * - The percentage is NOT rounded. The server turns the stored percentage back into
 *   an amount (cost x percentage / 100), so typing 4,000 on a cost of 30,000 must
 *   store 13.333...% (not 13.33%, which would come back as 3,999). Round only to show it
 *   (amcPercentageForDisplay).
 * - Amount mode on a cost of 0 keeps the typed amount with 0%: there is nothing to divide by.
 */
export const amcRateFromInput = (
  mode: 'percentage' | 'amount',
  value: number | null | undefined,
  cost: unknown,
): AmcRateValue => {
  const typed = num(value)
  if (typed <= 0) return { percentage: 0, amount: 0 }
  const base = num(cost)
  if (mode === 'percentage') {
    return { percentage: typed, amount: (base * typed) / 100 }
  }
  return { percentage: base > 0 ? (typed / base) * 100 : 0, amount: typed }
}

/**
 * A stored percentage as shown in the input: rounded to 4 decimals so a value derived
 * from an amount (13.333333333333334) reads 13.3333. Display only: never send this.
 */
export const amcPercentageForDisplay = (percentage: unknown): number =>
  Math.round(num(percentage) * 10_000) / 10_000
