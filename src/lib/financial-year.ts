// client/src/lib/financial-year.ts
// Indian financial year (1 April to 31 March) helpers. No imports: the node
// tests load this file directly.

export interface FinancialYearRange {
  /** Same ids as FinancialYearFilter, e.g. "FY2026-2027" */
  id: string
  /** 1 April, local midnight (ISO string) */
  startDate: string
  /** 31 March, 23:59:59.999 local (ISO string), like the Purchases page sends */
  endDate: string
}

export const getFinancialYearRange = (startYear: number): FinancialYearRange => ({
  id: `FY${startYear}-${startYear + 1}`,
  startDate: new Date(startYear, 3, 1).toISOString(),
  endDate: new Date(startYear + 1, 2, 31, 23, 59, 59, 999).toISOString(),
})

/** The financial year that contains "now". */
export const getCurrentFinancialYearRange = (now: Date = new Date()): FinancialYearRange =>
  getFinancialYearRange(now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1)

/** Start year of an FY id such as "FY2026-2027". */
export const financialYearStart = (id: string): number => parseInt(id.substring(2, 6), 10)

/**
 * The FY id when [startDate, endDate] is exactly one financial year (1 April to
 * 31 March, any time of day), otherwise undefined.
 */
export const financialYearIdOfRange = (startDate: string, endDate: string): string | undefined => {
  const start = new Date(startDate)
  const end = new Date(endDate)
  if (isNaN(start.getTime()) || isNaN(end.getTime())) return undefined
  const startsOnFirstApril = start.getMonth() === 3 && start.getDate() === 1
  const endsOnNextThirtyFirstMarch =
    end.getMonth() === 2 && end.getDate() === 31 && end.getFullYear() === start.getFullYear() + 1
  return startsOnFirstApril && endsOnNextThirtyFirstMarch
    ? getFinancialYearRange(start.getFullYear()).id
    : undefined
}
