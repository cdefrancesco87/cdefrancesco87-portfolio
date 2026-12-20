export interface ContentfulEntry {
  id: string;
  contentTypeId: string | null;
  fields: Record<string, unknown>;
}

export interface ContentfulAsset {
  id: string;
  title: string | null;
  description: string | null;
  url: string | null;
  contentType: string | null;
}

export interface SiteData {
  openToWork: boolean;
  contentful: {
    total: number;
    items: ContentfulEntry[];
    includes: {
      entries: ContentfulEntry[];
      assets: ContentfulAsset[];
    };
  };
  lastUpdated: string;
}

export type SiteDataState =
  { status: 'loading' } | { status: 'loaded'; data: SiteData } | { status: 'error' };
