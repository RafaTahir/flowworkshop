import { NYC_BDS_FLAGS, type BusinessDynamics } from './businessDynamics.ts';

export const businessDynamicsHeading = 'Employer openings and closings';
const counts = new Intl.NumberFormat('en-US');

/** Keep Census flags and actual zeroes distinct in the guide, HTML and downloads. */
export function businessDynamicsReading(data: BusinessDynamics) {
  function count(value: number | null, flag: keyof typeof NYC_BDS_FLAGS | null) {
    if (value !== null) return counts.format(value);
    return flag === null ? 'Unavailable' : NYC_BDS_FLAGS[flag];
  }
  const complete = data.totals.openings !== null && data.totals.closings !== null;
  const totals = {
    openings: data.totals.openings === null ? 'Incomplete' : counts.format(data.totals.openings),
    closings: data.totals.closings === null ? 'Incomplete' : counts.format(data.totals.closings),
  };
  const summary = data.status === 'outside scope' ? data.scope : complete
    ? `Across the five boroughs, ${totals.openings} employer locations opened and ${totals.closings} closed from ${data.period}.`
    : `Census published part of the five-borough picture for ${data.period}. Each total requires a count from every borough.`;
  const rows = data.status === 'outside scope' ? [] : data.rows.map(row => ({
    borough: row.borough.name,
    openings: count(row.openings, row.openingFlag),
    closings: count(row.closings, row.closingFlag),
  }));
  return { summary, rows, totals };
}
