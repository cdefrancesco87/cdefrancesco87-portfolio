#!/usr/bin/env node
/*
 * Guards the remote against bracketed Tailwind arbitrary values (for example `text-[0.5rem]`).
 * The remote generates its utilities inside an emulated-encapsulation component stylesheet, and
 * Angular's selector scoping corrupts selectors that contain escaped brackets: the rule compiles
 * but silently never matches. Use a named token in the remote's `@theme inline` block instead.
 *
 * Two checks, because neither covers everything on its own:
 *
 *   node scripts/check-remote-utilities.js
 *     Source check, run by `npm run lint`. Scans the remote's templates and TypeScript for
 *     tokens shaped like an arbitrary value (`name-[value]`), wherever they appear: static
 *     `class` attributes, `[class]` / `[ngClass]` bindings, `[class.name-[x]]` and string
 *     literals. It does not see arbitrary properties such as `[mask-type:alpha]`, or utilities
 *     generated through `@apply`.
 *
 *   node scripts/check-remote-utilities.js --build dist/remote
 *     Build check, run in CI after the remote production build. Looks for the placeholders
 *     (`__ph-N__`) that Angular leaves behind when it mangles a selector. It catches every case,
 *     whatever produced the selector, but needs a build first.
 */
const fs = require('node:fs');
const path = require('node:path');

const REMOTE_APP_DIR = path.join(__dirname, '..', 'projects', 'remote', 'src', 'app');
// A utility with an arbitrary value: an optional variant prefix, a name ending in `-`, then
// `[...]`. Requiring the `-` keeps array indexing such as `items[0]` out of the results.
const ARBITRARY_VALUE = /[\w:/!-]*-\[[^\]\s"'`]*\]/g;
const INTERPOLATION = /\{\{[\s\S]*?\}\}/g;
const MANGLED_SELECTOR = /__ph-\d+__/g;

function lineOf(source, index) {
  return source.slice(0, index).split('\n').length;
}

function findBracketedClasses(source) {
  // Blank out interpolations so `{{ items[0] }}` is never read as a class, keeping offsets.
  const searchable = source.replace(INTERPOLATION, (match) => match.replace(/[^\n]/g, ' '));
  return [...searchable.matchAll(ARBITRARY_VALUE)].map((match) => ({
    className: match[0],
    line: lineOf(source, match.index),
  }));
}

function findMangledSelectors(source) {
  return [...source.matchAll(MANGLED_SELECTOR)].map((match) => ({
    placeholder: match[0],
    line: lineOf(source, match.index),
  }));
}

function listFiles(directory, pattern) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return listFiles(entryPath, pattern);
    }
    return pattern.test(entry.name) ? [entryPath] : [];
  });
}

function report(heading, failures) {
  if (failures.length === 0) {
    return;
  }
  console.error(heading);
  for (const failure of failures) {
    console.error(`  ${failure}`);
  }
  process.exitCode = 1;
}

function checkSources() {
  const files = listFiles(REMOTE_APP_DIR, /\.(html|ts)$/).filter(
    (file) => !file.endsWith('.spec.ts'),
  );
  report(
    'Bracketed Tailwind values are not allowed in the remote; add a named token instead:',
    files.flatMap((file) =>
      findBracketedClasses(fs.readFileSync(file, 'utf8')).map(
        ({ className, line }) => `${path.relative(process.cwd(), file)}:${line} ${className}`,
      ),
    ),
  );
}

function checkBuild(directory) {
  if (!fs.existsSync(directory)) {
    console.error(`Build output not found: ${directory}. Build the remote first.`);
    process.exitCode = 1;
    return;
  }
  report(
    'Angular mangled selectors in the remote build (usually a bracketed Tailwind value); ' +
      'replace them with named tokens:',
    listFiles(directory, /\.(js|css)$/).flatMap((file) =>
      findMangledSelectors(fs.readFileSync(file, 'utf8')).map(
        ({ placeholder, line }) => `${path.relative(process.cwd(), file)}:${line} ${placeholder}`,
      ),
    ),
  );
}

function main(args) {
  const buildIndex = args.indexOf('--build');
  if (buildIndex === -1) {
    checkSources();
  } else {
    checkBuild(args[buildIndex + 1] ?? path.join('dist', 'remote'));
  }
}

if (require.main === module) {
  main(process.argv.slice(2));
}

module.exports = { findBracketedClasses, findMangledSelectors };
