// MF_REMOTE_URL is embedded in the host bundle at build time, so a production build must name the
// deployed remote. Only the development config may fall back to the localhost remote.
const remoteUrl = process.env.MF_REMOTE_URL;
const example = 'MF_REMOTE_URL=http://localhost:4201/remote/remoteEntry.js';

if (!remoteUrl) {
  throw new Error(`MF_REMOTE_URL must be set for a production host build, for example ${example}`);
}

// The remote is always built with a base href ending in `/remote/`.
const { protocol, pathname } = URL.parse(remoteUrl) ?? {};
if (!['http:', 'https:'].includes(protocol) || !pathname.endsWith('/remote/remoteEntry.js')) {
  throw new Error(
    `MF_REMOTE_URL must be an http(s) URL ending in /remote/remoteEntry.js, got "${remoteUrl}"`,
  );
}

module.exports = require('./webpack.config');
