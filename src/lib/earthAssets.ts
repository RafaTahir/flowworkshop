// Revision changes travel with the corresponding static files. HTML and
// unversioned URLs must remain revalidatable when a deployment changes.
export const engineBase = '/earth/cesium/';
export const engineEntry = engineBase + 'index.js?earthRev=1.148.1-a';
export const earthAsset = (path: string) => path + '?earthRev=20261217a';
export const worldUrl = earthAsset('/earth/regional/world/{z}/{x}/{y}.webp');
export const hemisphere = (x: number) => earthAsset('/earth/regional/world/0/' + x + '/0.webp');
