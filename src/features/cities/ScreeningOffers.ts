import { createContext, createElement as el, type ReactNode } from 'react';
import { screeningBillingPlans } from '../nyc/screeningBilling.ts';

export const InteractivePrices = createContext<ReactNode>(null);
const dollars = (value: number) => '$' + value.toFixed(2);

function quote(amount: number, reference?: number) {
  const published = el('span', null, dollars(amount));
  if (reference === undefined) return el('td', null, published);
  const gap = Math.round(amount * 100) - Math.round(reference * 100);
  return el('td', null, published,
    el('small', { className: gap < 0 ? 'below' : undefined }, gap === 0 ? 'Same' :
      (gap > 0 ? '+' : '−') + dollars(Math.abs(gap) / 100)));
}

// Keep the source table and checkout caveat available in the pre-rendered guide.
export function ScreeningOffers({ price, total }: { price?: number; total?: number }) {
  return el('div', null,
    el('table', null,
      el('caption', null, 'Published offers in USD', price && ' · Gaps from $' + price + ' a month and $' + total + ' a year'),
      el('thead', null, el('tr', null,
        el('th', { scope: 'col' }, 'Plan and source'), el('th', { scope: 'col' }, 'Monthly'), el('th', { scope: 'col' }, 'Yearly'))),
      el('tbody', null, screeningBillingPlans.map(plan => el('tr', { key: plan.name },
        el('th', { scope: 'row' }, el('a', { href: plan.source.url }, plan.name)),
        quote(plan.monthly, price), quote(plan.annual, total)))),
    ),
    el('p', { className: 'city-hub-note' }, 'Penny’s app description matches its website. Apple’s purchase list shows different prices. Check your renewal price at checkout.'),
  );
}
