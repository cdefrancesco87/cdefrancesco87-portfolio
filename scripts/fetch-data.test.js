const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { APIFY_ENDPOINT, fetchAndWriteData } = require('./fetch-data');

const env = {
  APIFY_TOKEN: 'apify-test-token',
  LINKEDIN_PROFILE_URL: 'https://www.linkedin.com/in/example/',
  CONTENTFUL_SPACE_ID: 'test-space',
  CONTENTFUL_ACCESS_TOKEN: 'contentful-test-token',
};

function response(body) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  };
}

function createFetch() {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url) === APIFY_ENDPOINT) {
      return response([{ openToWork: true }]);
    }
    return response({
      total: 2,
      items: [
        {
          sys: { id: 'entry-1', contentType: { sys: { id: 'pageBlogPost' } } },
          fields: {
            title: { 'en-US': 'Portfolio blog post' },
            tags: { 'en-US': ['Angular', 'TypeScript'] },
            related: {
              'en-US': { sys: { type: 'Link', linkType: 'Entry', id: 'entry-2' } },
            },
            body: {
              'en-US': {
                nodeType: 'document',
                content: [
                  {
                    nodeType: 'embedded-asset-block',
                    data: {
                      target: { sys: { type: 'Link', linkType: 'Asset', id: 'asset-1' } },
                    },
                    content: [],
                  },
                ],
              },
            },
          },
        },
        {
          sys: { id: 'entry-ignored', contentType: { sys: { id: 'componentAuthor' } } },
          fields: { name: { 'en-US': 'Author not published as a post' } },
        },
      ],
      includes: {
        Entry: [
          {
            sys: { id: 'entry-2', contentType: { sys: { id: 'project' } } },
            fields: { title: { 'en-US': 'Linked project' } },
          },
        ],
        Asset: [
          {
            sys: { id: 'asset-1', type: 'Asset' },
            fields: {
              title: { 'en-US': 'Project preview' },
              description: { 'en-US': 'Preview image' },
              file: {
                'en-US': {
                  url: '//images.ctfassets.net/example/preview.png',
                  contentType: 'image/png',
                },
              },
            },
          },
        ],
      },
    });
  };

  return { calls, fetchImpl };
}

