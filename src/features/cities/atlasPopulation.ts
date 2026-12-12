import type { ReleasedCityId } from '../../data/cityReleases.ts';

export const populationYears = [1990, 2000, 2010, 2020, 2025, 2030, 2040, 2050] as const;
export type AtlasPopulationYear = typeof populationYears[number];

type Series<Years extends readonly number[]> = { readonly [Index in keyof Years]: number };
type CitySeries = Series<typeof populationYears>;

export type AtlasPopulationRecord = {
  sourceId: number;
  sourceCity: string;
  sourceIso3: string;
  sourceRow: number;
  population: CitySeries;
  density: CitySeries;
};

const source = {
  publisher: 'United Nations DESA Population Division',
  publication: 'World Urbanization Prospects: The 2025 Revision',
  publishedOn: '2025-11-18',
  url: 'https://population.un.org/wup/downloads/?tab=Cities',
  methodologyUrl: 'https://population.un.org/wup/assets/Publications/undesa_pd_2025_wup2025_methodological_report.pdf#page=30',
  boundary: 'UN Degree of Urbanization urban centres use contiguous 1 km population-grid cells and can extend across local administrative boundaries. Their extent can change over time.',
  estimateThrough: 2025,
  license: 'CC BY 3.0 IGO',
  licenseUrl: 'https://creativecommons.org/licenses/by/3.0/igo/',
} as const;

export const atlasPopulationSource = {
  ...source,
  title: 'UN World Urbanization Prospects 2025 · City population (F21)',
  workbook: 'WUP2025-F21-DEGURBA-Cities_Pop.xlsx',
  dataUrl: 'https://population.un.org/wup/assets/Download/Cities/WUP2025-F21-DEGURBA-Cities_Pop.xlsx',
  unit: 'people',
  adaptation: 'Selected 24 city series and eight mid-year dates. Population converted from thousands to people.',
  sha256: '3a96030d87aec6c1c50f658d5321067d6345e1ab936c5d2854524f972caa75c0',
} as const;

export const atlasDensitySource = {
  ...source,
  title: 'UN World Urbanization Prospects 2025 · City population density (F34)',
  workbook: 'WUP2025-F34-DEGURBA-Cities_Pop_density.xlsx',
  dataUrl: 'https://population.un.org/wup/assets/Download/Cities/WUP2025-F34-DEGURBA-Cities_Pop_density.xlsx',
  unit: 'people per km² of land',
  adaptation: 'Selected 24 city series and eight mid-year dates. Density uses the published persons per square kilometre of land.',
  sha256: 'aff1240a0db72de6adabb5fb8a734df2d9be3159f94886c18ff61d5eaea1f0b0',
} as const;

