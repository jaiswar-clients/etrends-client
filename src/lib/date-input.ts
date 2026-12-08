// client/src/lib/date-input.ts
/**
 * A real Date for a stored or typed value, or undefined when there is none.
 * Never falls back to "today": a date the user did not pick must stay empty.
 */
export const toOptionalDate = (value: unknown): Date | undefined => {
  if (!value) return undefined
  const date =
    value instanceof Date
      ? new Date(value.getTime())
      : new Date(value as string | number)
  return Number.isNaN(date.getTime()) ? undefined : date
}

/** Message when a NEW order has no purchase (PO) date; an existing order may keep it empty. */
export const purchasedDateError = (
  isNewOrder: boolean,
  value: unknown,
): string | null =>
  isNewOrder && !toOptionalDate(value)
    ? 'Order Purchased Date is required'
    : null
