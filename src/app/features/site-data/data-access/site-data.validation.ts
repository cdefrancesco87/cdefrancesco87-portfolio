import { ContentfulAsset, ContentfulEntry, SiteData } from './site-data.types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isContentfulEntry(value: unknown): value is ContentfulEntry {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    (typeof value['contentTypeId'] === 'string' || value['contentTypeId'] === null) &&
    isRecord(value['fields'])
  );
}

function isContentfulAsset(value: unknown): value is ContentfulAsset {
  return (
    isRecord(value) &&
    typeof value['id'] === 'string' &&
    (typeof value['title'] === 'string' || value['title'] === null) &&
    (typeof value['description'] === 'string' || value['description'] === null) &&
    (typeof value['url'] === 'string' || value['url'] === null) &&
    (typeof value['contentType'] === 'string' || value['contentType'] === null)
  );
}

export function isSiteData(value: unknown): value is SiteData {
  if (!isRecord(value) || !isRecord(value['contentful'])) {
    return false;
  }

  const contentful = value['contentful'];
  return (
    typeof value['openToWork'] === 'boolean' &&
    typeof value['lastUpdated'] === 'string' &&
    Number.isInteger(contentful['total']) &&
    Array.isArray(contentful['items']) &&
    contentful['items'].every(isContentfulEntry) &&
    isRecord(contentful['includes']) &&
    Array.isArray(contentful['includes']['entries']) &&
    contentful['includes']['entries'].every(isContentfulEntry) &&
    Array.isArray(contentful['includes']['assets']) &&
    contentful['includes']['assets'].every(isContentfulAsset)
  );
}