// The two UN workbooks share city codes, geography and Data-sheet row numbering.
// Recheck the snapshot by passing the original F21 and F34 files to scripts/audit-atlas-population.mjs.
export const atlasPopulationByCity = {
  'new-york': {
    sourceId: 8354, sourceCity: 'New York City', sourceIso3: 'USA', sourceRow: 16007,
    population: [12013284, 13044483, 13438372, 14048071, 13920148, 13833498, 13589671, 13224531],
    density: [4879.48, 5089.54, 5117.43, 5204.92, 5172.85, 5144.48, 5072.67, 5001.71],
  },
  'san-francisco': {
    sourceId: 1233, sourceCity: 'San Francisco', sourceIso3: 'USA', sourceRow: 16081,
    population: [2643725, 2836968, 2963104, 3122361, 3163486, 3219679, 3265085, 3290101],
    density: [3077.68, 3238.55, 3344.36, 3477.02, 3457.36, 3473.22, 3510.84, 3511.31],
  },
  'toronto': {
    sourceId: 2925, sourceCity: 'Toronto', sourceIso3: 'CAN', sourceRow: 1792,
    population: [3103487, 3793456, 4657336, 5243724, 5494431, 5722033, 5984020, 6168899],
    density: [3021.9, 3348.15, 3638.54, 3948.59, 4040.02, 4066.83, 4161.35, 4236.88],
  },
  'mexico-city': {
    sourceId: 5439, sourceCity: 'Ciudad de México (Mexico City)', sourceIso3: 'MEX', sourceRow: 11157,
    population: [15602020, 17598162, 18329145, 17610488, 17734212, 17829110, 17882165, 17678777],
    density: [8558.43, 9199.25, 8998.11, 8405.96, 8456.94, 8486.01, 8454.92, 8350.86],
  },
  'sao-paulo': {
    sourceId: 7303, sourceCity: 'São Paulo', sourceIso3: 'BRA', sourceRow: 1472,
    population: [15262744, 16702008, 18150750, 18801950, 18949790, 18988842, 18787046, 18217300],
    density: [8049.97, 8622.62, 9171.68, 9330.99, 9270.93, 9173.35, 9075.87, 8804.88],
  },
  'london': {
    sourceId: 5938, sourceCity: 'London', sourceIso3: 'GBR', sourceRow: 15518,
    population: [7140652, 7654553, 8597262, 9991400, 10416420, 10766831, 11387886, 11868905],
    density: [4553.99, 4829.37, 5376.65, 6122.18, 6328.32, 6497.79, 6586.4, 6664.18],
  },
  'paris': {
    sourceId: 2994, sourceCity: 'Paris', sourceIso3: 'FRA', sourceRow: 6265,
    population: [8058139, 8385156, 9032030, 9346461, 9381921, 9375275, 9370756, 9326092],
    density: [6198.57, 6396, 6631.45, 6772.8, 6793.57, 6788.76, 6780.58, 6748.26],
  },
  'berlin': {
    sourceId: 5576, sourceCity: 'Berlin', sourceIso3: 'DEU', sourceRow: 6329,
    population: [3328089, 3328134, 3284026, 3540373, 3560908, 3504166, 3426866, 3353525],
    density: [5120.14, 4872.82, 4886.94, 5160.89, 5190.83, 5123.05, 5039.51, 4931.65],
  },
  'lagos': {
    sourceId: 1265, sourceCity: 'Lagos', sourceIso3: 'NGA', sourceRow: 12301,
    population: [5762980, 7908961, 10133104, 12012080, 12791699, 13616401, 15021582, 16180326],
    density: [7150.1, 9069.91, 9195.19, 10257.97, 10391.31, 10755.45, 11466.86, 11532.66],
  },
  'nairobi': {
    sourceId: 2033, sourceCity: 'Nairobi', sourceIso3: 'KEN', sourceRow: 10817,
    population: [1466812, 2580212, 3779200, 5592420, 6134334, 6686404, 7686583, 8514575],
    density: [5164.83, 6825.96, 8628.31, 10299.12, 9614.94, 9676.42, 9536.7, 9534.8],
  },
  'cape-town': {
    sourceId: 413, sourceCity: 'Cape Town', sourceIso3: 'ZAF', sourceRow: 14247,
    population: [1821959, 2427022, 3072960, 4076992, 4508921, 4892959, 5558275, 6127476],
    density: [3843.8, 4065.36, 4877.71, 5986.77, 6306.18, 6489.34, 7080.61, 7472.53],
  },
  'dubai': {
    sourceId: 865, sourceCity: 'Dubai', sourceIso3: 'ARE', sourceRow: 15410,
    population: [566759, 1297363, 2318198, 4423206, 5283789, 5648030, 6216896, 6851740],
    density: [2686.06, 3211.29, 3528.46, 5265.72, 5851.37, 5914.17, 6350.25, 6639.28],
  },
  'mumbai': {
    sourceId: 7945, sourceCity: 'Mumbai', sourceIso3: 'IND', sourceRow: 8403,
    population: [12791412, 15952862, 17674045, 19327767, 20203056, 21114847, 22373022, 23059150],
    density: [20866.9, 23774.76, 24858.01, 26695.81, 27301.43, 27001.08, 27217.79, 27353.68],
  },
  'bangkok': {
    sourceId: 2286, sourceCity: 'Krung Thep Maha Nakhon (Bangkok)', sourceIso3: 'THA', sourceRow: 14879,
    population: [6342886, 8377066, 12986747, 17250109, 18180280, 18973005, 20036862, 20462207],
    density: [5276.94, 4825.5, 5408.89, 6634.66, 6832.12, 7001.11, 7097.72, 7029.27],
  },
  'kuala-lumpur': {
    sourceId: 1629, sourceCity: 'Kuala Lumpur', sourceIso3: 'MYS', sourceRow: 11020,
    population: [2154831, 4143915, 5655509, 7863028, 8443731, 9052302, 9984498, 10627280],
    density: [3299.89, 3946.59, 4796.87, 6048.48, 6277.87, 6374.86, 6787.56, 7185.45],
  },
  'singapore': {
    sourceId: 165, sourceCity: 'Singapore', sourceIso3: 'SGP', sourceRow: 14137,
    population: [2690060, 3539148, 4386713, 4763608, 4963998, 5091752, 5225230, 5125633],
    density: [7958.76, 10140.83, 12151.56, 13086.84, 13525.88, 13687.51, 13572.03, 13313.33],
  },
  'jakarta': {
    sourceId: 5590, sourceCity: 'Jakarta', sourceIso3: 'IDN', sourceRow: 9580,
    population: [19744195, 25591966, 32595795, 39069168, 41913860, 44639909, 49018960, 51784216],
    density: [5975.85, 6454.47, 7470.96, 8364.2, 8583.63, 8710.23, 8800.53, 8836.9],
  },
  'manila': {
    sourceId: 2369, sourceCity: 'Manila', sourceIso3: 'PHL', sourceRow: 13357,
    population: [13905472, 17799064, 21072115, 24013676, 24735305, 25527969, 26667637, 27119826],
    density: [7751.1, 8674.01, 9436.68, 10119.54, 10145.74, 10118.1, 10213.57, 10161.04],
  },
  'ho-chi-minh-city': {
    sourceId: 5435, sourceCity: 'Ho Chi Minh City', sourceIso3: 'VNM', sourceRow: 16423,
    population: [3806029, 6006090, 9300611, 13096660, 14052713, 14858040, 16246697, 17201445],
    density: [5249.7, 6198.24, 7294.6, 8970.32, 9089.72, 9217.15, 9489.89, 9609.75],
  },
  'shanghai': {
    sourceId: 11738, sourceCity: 'Shanghai', sourceIso3: 'CHN', sourceRow: 3438,
    population: [7783199, 14034558, 20525275, 27654481, 29558908, 31297216, 33759030, 34912186],
    density: [6443.05, 7113.31, 7822.13, 9387.13, 9443.74, 9588.61, 9782.39, 9989.18],
  },
  'seoul': {
    sourceId: 332, sourceCity: 'Seoul', sourceIso3: 'KOR', sourceRow: 13580,
    population: [16913185, 18962544, 20547751, 22235497, 22490482, 22626893, 22289491, 21225404],
    density: [12463.66, 10581.78, 9687.77, 9808.34, 9973.61, 10007.47, 9858.24, 9395.93],
  },
  'tokyo': {
    sourceId: 6030, sourceCity: 'Tōkyō (Tokyo)', sourceIso3: 'JPN', sourceRow: 10647,
    population: [28588983, 30302560, 32558339, 33698874, 33412512, 33044211, 31885167, 30657618],
    density: [6016.2, 6155.3, 6395.27, 6552.38, 6490.39, 6420.09, 6260.59, 6085.28],
  },
  'sydney': {
    sourceId: 2139, sourceCity: 'Sydney', sourceIso3: 'AUS', sourceRow: 589,
    population: [2715328, 2858429, 3321179, 4067000, 4150917, 4272146, 4402339, 4554766],
    density: [2441.84, 2509.6, 2684.87, 3121.26, 3151.8, 3190.55, 3229.89, 3267.41],
  },
  'auckland': {
    sourceId: 1005, sourceCity: 'Auckland', sourceIso3: 'NZL', sourceRow: 11748,
    population: [436768, 655954, 816832, 1085078, 1123094, 1163465, 1216686, 1253383],
    density: [1726.36, 1901.32, 2201.7, 2712.7, 2786.83, 2810.3, 2889.99, 2963.08],
  },
} satisfies Record<ReleasedCityId, AtlasPopulationRecord>;
