import test from "node:test";
import assert from "node:assert/strict";
import { clubDeviceInks } from "./club-ink";
import type { ClubBadge } from "./game";

test("device inks adapt to light and dark club fields", () => {
  const base: ClubBadge = { shape: "shield", emblem: "eagle", colors: ["#ffffff","#133b75"], foundingYear: 1900 };
  assert.notEqual(clubDeviceInks(base).metal, "#ffffff");
  const dark = clubDeviceInks({...base, colors:["#101820","#f3d54a"]});
  assert.notEqual(dark.metal, dark.ink);
  assert.deepEqual(clubDeviceInks(base), clubDeviceInks(base));
});
