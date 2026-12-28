import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ClubCrestArt } from "../app/club-crest";
import { clubHeraldryStyle, mountedCrestSize } from "./club-heraldry";
import { ClubHeraldry } from "../app/club-heraldry";

test("heraldic treatments are stable and varied across clubs", () => {
  const styles = Array.from({ length: 120 }, (_, i) => clubHeraldryStyle("club-" + i));
  assert.deepEqual(styles[12], clubHeraldryStyle("club-12"));
  assert.equal(new Set(styles.map(s => s.layout)).size, 6);
  assert.equal(new Set(styles.map(s => s.border)).size, 4);
});

test("club crests retain identity and use distinct vector artwork", () => {
  const render = (id: string, name: string) => renderToStaticMarkup(React.createElement(ClubCrestArt, {
    club: { id, name, shortName: name, colors: ["#104f40", "#c4a651"], foundedYear: 1893 }
  }));
  const first = render("club-a", "Harbour Athletic");
  const second = render("club-b", "Harbour United");
  assert.match(first, /Harbour Athletic club badge/);
  assert.match(first, /HARBOUR/);
  assert.match(first, /ATHLETIC/);
  assert.match(first, /1893/);
  assert.notEqual(first, second);
  assert.doesNotMatch(first, /NaN|undefined/);
});

test("mounted crests remain modest and retain the original aspect ratio", () => {
  for (const [height, span] of [[5, 35], [10, 100], [30, 150]]) {
    const size = mountedCrestSize(height, span);
    assert.ok(size.height <= 1.9 && size.height <= height * .26);
    assert.ok(Math.abs(size.width / size.height - 128 / 136) < 1e-9);
  }
  assert.equal(mountedCrestSize(0, 10).height, 0);
});

test("round and oval badges retain their distinct field patterns in the rendered SVG", () => {
  for (const shape of ["roundel", "oval"] as const) {
    const render = (field: "vertical" | "sash") => renderToStaticMarkup(React.createElement(ClubHeraldry, {
      name: "Harbour Athletic", identity: "harbour", badge: {
        shape, field, emblem: "anchor", colors: ["#104f40", "#c4a651"], foundingYear: 1893
      }, emblem: React.createElement("circle", { cx: 64, cy: 55, r: 12 })
    }));
    const vertical = render("vertical"), sash = render("sash");
    assert.match(vertical, /clip-path="url\(#badge-/);
    assert.match(vertical, /opacity=".65"/);
    assert.notEqual(vertical, sash);
  }
});
