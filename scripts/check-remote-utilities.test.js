const assert = require('node:assert/strict');
const test = require('node:test');

const { findBracketedClasses, findMangledSelectors } = require('./check-remote-utilities');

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

test('reports bracketed values in class bindings and string literals', () => {
  const source = [
    '<p [class.below-sm:mt-[3px]]="open"></p>',
    `<p [ngClass]="{ 'w-[2px]': wide }"></p>`,
    "const tone = active ? 'text-[#123456]' : 'text-text';",
  ].join('\n');

  assert.deepEqual(findBracketedClasses(source), [
    { className: 'below-sm:mt-[3px]', line: 1 },
    { className: 'w-[2px]', line: 2 },
    { className: 'text-[#123456]', line: 3 },
  ]);
});

test('ignores array indexing, including inside interpolation', () => {
  const source = '<p class="flex {{ items[0] }}">{{ labels[index] }}</p>\nconst first = items[0];';

  assert.deepEqual(findBracketedClasses(source), []);
});

test('reports Angular selector placeholders in build output', () => {
  const source = 'a{}\n.text-\\__ph-0__[_ngcontent-%COMP%]{font-size:1rem}';

  assert.deepEqual(findMangledSelectors(source), [{ placeholder: '__ph-0__', line: 2 }]);
  assert.deepEqual(findMangledSelectors('.text-tag[_ngcontent-%COMP%]{}'), []);
});
