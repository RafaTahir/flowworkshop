import { getNycResearchHeadTags, getNycResearchMetadata } from './nycResearchMetadata.ts';
import { getCityHubMetadata } from './cityHubMetadata.ts';

export function updateNycResearchHead(route: string, doc: Document = document) {
  for (const { tag, keyAttribute, key, valueAttribute, value } of getNycResearchHeadTags(getCityHubMetadata(route) ?? getNycResearchMetadata(route))) {
    const existing = doc.head.querySelector(`${tag}[${keyAttribute}="${key}"]`);
    if (!value) {
      existing?.remove();
      continue;
    }
    const element = existing ?? doc.createElement(tag);
    if (element.getAttribute(valueAttribute) === value) continue;
    element.setAttribute(keyAttribute, key);
    element.setAttribute(valueAttribute, value);
    if (!existing) doc.head.append(element);
  }
}
