// client/src/lib/order-licenses.ts
export interface ILicenseProduct {
  does_have_license?: boolean
  default_number_of_licenses?: number
}

/**
 * Value for "Auditor Licenses with Base Price" after the product selection
 * changed, or null to leave the field alone.
 * - Never on an existing order: its stored count is data, not a default.
 * - On a new order only while the field is untouched: empty, or still the
 *   number filled in last time.
 */
export const baseLicensesToAutoFill = (args: {
  isExistingOrder: boolean
  current: unknown
  lastAutoFilled: number | null
  selected: ILicenseProduct[]
}): number | null => {
  if (args.isExistingOrder) return null
  const product = args.selected.find((p) => p.does_have_license)
  if (!product) return null
  const current = Number(args.current) || 0
  if (current !== 0 && current !== args.lastAutoFilled) return null
  return Number(product.default_number_of_licenses) || 0
}
