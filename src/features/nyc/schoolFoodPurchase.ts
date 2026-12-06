import { NYC_SOURCES } from './sources.ts';

export const schoolFoodExample = {
  title: 'How would halal chicken reach school kitchens?',
  period: 'June 25, 2026 · NYC school food contract extension request',
  reading: 'The school food office requested an extension with Golden Platter Foods for halal chicken. Under the proposal, the supplier would sell to contracted food distributors, who would deliver to school kitchens serving breakfast and lunch.',
  action: 'Check the current bid specifications to see who orders the product, who delivers it and which certification the buyer requires. Use award and payment records to verify subsequent purchases.',
  source: NYC_SOURCES.mealBuy,
} as const;

export const schoolMealRequests = {
  title: 'How many halal meals did schools request?',
  reading: 'The Council’s school-meals workbook records 39,426,798 school-year lunches through December 31, 2025. It combines lunch types and gives no separate count for halal meals.',
  action: 'For a halal request count, check the Department of Education report due to the City Council by April 1, 2027. The FY 2027 budget calls for halal meals requested where applicable. Confirm quantities and prices separately with the distributor before quoting.',
  report: {
    title: 'NYC Council · FY 2026 school meals workbook (XLSX)',
    url: 'https://council.nyc.gov/budget/wp-content/uploads/sites/54/2026/07/Department-of-Education-School-Meals.xlsx',
  },
  source: {
    title: 'NYC FY 2027 budget · School meals reporting requirement (p. E-33)',
    url: 'https://www.nyc.gov/assets/omb/downloads/pdf/adopt26/adopt26-expreso.pdf#page=36',
  },
} as const;
