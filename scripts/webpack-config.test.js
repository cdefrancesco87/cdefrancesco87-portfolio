const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const test = require('node:test');

const ROOT = path.join(__dirname, '..');

// Loads a host webpack config in a fresh process, so each case sees only its own MF_REMOTE_URL.
function loadRemoteUrl(configFile, remoteUrl) {
  const env = { ...process.env };
  delete env.MF_REMOTE_URL;
  if (remoteUrl !== undefined) env.MF_REMOTE_URL = remoteUrl;

  const script = `process.stdout.write(require('./${configFile}').plugins[0].options.remotes.remote)`;
  return spawnSync(process.execPath, ['-e', script], { cwd: ROOT, env, encoding: 'utf8' });
}

test('development config defaults to the local remote dev server', () => {
  const result = loadRemoteUrl('webpack.config.js');

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, 'http://localhost:4201/remoteEntry.js');
});

test('production config rejects a missing MF_REMOTE_URL', () => {
  const result = loadRemoteUrl('webpack.prod.config.js');

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /MF_REMOTE_URL must be set for a production host build/);
});

test('production config rejects a URL outside the remote base path', () => {
  for (const remoteUrl of [
    'http://localhost:4201/remoteEntry.js',
    'ftp://example.com/remote/remoteEntry.js',
    'not a url',
  ]) {
    const result = loadRemoteUrl('webpack.prod.config.js', remoteUrl);

    assert.notEqual(result.status, 0, remoteUrl);
    assert.match(result.stderr, /must be an http\(s\) URL ending in \/remote\/remoteEntry\.js/);
  }
});

test('production config uses the given remote URL', () => {
  const remoteUrl = 'https://owner.github.io/repository-name/remote/remoteEntry.js';
  const result = loadRemoteUrl('webpack.prod.config.js', remoteUrl);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout, remoteUrl);
});
