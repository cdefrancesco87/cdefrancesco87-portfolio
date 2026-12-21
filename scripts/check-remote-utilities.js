#!/usr/bin/env node
/*
 * Rejects bracketed Tailwind arbitrary values (for example `text-[0.5rem]`) in the remote's
 * templates. The remote generates its utilities inside an emulated-encapsulation component
 * stylesheet, and Angular's selector scoping corrupts selectors that contain escaped brackets:
 * the rule compiles but silently never matches. Use a named token in the remote's
 * `@theme inline` block instead.
 */
const fs = require('node:fs');
const path = require('node:path');

const REMOTE_APP_DIR = path.join(__dirname, '..', 'projects', 'remote', 'src', 'app');
const CLASS_ATTRIBUTE = /\bclass\s*=\s*(["'])([\s\S]*?)\1/g;

function findBracketedClasses(source) {
  const findings = [];
  for (const match of source.matchAll(CLASS_ATTRIBUTE)) {
    for (const className of match[2].split(/\s+/)) {
      if (className.includes('[')) {
        const line = source.slice(0, match.index).split('\n').length;
        findings.push({ className, line });
      }
    }
  }
  return findings;
}

function listTemplateFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return listTemplateFiles(entryPath);
    }
    return /\.(html|ts)$/.test(entry.name) && !entry.name.endsWith('.spec.ts') ? [entryPath] : [];
  });
}

function main() {
  const failures = listTemplateFiles(REMOTE_APP_DIR).flatMap((file) =>
    findBracketedClasses(fs.readFileSync(file, 'utf8')).map(
      ({ className, line }) => `${path.relative(process.cwd(), file)}:${line} ${className}`,
    ),
  );

  if (failures.length > 0) {
    console.error(
      'Bracketed Tailwind values are not allowed in remote templates; add a named token instead:',
    );
    for (const failure of failures) {
      console.error(`  ${failure}`);
    }
    process.exitCode = 1;
  }
}

if (require.main === module) {
  main();
}

module.exports = { findBracketedClasses };
