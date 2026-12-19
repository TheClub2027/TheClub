import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import MatchHeatPitch from "../app/match-heat-pitch";

test("heat pitch shows recorded activity and accessible empty states", () => {
  const cells = Array<number>(48).fill(0);
  const empty = renderToStaticMarkup(React.createElement(MatchHeatPitch, { cells, count: 0, label: "Home" }));
  assert.match(empty, /Home: 0 recorded actions/);
  assert.doesNotMatch(empty, /<ellipse/);
  cells[7] = 3;
  const active = renderToStaticMarkup(React.createElement(MatchHeatPitch, { cells, count: 3, label: "Away" }));
  assert.match(active, /Away: 3 recorded actions/);
  assert.match(active, /<ellipse/);
  assert.doesNotMatch(active, /NaN|undefined/);
});
