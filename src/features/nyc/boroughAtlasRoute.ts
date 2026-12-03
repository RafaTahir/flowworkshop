export const boroughGeography = [
  { id: 'bronx', fips: '36005', name: 'Bronx', county: 'Bronx County' },
  { id: 'brooklyn', fips: '36047', name: 'Brooklyn', county: 'Kings County' },
  { id: 'manhattan', fips: '36061', name: 'Manhattan', county: 'New York County' },
  { id: 'queens', fips: '36081', name: 'Queens', county: 'Queens County' },
  { id: 'staten-island', fips: '36085', name: 'Staten Island', county: 'Richmond County' },
] as const;

export const atlasLayers = ['finance', 'affiliation', 'households', 'counseling', 'schools', 'restaurants', 'population'] as const;
export type AtlasBoroughId = typeof boroughGeography[number]['id'];
export type AtlasLayer = typeof atlasLayers[number];
export type AtlasSelection = { borough: AtlasBoroughId; layer: AtlasLayer };
export const defaultAtlasSelection: AtlasSelection = { borough: 'manhattan', layer: 'finance' };
export const atlasBasePath = '/nyc/muslim-markets';

export function readAtlasSelection(params: URLSearchParams): AtlasSelection {
  return {
    borough: boroughGeography.find(row => row.id === params.get('borough'))?.id ?? defaultAtlasSelection.borough,
    layer: atlasLayers.find(layer => layer === params.get('layer')) ?? defaultAtlasSelection.layer,
  };
}

export function atlasPath({ borough, layer }: AtlasSelection) {
  const params = new URLSearchParams();
  if (borough !== defaultAtlasSelection.borough) params.set('borough', borough);
  if (layer !== defaultAtlasSelection.layer) params.set('layer', layer);
  const query = params.toString();
  return query ? atlasBasePath + '?' + query : atlasBasePath;
}
