import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parsePracticalPackage } from '../practical-import.mjs';
import { publicPracticalItem } from '../practical-grade.mjs';
import exhibits from '../question-exhibits.json' with { type: 'json' };

const bank = parsePracticalPackage(readFileSync(new URL('../security_plus_sy0_701_practical_site_upgrade.zip', import.meta.url)));
const items = new Map(bank.questions.map(item => [item.id, item]));

test('each diagram matches the packaged item and has readable labels and valid scales', () => {
  for (const [id, { fingerprint, ...expected }] of Object.entries(exhibits)) {
    const item = items.get(id);
    assert.ok(item, id);
    const { diagram } = publicPracticalItem(item);
    assert.deepEqual(diagram, expected, id);
    assert.ok(diagram.title && diagram.rows.length);
    for (const [name, ...steps] of diagram.rows) {
      assert.ok(name && steps.length && steps.every(step => step.trim()), id);
      if (diagram.scale) for (const step of steps) {
        const value = parseFloat(step.replaceAll(',', ''));
        assert.ok(value >= 0 && value <= diagram.scale, id);
      }
    }
    assert.equal(item.diagram, undefined);
  }
});

test('different return routes stay distinct and changed content cannot inherit a diagram', () => {
  const item = items.get('SEC2-Q116');
  assert.deepEqual(publicPracticalItem(item).diagram.rows, [
    ['Initial', 'Client', 'FW-A', 'Server'], ['Reply', 'Server', 'FW-B', 'Dropped'],
  ]);
  for (const change of [{ prompt: 'Other route' }, { stimulus: { scenario: 'Changed' } }, { interaction: {} }]) {
    assert.equal(publicPracticalItem({ ...item, ...change }).diagram, undefined);
  }
});
