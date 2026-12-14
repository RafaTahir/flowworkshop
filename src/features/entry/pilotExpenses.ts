import { screeningTestPrice } from '../cities/marketSignals/newYorkInvesting.ts';

export const expenseFields = [
  { key: 'price', label: 'Monthly price (USD)', hint: 'Proposed price per subscription. Replace it with the price you want to test.' },
  { key: 'subscribers', label: 'Paying subscribers', hint: 'Enter a whole count. Assume one full payment per subscriber this month.' },
  { key: 'fees', label: 'Payment or store fees (USD)', hint: 'Total processing and app store fees for those payments. Count each fee once.' },
  { key: 'data', label: 'Market data (USD)', hint: 'Monthly data licenses and any usage charges for this pilot.' },
  { key: 'infrastructure', label: 'Infrastructure (USD)', hint: 'Monthly hosting, storage and other infrastructure for this pilot.' },
  { key: 'acquisition', label: 'Acquisition spend (USD)', hint: 'Total customer acquisition expense for the same month.' },
] as const;

export type ExpenseKey = typeof expenseFields[number]['key'];
export type PilotExpenses = Partial<Record<ExpenseKey, number>>;
export const initialPilotExpenses: Readonly<PilotExpenses> = Object.freeze({ price: screeningTestPrice });

// Keep the largest calculated amount within Excel's 15 significant digits, including cents.
export const expenseCaps = { input: 1_000_000_000, billingCents: 999_999_999_999_999 } as const;

export function expenseLimits(key: ExpenseKey) {
  return { min: key === 'price' ? '0.01' : '0', max: String(expenseCaps.input), step: key === 'subscribers' ? '1' : '0.01' };
}

export function estimateExpenses(inputs: PilotExpenses) {
  const empty = { billings: null, expenses: null, remaining: null };
  const invalid = { status: 'invalid', ...empty } as const;
  let complete = true;
  let expenses = 0;
  for (const { key } of expenseFields) {
    const value = inputs[key];
    if (value == null) {
      complete = false;
      continue;
    }
    if (!Number.isFinite(value) || value < 0 || value > expenseCaps.input) return invalid;
    if (key === 'subscribers') {
      if (!Number.isInteger(value)) return invalid;
    } else {
      const cents = Math.round(value * 100);
      if (cents / 100 !== value || (key === 'price' && cents === 0)) return invalid;
      if (key !== 'price') expenses += cents;
    }
  }
  const { price, subscribers } = inputs;
  const billings = price == null || subscribers == null ? null : Math.round(price * 100) * subscribers;
  if (billings != null && billings > expenseCaps.billingCents) return invalid;
  if (!complete || billings == null) return { status: 'incomplete', ...empty } as const;
  return { status: 'ready', billings: billings / 100, expenses: expenses / 100, remaining: (billings - expenses) / 100 } as const;
}
