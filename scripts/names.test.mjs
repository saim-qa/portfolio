import test from 'node:test';
import assert from 'node:assert/strict';
import { parseNames, findNames } from './names.mjs';

test('splits on commas, trims whitespace, ignores empty entries', () => {
  assert.deepEqual(parseNames('  Alpha ,Beta Gamma,, ,\tDelta\t,').names, ['Alpha', 'Beta Gamma', 'Delta']);
});

test('trailing CR/LF and a BOM are tolerated; the single value is still parsed', () => {
  assert.deepEqual(parseNames('\uFEFFAlpha,Beta\r\n').names, ['Alpha', 'Beta']);
});

test('fails closed: missing, empty and separator-only values have no usable entries', () => {
  for (const raw of [undefined, null, 42, '', '   ', ',', ' , ,, ', '\n']) {
    const r = parseNames(raw);
    assert.equal(r.names.length, 0, JSON.stringify(raw));
    assert.ok(r.error, JSON.stringify(raw));
  }
});

test('a multi-line value is rejected, and the error never contains the terms', () => {
  const r = parseNames('SecretOne\nSecretTwo');
  assert.equal(r.names.length, 0);
  assert.match(r.error, /single comma-separated line/);
  assert.doesNotMatch(r.error, /Secret/);
});

test('special characters match literally, not as patterns', () => {
  const names = parseNames('R/S, a.b, c+d, (x), [y], *, ^z$').names;
  assert.deepEqual(findNames('we do R/S here', names), [1]);
  assert.deepEqual(findNames('axb', names), [], '"." must not act as a wildcard');
  assert.deepEqual(findNames('a.b', names), [2]);
  assert.deepEqual(findNames('ccd', names), [], '"+" must not act as a quantifier');
  assert.deepEqual(findNames('c+d (x) [y]', names), [3, 4, 5]);
  assert.deepEqual(findNames('2 * 3', names), [6]);
  assert.deepEqual(findNames('^z$', names), [7]);
  assert.deepEqual(findNames('zzz', names), []);
});

test('matching is case-insensitive and returns entry numbers only', () => {
  const names = parseNames('Alpha, Beta').names;
  assert.deepEqual(findNames('ALPHA and beta', names), [1, 2]);
  assert.deepEqual(findNames('nothing', names), []);
});

test('whitespace runs in the scanned text are collapsed before matching', () => {
  const names = parseNames('Two Words, Alpha Beta Gamma').names;
  assert.deepEqual(findNames('two  words', names), [1], 'multiple spaces');
  assert.deepEqual(findNames('two\twords', names), [1], 'tab');
  assert.deepEqual(findNames('Two \t \u00a0 Words', names), [1], 'mixed spaces, tab and no-break space');
  assert.deepEqual(findNames('alpha\n  beta\r\n\tgamma', names), [2], 'line breaks and indentation');
  assert.deepEqual(findNames('TWO   WORDS', names), [1], 'case-insensitive as well');
});

test('whitespace runs inside configured terms are collapsed too', () => {
  const names = parseNames('Two   Words,  Alpha\tBeta ').names;
  assert.deepEqual(names, ['Two Words', 'Alpha Beta']);
  assert.deepEqual(findNames('a two words b', names), [1]);
  assert.deepEqual(findNames('alpha beta', names), [2]);
});

test('collapsing does not remove whitespace or create matches that are not there', () => {
  const names = parseNames('Two Words').names;
  assert.deepEqual(findNames('twowords', names), [], 'no space at all must not match');
  assert.deepEqual(findNames('two-words', names), []);
  assert.deepEqual(findNames('two', names), []);
});

test('special characters still match literally across whitespace collapsing', () => {
  const names = parseNames('a.b  c+d, R/S  (x)').names;
  assert.deepEqual(findNames('a.b\t\tc+d', names), [1]);
  assert.deepEqual(findNames('axb c+d', names), [], '"." is not a wildcard');
  assert.deepEqual(findNames('r/s\t\t(x)', names), [2]);
  assert.deepEqual(findNames('r/s (xx', names), []);
});

test('a term of only whitespace is still ignored, so whitespace-only lists fail closed', () => {
  assert.equal(parseNames(' \t , \u00a0 ').names.length, 0);
  assert.ok(parseNames(' \t , \u00a0 ').error);
});
