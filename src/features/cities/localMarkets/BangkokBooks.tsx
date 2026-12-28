import { useState } from 'react';
import { bands, fairs, file, source, years } from './bangkokBooks.ts';
import { localNumber } from './data.ts';

const choices = [
  ['shares', 'Spend bands', 'Share of 2026 survey responses by amount spent on new books'],
  ['sales', 'Sales', 'On-site book sales in millions of Thai baht'],
  ['visits', 'Attendance', 'Visits in millions, rounded by the organiser'],
] as const;
type Measure = typeof choices[number][0];
const format = (value: number, key: Measure) => key === 'shares' ? value + '%' :
  localNumber(key === 'visits' ? value / 1_000_000 : value);

export default function BangkokBooks() {
  const [view, select] = useState(0);
  const [key, , caption] = choices[view];
  const survey = key === 'shares';
  const labels = survey ? bands : years;
  const values = fairs.map(fair => fair[key]);
  const top = Math.max(...values.flat());
  return <div className="mu-books">
    <p>Queen Sirikit National Convention Center · Khlong Toei</p>
    <div className="mu-tabs" role="group" aria-label="Compare Bangkok book events">
      {choices.map(([id, label], i) => <button key={id} type="button" aria-pressed={view === i}
        onClick={() => select(i)}>{label}</button>)}
    </div>
    <p aria-live="polite">{survey ?
      '฿500–1,000 was the most common answer at both events.' :
      'Sales and visits cover each full event. Lengths vary, including 12 days for the 2026 fair and 10 for the expo.'}</p>
    <table>
      <caption>{caption}</caption>
      <thead><tr><th scope="col">{survey ? 'THB' : 'Year'}</th>
        {fairs.map(fair => <th scope="col" key={fair.label}>{fair.label}</th>)}
      </tr></thead>
      <tbody>{labels.map((label, i) => <tr key={label}>
        <th scope="row">{label}</th>
        {values.map((counts, j) => <td key={j}>{format(counts[i], key)}
          <span className="mu-track" aria-hidden><i style={{ width: counts[i] * 100 / top + '%' }}/></span>
        </td>)}
      </tr>)}</tbody>
    </table>
    <p>{survey ?
      'Visitors opted into a QR survey. In a separate question, 7% at the fair and 9% at the expo said they had yet to buy anything. The lowest band may include zero. Rounding affects totals.' :
      'Repeat visits can count. Sales are shown in each year’s prices. These totals cannot show spending per buyer.'}</p>
    <small>These figures describe two events at one venue. They cannot establish district spending.</small>
    <div className="mu-publications">
      {fairs.map(fair => <a href={file(survey ? fair.survey : fair.report)} key={fair.label}>
        <strong>{fair.name}</strong>
        <span>{fair.period}</span>
        <span>{survey ? localNumber(fair.participants) + ' responses · PDF pp. ' + fair.pdfPage + '–' + (fair.pdfPage + 1)
          : 'Event totals · PDF pp. 4–5'}</span>
      </a>)}
    </div>
    <a href={source}>PUBAT · 2026 publications (Thai)</a>
  </div>;
}
