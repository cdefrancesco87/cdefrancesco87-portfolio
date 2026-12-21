import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { ContentfulAsset, ContentfulEntry } from './site-data.types';
import { SiteDataService } from './site-data.service';

interface DisplayField {
  name: string;
  value: string;
  images: DisplayImage[];
}

interface DisplayImage {
  url: string;
  alt: string;
}

const HIDDEN_FIELD_NAMES = new Set([
  'internalName',
  'slug',
  'title',
  'name',
  'publishedDate',
  'shortDescription',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function combine(parts: DisplayField[]): DisplayField {
  return {
    name: '',
    value: parts
      .map((part) => part.value)
      .filter(Boolean)
      .join(' '),
    images: parts.flatMap((part) => part.images),
  };
}

function safeAssetUrl(url: string | null): string | null {
  if (!url) {
    return null;
  }

  const normalizedUrl = url.startsWith('//') ? `https:${url}` : url;
  try {
    const parsedUrl = new URL(normalizedUrl);
    return parsedUrl.protocol === 'https:' || parsedUrl.protocol === 'http:'
      ? parsedUrl.href
      : null;
  } catch {
    return null;
  }
}

function assetDisplay(asset: ContentfulAsset): DisplayField {
  const url = asset.contentType?.startsWith('image/') ? safeAssetUrl(asset.url) : null;
  return {
    name: '',
    value: asset.description ?? asset.title ?? '',
    images: url ? [{ url, alt: asset.description ?? asset.title ?? '' }] : [],
  };
}

function toDisplayField(
  value: unknown,
  entries: Map<string, ContentfulEntry>,
  assets: Map<string, ContentfulAsset>,
  visitedEntries = new Set<string>(),
): DisplayField {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return { name: '', value: String(value), images: [] };
  }
  if (Array.isArray(value)) {
    return combine(value.map((item) => toDisplayField(item, entries, assets, visitedEntries)));
  }
  if (isRecord(value)) {
    const sys = value['sys'];
    if (isRecord(sys) && sys['type'] === 'Link' && typeof sys['id'] === 'string') {
      if (sys['linkType'] === 'Asset') {
        const asset = assets.get(sys['id']);
        return asset ? assetDisplay(asset) : { name: '', value: '', images: [] };
      }
      if (sys['linkType'] === 'Entry') {
        const entry = entries.get(sys['id']);
        if (!entry || visitedEntries.has(entry.id)) {
          return { name: '', value: '', images: [] };
        }
        const nextVisited = new Set(visitedEntries).add(entry.id);
        return combine(
          Object.values(entry.fields).map((field) =>
            toDisplayField(field, entries, assets, nextVisited),
          ),
        );
      }
    }

    if (isRecord(value['sys']) && value['sys']['type'] === 'Asset') {
      const asset = assets.get(String(value['sys']['id'] ?? ''));
      return asset ? assetDisplay(asset) : { name: '', value: '', images: [] };
    }

    if (value['nodeType'] === 'text' && typeof value['value'] === 'string') {
      return { name: '', value: value['value'], images: [] };
    }
    if (isRecord(value['data']) && isRecord(value['data']['target'])) {
      return toDisplayField(value['data']['target'], entries, assets, visitedEntries);
    }
    if (Array.isArray(value['content'])) {
      return combine(
        value['content'].map((item) => toDisplayField(item, entries, assets, visitedEntries)),
      );
    }
    return combine(
      Object.entries(value)
        .filter(([key]) => !['metadata', 'sys', 'data', 'file'].includes(key))
        .map(([, nestedValue]) => toDisplayField(nestedValue, entries, assets, visitedEntries)),
    );
  }
  return { name: '', value: '', images: [] };
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AsyncPipe],
  selector: 'app-contentful-content',
  styleUrl: './contentful-content.component.css',
  templateUrl: './contentful-content.component.html',
})
export class ContentfulContent {
  readonly state$ = inject(SiteDataService).state$;
  private readonly state = inject(SiteDataService).state;
  readonly includedEntries = computed(() => {
    const state = this.state();
    return new Map(
      state.status === 'loaded'
        ? state.data.contentful.includes.entries.map((entry) => [entry.id, entry])
        : [],
    );
  });
  readonly includedAssets = computed(() => {
    const state = this.state();
    return new Map(
      state.status === 'loaded'
        ? state.data.contentful.includes.assets.map((asset) => [asset.id, asset])
        : [],
    );
  });

  heading(
    entry: ContentfulEntry,
    entries: Map<string, ContentfulEntry>,
    assets: Map<string, ContentfulAsset>,
  ): string {
    return (
      toDisplayField(entry.fields['title'] ?? entry.fields['name'], entries, assets).value ||
      entry.contentTypeId ||
      'Contentful entry'
    );
  }

  fields(
    entry: ContentfulEntry,
    entries: Map<string, ContentfulEntry>,
    assets: Map<string, ContentfulAsset>,
  ): DisplayField[] {
    return Object.entries(entry.fields)
      .filter(([name]) => !HIDDEN_FIELD_NAMES.has(name))
      .map(([name, value]) => ({ ...toDisplayField(value, entries, assets), name }))
      .filter((field) => field.value.length > 0 || field.images.length > 0);
  }

  summary(entry: ContentfulEntry): string | null {
    const value = entry.fields['shortDescription'];
    return typeof value === 'string' && value.trim() ? value : null;
  }

  publishedDate(entry: ContentfulEntry): string | null {
    const value = entry.fields['publishedDate'];
    return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : null;
  }

  formattedDate(date: string): string {
    return new Intl.DateTimeFormat('it-IT', { dateStyle: 'long' }).format(new Date(date));
  }

  fieldLabel(name: string): string {
    return name.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (letter) => letter.toUpperCase());
  }
}
