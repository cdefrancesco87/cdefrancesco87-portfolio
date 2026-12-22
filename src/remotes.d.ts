/**
 * The remote's only supported API, exposed as `./Component` by `projects/remote/webpack.config.js`.
 * `App` is the remote's standalone Angular component; it takes no inputs and emits no outputs.
 * The host renders it as a routed component and must not import anything else from the remote.
 */
declare module 'remote/Component' {
  export const App: import('@angular/core').Type<unknown>;
}
