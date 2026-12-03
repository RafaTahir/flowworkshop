import { NYC_SECTOR_NAMES, type NYCSectorCode } from './sectorNames.ts';
import { NYC_SOURCES } from './sources.ts';

// SBS Open Data snapshot updated November 10, 2026. Counts are distinct vendor accounts
// by the publisher's NAICS sector and recorded company borough.
const sectorAccounts: Record<NYCSectorCode, number> = {
  '11': 3, '21': 1, '22': 9, '23': 1524, '31-33': 239, '42': 168, '44-45': 217,
  '48-49': 121, '51': 168, '52': 64, '53': 147, '54': 2115, '55': 5, '56': 442,
  '61': 532, '62': 259, '71': 267, '72': 245, '81': 283, '92': 15,
};

// Detailed search examples resolved through the public SBS directory's NAICS selector.
const sectorExamples: Record<NYCSectorCode, readonly [code: string, name: string]> = {
  '11': ['111219', 'Other Vegetable (except Potato) and Melon Farming'],
  '21': ['212321', 'Construction Sand and Gravel Mining'],
  '22': ['221114', 'Solar Electric Power Generation'],
  '23': ['236220', 'Commercial and Institutional Building Construction'],
  '31-33': ['311999', 'All Other Miscellaneous Food Manufacturing'],
  '42': ['424410', 'General Line Grocery Merchant Wholesalers'],
  '44-45': ['445110', 'Supermarkets and Other Grocery Retailers (except Convenience Retailers)'],
  '48-49': ['492110', 'Couriers and Express Delivery Services'],
  '51': ['513210', 'Software Publishers'],
  '52': ['522320', 'Financial Transactions Processing, Reserve, and Clearinghouse Activities'],
  '53': ['531120', 'Lessors of Nonresidential Buildings (except Miniwarehouses)'],
  '54': ['541512', 'Computer Systems Design Services'],
  '55': ['551114', 'Corporate, Subsidiary, and Regional Managing Offices'],
  '56': ['561720', 'Janitorial Services'],
  '61': ['611691', 'Exam Preparation and Tutoring'],
  '62': ['621498', 'All Other Outpatient Care Centers'],
  '71': ['713940', 'Fitness and Recreational Sports Centers'],
  '72': ['722320', 'Caterers'],
  '81': ['812112', 'Beauty Salons'],
  '92': ['921190', 'Other General Government Support'],
};
const county = 'bronx,kings,manhattan,queens,staten-island';

export function getCertifiedSupplierLookup(code: NYCSectorCode) {
  const [exampleCode, exampleName] = sectorExamples[code];
  const directoryUrl = NYC_SOURCES.sbsDirectory.url;
  return {
    title: 'Find potential competitors for City contracts',
    coverage: `${sectorAccounts[code].toLocaleString('en-US')} certified vendor accounts in this sector had a listed NYC borough address in the November 10, 2026 SBS Open Data snapshot.`,
    scope: 'SBS lists firms certified through NYC’s M/WBE, EBE, or LBE programs. The figures use each firm’s recorded company borough.',
    instructions: `For a broader search, choose another detailed code under ${NYC_SECTOR_NAMES[code]} (NAICS ${code}) or enter a service keyword. Both links start with the five NYC counties selected.`,
    limit: 'Use the names as leads for comparable suppliers or bidders. Verify services and award history. If results are sparse or empty, try another code or keyword.',
    example: {
      code: exampleCode,
      title: `Example search · ${exampleName} · NAICS ${exampleCode}`,
      url: directoryUrl + '?' + new URLSearchParams({ naics: exampleCode, county }),
    },
    directory: { ...NYC_SOURCES.sbsDirectory, url: directoryUrl + '?' + new URLSearchParams({ county }) },
  };
}
