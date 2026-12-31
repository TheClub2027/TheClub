import test from "node:test";
import assert from "node:assert/strict";
import { getStadiumSignLayout } from "./stadium-sign-layout";

test("mounted signs stay on shortened and asymmetric stand frontages", () => {
  for (const side of ["north", "south", "east", "west"] as const) {
    for (const bounds of [{min:-55,max:55},{min:-48,max:48},{min:-37,max:30},{min:-30,max:37}]) {
      const sign = getStadiumSignLayout(side, bounds, 12, true);
      assert.ok(sign.min >= bounds.min && sign.max <= bounds.max);
      assert.ok(sign.nameWidth > 0 && sign.crest.height <= 1.9);
      assert.ok(sign.max - sign.min <= 26);
      assert.equal(sign.direction, side === "north" || side === "east" ? -1 : 1);
      assert.ok(sign.crestCenter - sign.crest.width/2 >= sign.min - 1e-9);
      assert.ok(sign.crestCenter + sign.crest.width/2 <= sign.max + 1e-9);
      const nameLeft = sign.nameCenter - sign.nameWidth/2, nameRight = sign.nameCenter + sign.nameWidth/2;
      assert.ok(nameLeft >= sign.min - 1e-9 && nameRight <= sign.max + 1e-9);
      assert.ok(nameRight <= sign.crestCenter - sign.crest.width/2 + 1e-9 || nameLeft >= sign.crestCenter + sign.crest.width/2 - 1e-9);
    }
  }
});
