// Payment-term maths shared by the order, licence and customization forms.
// No imports: the node tests load this file directly.

/** One payment term as the forms edit it. status is a PAYMENT_STATUS_ENUM value. */
export interface TermInput {
  name: string
  percentage_from_base_cost: number
  calculated_amount: number
  status: string
  invoice_number?: string
  invoice_date?: Date
  invoice_document?: string
  payment_receive_date?: Date
}

const num = (value: unknown): number => Number(value) || 0

/** Amount of a term that is `percentage` % of `base`. */
export const amountFromPercentage = (base: unknown, percentage: unknown): number =>
  (num(base) * num(percentage)) / 100

/**
 * Percentage (2 decimals) that `amount` is of `base`. 0 when there is no base:
 * an order with no cost yet must not show Infinity % or NaN %.
 */
export const percentageFromAmount = (amount: unknown, base: unknown): number => {
  const total = num(base)
  if (!total) return 0
  return parseFloat(((num(amount) / total) * 100).toFixed(2))
}

/**
 * Percentage that `amount` is of `base`, NOT rounded. 0 when there is no base.
 * For values the server turns back into an amount (AMC rate), where rounding to
 * 2 decimals would shift the amount.
 */
export const exactPercentage = (amount: unknown, base: unknown): number => {
  const total = num(base)
  return total > 0 ? (num(amount) / total) * 100 : 0
}

/**
 * True when percentages add up to 100, to within a hundredth of a percent.
 * Measured to 2 decimals so float noise (33.33 x 3 = 99.99 + 0.000000000000005) does not trip it.
 */
export const totalIsHundred = (totalPct: number): boolean =>
  Math.round(Math.abs(totalPct - 100) * 100) / 100 <= 0.01

/** Base the terms of an ORDER split: base cost plus training and implementation cost. */
export const orderTermsBase = (baseCost: unknown, trainingCost: unknown): number =>
  num(baseCost) + num(trainingCost)

/** What is left of 100 % after `terms` (never negative, 2 decimals). */
export const remainingPercentage = (
  terms: Array<{ percentage_from_base_cost?: unknown }>,
): number => {
  const used = terms.reduce((sum, term) => sum + num(term.percentage_from_base_cost), 0)
  return Math.max(0, parseFloat((100 - used).toFixed(2)))
}

export interface TermFormat {
  currency: (amount: number) => string
  status: (status: string) => string
}

const defaultFormat: TermFormat = {
  currency: (amount) => String(amount),
  status: (status) => status,
}

const toDate = (value: unknown): Date | undefined => {
  if (!value) return undefined
  const date = new Date(value as string)
  return Number.isNaN(date.getTime()) ? undefined : date
}

/**
 * Form defaults: the item's saved terms, or (for items saved before payment
 * terms existed) one 100% term built from its single invoice / status fields.
 */
export const termsFromItem = (
  item:
    | {
        payment_terms?: Array<Partial<TermInput>>
        payment_status?: string
        invoice_number?: string
        invoice_date?: Date | string
        invoice_document?: string
        payment_receive_date?: Date | string
      }
    | undefined,
  baseAmount: number,
): TermInput[] => {
  if (item?.payment_terms?.length) {
    return item.payment_terms.map((term) => ({
      name: term.name || '',
      percentage_from_base_cost: num(term.percentage_from_base_cost),
      calculated_amount: num(term.calculated_amount),
      status: term.status || 'to_be_created',
      invoice_number: term.invoice_number || '',
      invoice_date: toDate(term.invoice_date),
      invoice_document: term.invoice_document || '',
      payment_receive_date: toDate(term.payment_receive_date),
    }))
  }
  return [
    {
      name: 'Full Payment',
      percentage_from_base_cost: 100,
      calculated_amount: baseAmount,
      status: item?.payment_status || 'to_be_created',
      invoice_number: item?.invoice_number || '',
      invoice_date: toDate(item?.invoice_date),
      invoice_document: item?.invoice_document || '',
      payment_receive_date: toDate(item?.payment_receive_date),
    },
  ]
}

/** An error message for the user, or null when the terms can be saved. */
export const validateTerms = (
  terms: TermInput[] | undefined,
  baseAmount?: number,
  format: TermFormat = defaultFormat,
): string | null => {
  if (!terms?.length) return 'Add at least one payment term'
  for (const [index, term] of terms.entries()) {
    const percentage = Number(term.percentage_from_base_cost)
    if (!Number.isFinite(percentage) || percentage <= 0 || percentage > 100) {
      return (term.name || 'Term ' + (index + 1)) + ': percentage must be more than 0 and at most 100'
    }
  }
  const totalPercentage = terms.reduce((sum, term) => sum + num(term.percentage_from_base_cost), 0)
  if (!totalIsHundred(totalPercentage)) {
    return 'Payment terms must add up to 100% (currently ' + totalPercentage.toFixed(2) + '%)'
  }
  if (baseAmount !== undefined && baseAmount > 0) {
    const totalAmount = terms.reduce((sum, term) => sum + num(term.calculated_amount), 0)
    if (Math.abs(totalAmount - baseAmount) > 1) {
      return (
        'Payment term amounts add up to ' + format.currency(totalAmount) +
        ', not the total cost ' + format.currency(baseAmount)
      )
    }
  }
  for (const [index, term] of terms.entries()) {
    const label = term.name || 'Term ' + (index + 1)
    const invoiced = term.status === 'invoice' || term.status === 'paid'
    if (invoiced && (!term.invoice_number || !term.invoice_date)) {
      return label + ': Invoice Number and Invoice Date are required for ' + format.status(term.status)
    }
    if (term.status === 'paid' && !term.payment_receive_date) {
      return label + ': Payment Receive Date is required when Paid'
    }
  }
  return null
}

/** Clean numbers before sending the terms to the API. */
export const normalizeTermsForApi = (terms: TermInput[], baseAmount: number): TermInput[] =>
  terms.map((term) => {
    const percentage = num(term.percentage_from_base_cost)
    return {
      ...term,
      name: term.name || '',
      percentage_from_base_cost: percentage,
      calculated_amount: num(term.calculated_amount) || amountFromPercentage(baseAmount, percentage),
      invoice_number: term.invoice_number || undefined,
      invoice_document: term.invoice_document || undefined,
    }
  })
