/** Narrow identification of a failed lazy bundle, not proof a new version exists. */
export function isAssetLoadError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return /Unable to preload CSS for |Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk [\w-]+ failed/i.test(error.message);
}
