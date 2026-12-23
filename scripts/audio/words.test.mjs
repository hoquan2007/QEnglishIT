import test from 'node:test';
import assert from 'node:assert/strict';
import { phraseFile, speakable } from './words.mjs';

test('dictionary shorthand becomes something a voice can read', () => {
  assert.equal(speakable("change sb's mind"), "change somebody's mind");
  assert.equal(speakable('tell sb sth'), 'tell somebody something');
  assert.equal(speakable('Sorry to interrupt, but...'), 'Sorry to interrupt, but');
  assert.equal(speakable('colour (n)'), 'colour');
});
test('phrases get distinct safe file names', () => {
  assert.match(phraseFile("Don't give up!"), /^p-don-t-give-up-[0-9a-f]{8}$/);
  assert.notEqual(phraseFile('look up'), phraseFile('look up?'));
});
