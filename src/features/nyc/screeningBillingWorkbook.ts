import { cityHubPath } from '../../data/cityReleases.ts';
import { buildSelectionWorkbook } from '../../lib/selectionWorkbook.ts';
import { businessAnchor, cityReportOrigin } from '../cities/cityReportSections.ts';
import { screeningBillingSheet } from './screeningBillingSheet.ts';

export async function screeningBillingWorkbook(price: number): Promise<Uint8Array> {
  return buildSelectionWorkbook({
    title: 'Flow  /  New York  /  Shariah stock screening',
    subtitle: 'U.S. subscription prices and your monthly test',
    customizeUrl: cityReportOrigin + cityHubPath('new-york') + '#' + businessAnchor('finance') + '-costs',
    sheets: [screeningBillingSheet(price)],
  });
}
