// client/src/lib/amc-breakdown.ts
// Import-free so `node --test` can load it (Node strips the types).

export type AmcBreakdownKind = 'order' | 'license' | 'customization' | 'additional_service'

export interface IAmcBreakdownRow {
  kind: AmcBreakdownKind
  label: string
  /** Cost the AMC is charged on. */
  cost: number
  /** Stored AMC percentage (0 when missing). */
  percentage: number
  /** Stored AMC amount (0 when missing). */
  amount: number
  /** Licence rows only: number of licences. */
  quantity?: number
  /** Licence rows only: price of one licence. */
  unitCost?: number
}

export interface IAmcBreakdown {
  rows: IAmcBreakdownRow[]
  totalCost: number
  totalAmc: number
}

interface IAmcRateLike {
  percentage?: unknown
  amount?: unknown
}

/** The parts of an order the breakdown reads; extra fields are ignored. */
export interface IAmcBreakdownOrder {
  base_cost?: unknown
  amc_rate?: IAmcRateLike | null
  licenses?: ({ total_license?: unknown; rate?: { amount?: unknown } | null; amc_rate?: IAmcRateLike | null } | null | undefined)[] | null
  customizations?: ({ title?: string | null; cost?: unknown; amc_rate?: IAmcRateLike | null } | null | undefined)[] | null
  additional_services?: ({ name?: string | null; cost?: unknown; amc_rate?: IAmcRateLike | null } | null | undefined)[] | null
}

const num = (value: unknown): number => Number(value) || 0

const rateOf = (rate: IAmcRateLike | null | undefined) => ({
  percentage: num(rate?.percentage),
  amount: num(rate?.amount),
})

/**
 * Every AMC-bearing part of an order: the base order, then each licence,
 * customization and additional service (0% ones included), with totals.
 */
export const buildAmcBreakdown = (order: IAmcBreakdownOrder): IAmcBreakdown => {
  const rows: IAmcBreakdownRow[] = [
    { kind: 'order', label: 'Order (base)', cost: num(order.base_cost), ...rateOf(order.amc_rate) },
  ]

  for (const license of order.licenses ?? []) {
    if (!license) continue
    const quantity = num(license.total_license)
    const unitCost = num(license.rate?.amount)
    rows.push({
      kind: 'license',
      label: 'Licence',
      cost: unitCost * quantity,
      ...rateOf(license.amc_rate),
      quantity,
      unitCost,
    })
  }

  for (const customization of order.customizations ?? []) {
    if (!customization) continue
    rows.push({
      kind: 'customization',
      label: customization.title || 'Customization',
      cost: num(customization.cost),
      ...rateOf(customization.amc_rate),
    })
  }

  for (const service of order.additional_services ?? []) {
    if (!service) continue
    rows.push({
      kind: 'additional_service',
      label: service.name || 'Additional service',
      cost: num(service.cost),
      ...rateOf(service.amc_rate),
    })
  }

  return {
    rows,
    totalCost: rows.reduce((sum, row) => sum + row.cost, 0),
    totalAmc: rows.reduce((sum, row) => sum + row.amount, 0),
  }
}
