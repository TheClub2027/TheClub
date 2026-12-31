import test from "node:test";
import assert from "node:assert/strict";
import { badgeNameLines, badgeRibbonWidth, badgeTextWidth, clubHeraldryStyle, mountedCrestSize } from "./club-heraldry";

test("club identities produce stable and varied heraldic compositions", () => {
  const identities = Array.from({ length: 300 }, (_, i) => "club-" + i);
  const layouts = new Set(identities.map(id => clubHeraldryStyle(id).layout));
  assert.equal(layouts.size, 6);
  for (const id of identities) assert.deepEqual(clubHeraldryStyle(id), clubHeraldryStyle(id));
});

test("mounted crests remain proportional and fit even compact grounds", () => {
  for (const [height, span] of [[4, 55], [12, 110], [30, 150], [2, 20]]) {
    const crest = mountedCrestSize(height, span);
    assert.ok(crest.height <= 1.9 && crest.height <= height * .26 && crest.height <= span * .045);
    assert.ok(Math.abs(crest.width / crest.height - 128 / 136) < 1e-10);
  }
});

test("pointed badges use narrower lower lettering", () => {
  assert.ok(badgeRibbonWidth("diamond") < badgeRibbonWidth("shield"));
  assert.ok(badgeRibbonWidth("lozenge") <= 34);
});

test("long and wide club names wrap within the lettering budget", () => {
  for (const name of ["HARTLEPOOL MARINERS", "WOLVERHAMPTON WANDERERS", "WWW MWM ATHLETIC", "SUPERLONGUNBROKENCLUBNAME", "東京 フットボール クラブ"]) {
    for (const shape of ["diamond", "hexagon", "shield"] as const) {
      const limit = (badgeRibbonWidth(shape) - 5) / 7.5;
      const lines = badgeNameLines(name, limit);
      assert.ok(lines.every(line => badgeTextWidth(line) <= limit + 1e-9));
      assert.equal(lines.join("").replace(/\s/gu, ""), name.replace(/\s/gu, ""));
    }
  }
});