test('fetches status and Contentful data with bearer headers, then writes normalized JSON', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'site-data-'));
  const outputPath = path.join(directory, 'site-data.json');
  const { calls, fetchImpl } = createFetch();

  try {
    const result = await fetchAndWriteData({
      env,
      fetchImpl,
      outputPath,
      now: () => new Date('2026-01-02T03:04:05.000Z'),
    });
    const saved = JSON.parse(await fs.readFile(outputPath, 'utf8'));

    assert.equal(result.changed, true);
    assert.equal(saved.openToWork, true);
    assert.equal(saved.lastUpdated, '2026-01-02T03:04:05.000Z');
    assert.equal(saved.contentful.total, 1);
    assert.equal(saved.contentful.items.length, 1);
    assert.equal(saved.contentful.items[0].contentTypeId, 'pageBlogPost');
    assert.deepEqual(saved.contentful.items[0].fields, {
      title: 'Portfolio blog post',
      tags: ['Angular', 'TypeScript'],
      related: { sys: { type: 'Link', linkType: 'Entry', id: 'entry-2' } },
      body: {
        nodeType: 'document',
        content: [
          {
            nodeType: 'embedded-asset-block',
            data: {
              target: { sys: { type: 'Link', linkType: 'Asset', id: 'asset-1' } },
            },
            content: [],
          },
        ],
      },
    });
    assert.deepEqual(saved.contentful.includes, {
      entries: [{ id: 'entry-2', contentTypeId: 'project', fields: { title: 'Linked project' } }],
      assets: [
        {
          id: 'asset-1',
          title: 'Project preview',
          description: 'Preview image',
          url: '//images.ctfassets.net/example/preview.png',
          contentType: 'image/png',
        },
      ],
    });
    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, APIFY_ENDPOINT);
    assert.equal(calls[0].options.headers.Authorization, 'Bearer apify-test-token');
    assert.deepEqual(JSON.parse(calls[0].options.body), {
      profileUrl: env.LINKEDIN_PROFILE_URL,
    });
    assert.match(calls[1].url, /\/spaces\/test-space\/environments\/master\/entries\?/);
    assert.equal(new URL(calls[1].url).searchParams.get('include'), '10');
    assert.equal(new URL(calls[1].url).searchParams.get('content_type'), 'pageBlogPost');
    assert.equal(calls[1].options.headers.Authorization, 'Bearer contentful-test-token');
    assert.doesNotMatch(calls[0].url, /apify-test-token|profileUrl/);
    assert.doesNotMatch(calls[1].url, /contentful-test-token/);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('does not rewrite the output when status and Contentful content are unchanged', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'site-data-'));
  const outputPath = path.join(directory, 'site-data.json');
  const fetchImpl = async (url) =>
    String(url) === APIFY_ENDPOINT
      ? response([{ openToWork: true }])
      : response({ total: 0, items: [], includes: { Entry: [], Asset: [] } });
  const existing = {
    openToWork: true,
    contentful: { total: 0, items: [], includes: { entries: [], assets: [] } },
    lastUpdated: '2025-12-01T00:00:00.000Z',
  };

  try {
    await fs.writeFile(outputPath, `${JSON.stringify(existing)}\n`, 'utf8');
    const result = await fetchAndWriteData({ env, fetchImpl, outputPath });
    assert.equal(result.changed, false);
    assert.equal(await fs.readFile(outputPath, 'utf8'), `${JSON.stringify(existing)}\n`);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('defaults to true and continues with Contentful when Apify omits its status', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'site-data-'));
  const outputPath = path.join(directory, 'site-data.json');
  const warn = t.mock.method(console, 'warn');
  let contentfulRequested = false;

  try {
    const result = await fetchAndWriteData({
      env,
      outputPath,
      fetchImpl: async (url) => {
        if (String(url) === APIFY_ENDPOINT) {
          return response([{ profileUrl: env.LINKEDIN_PROFILE_URL }]);
        }
        contentfulRequested = true;
        return response({ total: 0, items: [] });
      },
    });

    assert.equal(result.data.openToWork, true);
    assert.equal(contentfulRequested, true);
    assert.match(warn.mock.calls[0].arguments[0], /defaulting openToWork to true/);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('defaults to true when Apify cannot be reached', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'site-data-'));
  const outputPath = path.join(directory, 'site-data.json');
  const warn = t.mock.method(console, 'warn');
  let contentfulRequested = false;

  try {
    const result = await fetchAndWriteData({
      env,
      outputPath,
      fetchImpl: async (url) => {
        if (String(url) === APIFY_ENDPOINT) {
          throw new Error('network unavailable');
        }
        contentfulRequested = true;
        return response({ total: 0, items: [] });
      },
    });

    assert.equal(result.data.openToWork, true);
    assert.equal(contentfulRequested, true);
    assert.match(warn.mock.calls[0].arguments[0], /network unavailable/);
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('defaults to true when Apify credentials are unavailable', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'site-data-'));
  const outputPath = path.join(directory, 'site-data.json');
  const warn = t.mock.method(console, 'warn');

  try {
    const result = await fetchAndWriteData({
      env: {
        CONTENTFUL_SPACE_ID: env.CONTENTFUL_SPACE_ID,
        CONTENTFUL_ACCESS_TOKEN: env.CONTENTFUL_ACCESS_TOKEN,
      },
      outputPath,
      fetchImpl: async () => response({ total: 0, items: [] }),
    });

    assert.equal(result.data.openToWork, true);
    assert.equal(warn.mock.calls.length, 1);
    assert.match(
      warn.mock.calls[0].arguments[0],
      /Missing required environment variable: APIFY_TOKEN/,
    );
  } finally {
    await fs.rm(directory, { recursive: true, force: true });
  }
});

for (const override of ['true', 'false']) {
  test(`uses OPEN_TO_WORK_OVERRIDE=${override} without calling Apify`, async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'site-data-'));
    const outputPath = path.join(directory, 'site-data.json');
    const calls = [];
    const fetchImpl = async (url, options) => {
      calls.push({ url: String(url), options });
      return response({ total: 0, items: [] });
    };

    try {
      const result = await fetchAndWriteData({
        env: {
          CONTENTFUL_SPACE_ID: env.CONTENTFUL_SPACE_ID,
          CONTENTFUL_ACCESS_TOKEN: env.CONTENTFUL_ACCESS_TOKEN,
          OPEN_TO_WORK_OVERRIDE: override,
        },
        fetchImpl,
        outputPath,
      });

      assert.equal(result.data.openToWork, override === 'true');
      assert.equal(calls.length, 1);
      assert.match(calls[0].url, /\/spaces\/test-space\/environments\/master\/entries\?/);
    } finally {
      await fs.rm(directory, { recursive: true, force: true });
    }
  });
}

test('rejects invalid OPEN_TO_WORK_OVERRIDE values before making requests', async () => {
  let requestCount = 0;

  await assert.rejects(
    fetchAndWriteData({
      env: {
        CONTENTFUL_SPACE_ID: env.CONTENTFUL_SPACE_ID,
        CONTENTFUL_ACCESS_TOKEN: env.CONTENTFUL_ACCESS_TOKEN,
        OPEN_TO_WORK_OVERRIDE: 'sometimes',
      },
      fetchImpl: async () => {
        requestCount += 1;
        return response({ total: 0, items: [] });
      },
      outputPath: path.join(os.tmpdir(), 'invalid-open-to-work-override.json'),
    }),
    /OPEN_TO_WORK_OVERRIDE must be either true or false/,
  );
  assert.equal(requestCount, 0);
});
