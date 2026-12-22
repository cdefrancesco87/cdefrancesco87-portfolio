const {
  shareAll,
  withModuleFederationPlugin,
} = require('@angular-architects/module-federation/webpack');

const config = withModuleFederationPlugin({
  // `import` loads the ESM remote entry with a dynamic import(). The `module` type emits a static
  // import in main.js instead, so an unreachable remote would stop the host from starting at all.
  remoteType: 'import',

  remotes: {
    remote: process.env.MF_REMOTE_URL || 'http://localhost:4201/remoteEntry.js',
  },

  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
  },
});

// Angular sets webpack's target to es2015, so webpack does not assume import() or async
// functions, which the `import` remote type needs. Every browser Angular supports has both.
config.output.environment = {
  ...config.output.environment,
  dynamicImport: true,
  asyncFunction: true,
};

module.exports = config;
