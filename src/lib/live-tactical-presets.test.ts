import test from 'node:test';
import assert from 'node:assert/strict';
import { LIVE_TACTICAL_PRESETS } from './live-tactical-presets';
import { normalizeTacticalPhasePlan } from './game';

test('all seven touchline approaches provide valid, distinct instructions', () => {
  assert.deepEqual(LIVE_TACTICAL_PRESETS.map(p => p.name), ['Park the Bus', 'Defensive', 'Counter', 'Balanced', 'Attacking', 'High Press', 'All Out Attack']);
  for (const { changes } of LIVE_TACTICAL_PRESETS) {
    assert.deepEqual(normalizeTacticalPhasePlan(changes.tacticalPhasePlan), changes.tacticalPhasePlan);
    for (const value of [changes.pressingIntensity, changes.defensiveLine, changes.passingTempo, changes.attackingWidth, changes.defensiveCompactness]) {
      assert.ok(typeof value === 'number' && value >= 0 && value <= 100);
    }
  }
  assert.equal(new Set(LIVE_TACTICAL_PRESETS.map(p => JSON.stringify(p.changes))).size, 7);
  assert.ok(LIVE_TACTICAL_PRESETS[0].changes.defensiveLine! < LIVE_TACTICAL_PRESETS[6].changes.defensiveLine!);
});
