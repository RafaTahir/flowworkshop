import { boroughGeography, type AtlasBoroughId } from '../nyc/boroughAtlasRoute.ts';

const pilotBase = '/nyc/investing/pilot';

export function screeningPilotPath(borough?: AtlasBoroughId) {
  return borough ? pilotBase + '/' + borough : pilotBase;
}

export function readPilotBorough(path: string) {
  return boroughGeography.find(row => screeningPilotPath(row.id) === path)?.id;
}

export function collectionLocation(borough?: AtlasBoroughId) {
  return 'Collection location · ' + (boroughGeography.find(row => row.id === borough)?.name ?? 'Borough unspecified');
}

export function screeningTallyFilename(borough?: AtlasBoroughId) {
  return 'flow-nyc-' + (borough ? borough + '-' : '') + 'screening-test.txt';
}

export function screeningTallyFile(borough?: AtlasBoroughId) {
  const download = screeningTallyFilename(borough).replace(/\.txt$/, '.xlsx');
  return { download, url: pilotBase + '/' + download };
}
