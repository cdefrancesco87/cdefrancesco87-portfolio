import { isSiteData } from './site-data.validation';

type Node = Record<string | number, unknown>;

const REMOVED = Symbol('removed');

function validSiteData(): Node {
  return {
    openToWork: true,
    lastUpdated: '2026-01-01T00:00:00.000Z',
    contentful: {
      total: 1,
      items: [{ id: 'profile', contentTypeId: 'profile', fields: { title: 'Profile' } }],
      includes: {
        entries: [{ id: 'project', contentTypeId: null, fields: {} }],
        assets: [
          {
            id: 'image',
            title: 'Project image',
            description: null,
            url: '//images.ctfassets.net/example/project.png',
            contentType: 'image/png',
          },
        ],
      },
    },
  };
}

function withValue(path: (string | number)[], value: unknown): Node {
  const data = validSiteData();
  const parent = path.slice(0, -1).reduce<Node>((node, key) => node[key] as Node, data);
  const key = path[path.length - 1];
  if (value === REMOVED) {
    delete parent[key];
  } else {
    parent[key] = value;
  }
  return data;
}

describe('isSiteData', () => {
  it('accepts the generated site data shape', () => {
    expect(isSiteData(validSiteData())).toBe(true);
  });

  it('accepts empty collections, extra properties and null nullable fields', () => {
    const data = validSiteData();
    data['extra'] = 'ignored';
    data['contentful'] = {
      total: 0,
      items: [],
      includes: {
        entries: [],
        assets: [{ id: 'asset', title: null, description: null, url: null, contentType: null }],
      },
    };

    expect(isSiteData(data)).toBe(true);
  });

  it.each([
    ['null', null],
    ['an array', []],
    ['a string', 'site data'],
  ])('rejects %s', (_, value) => {
    expect(isSiteData(value)).toBe(false);
  });

  it.each<[string, (string | number)[], unknown]>([
    ['a non-boolean openToWork', ['openToWork'], 'yes'],
    ['a missing openToWork', ['openToWork'], REMOVED],
    ['a non-string lastUpdated', ['lastUpdated'], 20260101],
    ['a missing contentful object', ['contentful'], REMOVED],
    ['a contentful array', ['contentful'], []],
    ['a non-integer total', ['contentful', 'total'], 1.5],
    ['a string total', ['contentful', 'total'], '1'],
    ['non-array items', ['contentful', 'items'], {}],
    ['an item without an id', ['contentful', 'items', 0, 'id'], REMOVED],
    ['an item with a numeric contentTypeId', ['contentful', 'items', 0, 'contentTypeId'], 1],
    ['an item without a contentTypeId', ['contentful', 'items', 0, 'contentTypeId'], REMOVED],
    ['an item with array fields', ['contentful', 'items', 0, 'fields'], []],
    ['an item with null fields', ['contentful', 'items', 0, 'fields'], null],
    ['missing includes', ['contentful', 'includes'], REMOVED],
    ['non-array included entries', ['contentful', 'includes', 'entries'], null],
    ['an invalid included entry', ['contentful', 'includes', 'entries', 0, 'id'], 7],
    ['non-array included assets', ['contentful', 'includes', 'assets'], {}],
    ['an asset without an id', ['contentful', 'includes', 'assets', 0, 'id'], REMOVED],
    ['an asset with a numeric title', ['contentful', 'includes', 'assets', 0, 'title'], 1],
    [
      'an asset without a description',
      ['contentful', 'includes', 'assets', 0, 'description'],
      REMOVED,
    ],
    ['an asset with a non-string url', ['contentful', 'includes', 'assets', 0, 'url'], {}],
    [
      'an asset with a boolean contentType',
      ['contentful', 'includes', 'assets', 0, 'contentType'],
      false,
    ],
  ])('rejects %s', (_, path, value) => {
    expect(isSiteData(withValue(path, value))).toBe(false);
  });
});
