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

const FINANCIAL_YEAR_ID = /^FY(\d{4})-(\d{4})$/

/**
 * Start year of an FY id such as "FY2026-2027". Only a well-formed id whose
 * second year is the first plus one parses; anything else ("abc", "FY",
 * "FY20-26", "FY2026-2028", empty or missing) is undefined.
 */
export const financialYearStart = (id: string | null | undefined): number | undefined => {
  const match = id ? FINANCIAL_YEAR_ID.exec(id) : null
  if (!match) return undefined
  const start = Number(match[1])
  return Number(match[2]) === start + 1 ? start : undefined
}

export interface ClientDateFilterParams {
  fy?: string | null
  startDate?: string | null
  endDate?: string | null
  /** "1" means every year (no FY and no dates) */
  allYears?: string | null
}

export interface ClientDateFilter {
  fy?: string
  startDate?: string
  endDate?: string
  allYears: boolean
}

/**
 * The Clients page date filter to start with, from its URL params. With no
 * date params it is the current financial year (unless allYears=1); an FY on
 * its own brings that FY's dates; explicit dates are kept. An fy that does not
 * parse counts as absent.
 */
export const initialClientDateFilter = (
  params: ClientDateFilterParams,
  today: Date = new Date(),
): ClientDateFilter => {
  const allYears = params.allYears === '1'
  const fyStart = financialYearStart(params.fy)
  let fy = fyStart === undefined ? undefined : getFinancialYearRange(fyStart).id
  let startDate = params.startDate || undefined
  let endDate = params.endDate || undefined

  if (!fy && !startDate && !endDate && !allYears) {
    // Default to the current financial year, like Purchases
    const current = getCurrentFinancialYearRange(today)
    fy = current.id
    startDate = current.startDate
    endDate = current.endDate
  } else if (fyStart !== undefined && !startDate && !endDate) {
    const range = getFinancialYearRange(fyStart)
    startDate = range.startDate
    endDate = range.endDate
  }

  return { fy, startDate, endDate, allYears }
}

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

export interface FinancialYearOption {
  /** e.g. "FY2026-2027" */
  id: string
  /** e.g. "FY 2026-2027" */
  label: string
  /** 1 April, local midnight (ISO string) */
  startDate: string
  /** The last millisecond of 31 March (ISO string): an order bought at 14:00 on 31 March is in the year */
  endDate: string
}

/** The financial years the pickers offer: FY 2000-2001 up to ten years after `now`. */
export const generateFinancialYears = (now: Date = new Date()): FinancialYearOption[] => {
  const options: FinancialYearOption[] = []
  for (let year = 2000; year <= now.getFullYear() + 10; year++) {
    const range = getFinancialYearRange(year)
    options.push({
      id: range.id,
      label: 'FY ' + year + '-' + (year + 1),
      startDate: range.startDate,
      endDate: range.endDate,
    })
  }
  return options
}
