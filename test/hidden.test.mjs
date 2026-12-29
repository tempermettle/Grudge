// Two browsers that can't see each other's hands have to agree on every move, whatever the cards do.
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
test('hidden hands stay in step over random games', () => {
  const out = execFileSync(process.execPath, [fileURLToPath(new URL('../t/fuzz.mjs', import.meta.url)), '40', 'reg'], { encoding: 'utf8' });
  assert.equal(out.trim(), 'bad 0');
});
