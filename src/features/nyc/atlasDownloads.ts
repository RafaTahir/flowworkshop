import { atlasBasePath, type AtlasBoroughId, type AtlasLayer } from './boroughAtlasRoute.ts';

const atlasFilename = 'flow-nyc-muslim-markets.txt';

export const atlasDownload = {
  path: `${atlasBasePath}/${atlasFilename}`,
  filename: atlasFilename,
  label: 'Download citywide brief',
} as const;

export function boroughNoteDownload(borough: AtlasBoroughId, layer: AtlasLayer) {
  const filename = `flow-nyc-${borough}-${layer}.txt`;
  return { path: `${atlasBasePath}/field-notes/${filename}`, filename };
}

export function atlasWorkbookFile(layer: AtlasLayer) {
  const filename = 'flow-nyc-boroughs-' + layer + '.xlsx';
  return { path: atlasBasePath + '/' + filename, filename };
}

export const atlasLayerLabels = {
  finance: 'Islamic finance programs',
  affiliation: 'Muslim affiliation',
  households: 'Household context',
  counseling: 'Financial counseling',
  schools: 'Halal school meals',
  restaurants: 'Restaurant establishments',
  population: 'Borough population',
} as const satisfies Record<AtlasLayer, string>;
