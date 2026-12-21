const fs = require('node:fs/promises');
const path = require('node:path');

const APIFY_ENDPOINT =
  'https://api.apify.com/v2/acts/bestscrapers~linkedin-open-to-work-status/run-sync-get-dataset-items';
const CONTENTFUL_API_BASE = 'https://cdn.contentful.com';
const CONTENTFUL_CONTENT_TYPE = 'pageBlogPost';
const OUTPUT_PATH = path.resolve(__dirname, '../public/site-data.json');
const CONTENTFUL_PAGE_SIZE = 1000;

function requiredEnv(env, key) {
  const value = env[key]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

async function requestJson(fetchImpl, url, options, serviceName) {
  const response = await fetchImpl(url, options);
  if (!response.ok) {
    throw new Error(`${serviceName} request failed with HTTP ${response.status}`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error(`${serviceName} returned invalid JSON`);
  }
}

function extractOpenToWork(payload) {
  const results = Array.isArray(payload) ? payload : [payload];
  const result = results.find((item) => typeof item?.openToWork === 'boolean');

  if (!result) {
    throw new Error('Apify response did not contain a boolean openToWork value');
  }

  return result.openToWork;
}

function normalizeContentfulValue(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeContentfulValue);
  }

  if (value && typeof value === 'object') {
    const keys = Object.keys(value);
    const localeKeys = keys.filter((key) => /^[a-z]{2}(?:-[A-Z]{2})?$/.test(key));
    if (localeKeys.length === keys.length && keys.length > 0) {
      return normalizeContentfulValue(value['en-US'] ?? value[keys[0]]);
    }

    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key,
        normalizeContentfulValue(nestedValue),
      ]),
    );
  }

  return value;
}

function normalizeContentfulEntry(entry) {
  const id = entry?.sys?.id;
  if (typeof id !== 'string' || !entry.fields || typeof entry.fields !== 'object') {
    throw new Error('Contentful returned an entry without an ID or fields');
  }

  return {
    id,
    contentTypeId: entry.sys.contentType?.sys?.id ?? null,
    fields: normalizeContentfulValue(entry.fields),
  };
}

function normalizeContentfulAsset(asset) {
  const id = asset?.sys?.id;
  if (typeof id !== 'string' || !asset.fields || typeof asset.fields !== 'object') {
    throw new Error('Contentful returned an asset without an ID or fields');
  }

  const fields = normalizeContentfulValue(asset.fields);
  const file = fields.file;
  return {
    id,
    title: typeof fields.title === 'string' ? fields.title : null,
    description: typeof fields.description === 'string' ? fields.description : null,
    url: typeof file?.url === 'string' ? file.url : null,
    contentType: typeof file?.contentType === 'string' ? file.contentType : null,
  };
}

async function fetchContentful(fetchImpl, spaceId, accessToken) {
  const items = [];
  const includedEntries = new Map();
  const includedAssets = new Map();
  let total = Number.POSITIVE_INFINITY;
  let skip = 0;

  while (skip < total) {
    const url = new URL(
      `/spaces/${encodeURIComponent(spaceId)}/environments/master/entries`,
      CONTENTFUL_API_BASE,
    );
    url.searchParams.set('limit', String(CONTENTFUL_PAGE_SIZE));
    url.searchParams.set('skip', String(skip));
    url.searchParams.set('include', '10');
    url.searchParams.set('content_type', CONTENTFUL_CONTENT_TYPE);

    const page = await requestJson(
      fetchImpl,
      url,
      {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
      },
      'Contentful',
    );

    if (!Array.isArray(page.items) || !Number.isInteger(page.total) || page.total < 0) {
      throw new Error('Contentful response did not contain a valid total and items array');
    }

    if (page.items.length === 0 && skip < page.total) {
      throw new Error('Contentful returned an empty page before all entries were fetched');
    }

    items.push(
      ...page.items
        .map(normalizeContentfulEntry)
        .filter((entry) => entry.contentTypeId === CONTENTFUL_CONTENT_TYPE),
    );
    for (const entry of page.includes?.Entry ?? []) {
      const normalized = normalizeContentfulEntry(entry);
      includedEntries.set(normalized.id, normalized);
    }
    for (const asset of page.includes?.Asset ?? []) {
      const normalized = normalizeContentfulAsset(asset);
      includedAssets.set(normalized.id, normalized);
    }
    total = page.total;
    skip += page.items.length;
  }

  return {
    total: items.length,
    items,
    includes: {
      entries: [...includedEntries.values()],
      assets: [...includedAssets.values()],
    },
  };
}

async function fetchOpenToWork(fetchImpl, env) {
  const override = env.OPEN_TO_WORK_OVERRIDE?.trim().toLowerCase();
  if (override === 'true' || override === 'false') {
    return override === 'true';
  }
  if (override) {
    throw new Error('OPEN_TO_WORK_OVERRIDE must be either true or false');
  }

  try {
    const apifyPayload = await requestJson(
      fetchImpl,
      APIFY_ENDPOINT,
      {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${requiredEnv(env, 'APIFY_TOKEN')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ profileUrl: requiredEnv(env, 'LINKEDIN_PROFILE_URL') }),
      },
      'Apify',
    );
    return extractOpenToWork(apifyPayload);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(
      `Unable to retrieve LinkedIn status from Apify; defaulting openToWork to true. ${reason}`,
    );
    return true;
  }
}

function canonicalize(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function sameContent(left, right) {
  return (
    JSON.stringify(canonicalize({ openToWork: left.openToWork, contentful: left.contentful })) ===
    JSON.stringify(canonicalize({ openToWork: right.openToWork, contentful: right.contentful }))
  );
}

async function readExisting(outputPath) {
  try {
    return JSON.parse(await fs.readFile(outputPath, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    if (error instanceof SyntaxError) {
      throw new Error(`Existing data file contains invalid JSON: ${outputPath}`);
    }
    throw error;
  }
}

async function writeAtomically(outputPath, data) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  const temporaryPath = `${outputPath}.${process.pid}.tmp`;

  try {
    await fs.writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
    await fs.rename(temporaryPath, outputPath);
  } catch (error) {
    await fs.rm(temporaryPath, { force: true });
    throw error;
  }
}

async function fetchAndWriteData({
  env = process.env,
  fetchImpl = fetch,
  outputPath = OUTPUT_PATH,
  now = () => new Date(),
} = {}) {
  const contentfulSpaceId = requiredEnv(env, 'CONTENTFUL_SPACE_ID');
  const contentfulAccessToken = requiredEnv(env, 'CONTENTFUL_ACCESS_TOKEN');
  const openToWork = await fetchOpenToWork(fetchImpl, env);
  const contentful = await fetchContentful(fetchImpl, contentfulSpaceId, contentfulAccessToken);
  const data = {
    openToWork,
    contentful,
    lastUpdated: now().toISOString(),
  };

  const existing = await readExisting(outputPath);
  if (existing && sameContent(existing, data)) {
    return { changed: false, data: existing };
  }

  await writeAtomically(outputPath, data);
  return { changed: true, data };
}

if (require.main === module) {
  fetchAndWriteData()
    .then(({ changed }) => {
      console.log(changed ? 'Site data updated.' : 'Site data is unchanged.');
    })
    .catch((error) => {
      console.error(`Unable to update site data: ${error.message}`);
      process.exitCode = 1;
    });
}

module.exports = {
  APIFY_ENDPOINT,
  fetchAndWriteData,
};
