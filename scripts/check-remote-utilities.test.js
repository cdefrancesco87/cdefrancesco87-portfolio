const assert = require('node:assert/strict');
const test = require('node:test');

const { findBracketedClasses } = require('./check-remote-utilities');

test('accepts named and fractional utilities', () => {
  const source = '<div class="mt-em w-19/25 text-tag-fg below-sm:gap-7"></div>';

  assert.deepEqual(findBracketedClasses(source), []);
});

test('reports bracketed arbitrary values with their line', () => {
  const source = '<div>\n  <span\n    class="flex text-[0.5rem] bg-[#fff]"\n  ></span>\n</div>';

  assert.deepEqual(findBracketedClasses(source), [
    { className: 'text-[0.5rem]', line: 3 },
    { className: 'bg-[#fff]', line: 3 },
  ]);
});
