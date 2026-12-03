import { boroughGeography } from './boroughAtlasRoute.ts';
import { NYC_SECTOR_NAMES, type NYCSectorCode } from './sectorNames.ts';
import { NYC_SOURCES } from './sources.ts';

const csvEndpoint = 'https://data.cityofnewyork.us/resource/ci93-uc8s.csv';
const boroughs = boroughGeography.map(({ name }) => "'" + name.toUpperCase() + "'").join(', ');

export function getCertifiedSupplierLookup(code: NYCSectorCode) {
  const sector = NYC_SECTOR_NAMES[code];
  const query = new URLSearchParams({
    $select: 'vendor_formal_name,id6_digit_naics_code,naics_sector,borough',
    $where: `naics_sector = '${sector.replace(/'/g, "''")}' AND upper(borough) IN (${boroughs})`,
    $order: 'vendor_formal_name',
    $limit: '50000',
  });
  return {
    title: 'Find potential competitors for City contracts',
    scope: 'The CSV lists firms in this sector with a recorded address in one of the five boroughs and certification through NYC’s M/WBE, EBE, or LBE programs.',
    limit: 'Use the names as leads for comparable suppliers or bidders. Verify each firm’s services, service area, and award history. If results are sparse or empty, search a service keyword or related NAICS code in the directory.',
    csv: { title: 'Matching certified firms (CSV)', url: csvEndpoint + '?' + query.toString() },
    directory: NYC_SOURCES.sbsDirectory,
  };
}
