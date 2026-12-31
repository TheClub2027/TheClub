import assert from "node:assert/strict";
import test from "node:test";
import { getCornerEnvelope } from "./stadium-corner-envelope";

test("matched corners transition between the adjoining stand materials", () => {
  const base = { matched: true, profile: "corner" as const, first: "Brick & stone" as const, second: "Curtain glass" as const };
  const brick = getCornerEnvelope({ ...base, progress: .2 });
  const glass = getCornerEnvelope({ ...base, progress: .8 });
  assert.equal(brick.facade, "Brick & stone");
  assert.equal(glass.facade, "Curtain glass");
  assert.ok(brick.windowWidth < glass.windowWidth);
  assert.notEqual(brick.wall, glass.wall);
});

test("designed corners override adjoining materials and open links remain open", () => {
  const base = { matched: false, first: "Open terrace" as const, second: "Ribbed metal" as const };
  assert.equal(getCornerEnvelope({ ...base, profile: "heritage", progress: .2 }).facade, "Brick & stone");
  assert.equal(getCornerEnvelope({ ...base, profile: "glass", progress: .2 }).facade, "Curtain glass");
  assert.equal(getCornerEnvelope({ ...base, profile: "corner", progress: .2 }).open, true);
  assert.equal(getCornerEnvelope({ ...base, profile: "corner", progress: .8 }).facade, "Ribbed metal");
});
