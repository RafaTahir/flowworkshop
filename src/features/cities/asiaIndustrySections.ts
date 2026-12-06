// Short editorial labels retain the official section codes. Check the linked
// classification for activity definitions before carrying a code into a dataset.
const sharedSections = [
  { code: 'B', name: 'Mining and quarrying' },
  { code: 'C', name: 'Manufacturing' },
  { code: 'D', name: 'Electricity, gas, steam and air conditioning' },
  { code: 'E', name: 'Water, sewerage, waste and remediation' },
  { code: 'F', name: 'Construction' },
  { code: 'G', name: 'Wholesale and retail trade' },
  { code: 'H', name: 'Transportation and storage' },
  { code: 'I', name: 'Accommodation and food services' },
  { code: 'J', name: 'Publishing, broadcasting and content production' },
  { code: 'K', name: 'Telecommunications, computing and information services' },
  { code: 'L', name: 'Finance and insurance' },
  { code: 'M', name: 'Real estate' },
  { code: 'N', name: 'Professional, scientific and technical services' },
  { code: 'O', name: 'Administrative and support services' },
  { code: 'P', name: 'Public administration and defence' },
  { code: 'Q', name: 'Education' },
  { code: 'R', name: 'Health and social services' },
  { code: 'S', name: 'Arts, sports and recreation' },
  { code: 'T', name: 'Other services' },
  { code: 'U', name: 'Households employing domestic workers' },
  { code: 'V', name: 'Extraterritorial organisations' },
] as const;

export const singaporeIndustrySections = [
  { code: 'A', name: 'Agriculture and fishing' },
  ...sharedSections,
];

const malaysianNames: Readonly<Record<string, string>> = {
  G: 'Wholesale, retail and motor vehicle repair',
  L: 'Finance, insurance and takaful',
  P: 'Public administration, defence and compulsory social security',
  U: 'Household employers and production for own use',
};

export const malaysianIndustrySections = [
  { code: 'A', name: 'Agriculture, forestry and fishing' },
  ...sharedSections.map(({ code, name }) => ({ code, name: malaysianNames[code] ?? name })),
];
