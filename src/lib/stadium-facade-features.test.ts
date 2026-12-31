import test from "node:test";
import assert from "node:assert/strict";
import { getStandFacadeFeatures } from "./stadium-facade-features";

test("facade detailing follows the selected architecture and stays inside the stand", () => {
  const profiles = ["metal-shroud", "hospitality", "giant-end", "brick-pavilion", "twin-span"] as const;
  const facades = ["Ribbed metal", "Curtain glass", "Exposed concrete", "Brick & stone", "Ribbed metal"] as const;
  const results = profiles.map((profile, i) => getStandFacadeFeatures(profile, facades[i], -35, 48, 14));
  assert.equal(new Set(results.map(result => JSON.stringify(result))).size, profiles.length);
  for (const features of results) {
    assert.ok(features.length > 0);
    for (const f of features) {
      assert.ok(f.x - f.width / 2 >= -35 && f.x + f.width / 2 <= 48);
      assert.ok(f.y - f.height / 2 >= 3.8 && f.y + f.height / 2 <= 14.35);
      assert.ok(f.width > 0 && f.height > 0 && f.depth > 0);
    }
  }
  assert.deepEqual(getStandFacadeFeatures("metal-shroud", "Open terrace", -35, 48, 14), []);
  assert.deepEqual(getStandFacadeFeatures("metal-shroud", "Ribbed metal", 20, 10, 14), []);
  assert.deepEqual(getStandFacadeFeatures("metal-shroud", "Ribbed metal", 0, 20, NaN), []);
});
