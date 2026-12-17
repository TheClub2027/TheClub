import test from "node:test";
import assert from "node:assert/strict";
import { broadcastPhotoViewportPoint, getBroadcastPhotoProfile } from "./broadcast-photo-projection";
import { broadcastViewportPoint, projectBroadcastGround, stadiumBroadcastSeed } from "./broadcast-projection";

test("broadcast pitch remains inside the image on phone, laptop and desktop", () => {
  for (const [w,h] of [[390,210],[1024,350],[1920,600]]) for (const profile of ["terrace","roofed"] as const) {
    const farLeft = broadcastPhotoViewportPoint(-52.5,-34,w,h,profile);
    const farRight = broadcastPhotoViewportPoint(52.5,-34,w,h,profile);
    const nearLeft = broadcastPhotoViewportPoint(-52.5,34,w,h,profile);
    const nearRight = broadcastPhotoViewportPoint(52.5,34,w,h,profile);
    assert.ok(farLeft.left > nearLeft.left && farRight.left < nearRight.left);
    assert.ok(farLeft.top < nearLeft.top && nearRight.left <= w && nearRight.top <= h);
    assert.ok(Math.abs(broadcastPhotoViewportPoint(0,0,w,h,profile).left - w/2) < .001);
  }
});

test("club ground plans have stable identities and project players onto the pitch", () => {
  assert.equal(stadiumBroadcastSeed("club-a"),stadiumBroadcastSeed("club-a"));
  assert.notEqual(stadiumBroadcastSeed("club-a"),stadiumBroadcastSeed("club-b"));
  for (const [w,h] of [[390,210],[1024,350],[1920,600]]) {
    const p=broadcastViewportPoint(0,0,w,h);
    assert.ok(Math.abs(p.left-w/2)<.001 && p.top>0 && p.top<h);
  }
  assert.ok(projectBroadcastGround(0,34).y > projectBroadcastGround(0,-34).y);
});

test("stand camera keeps touchline anchors and ball inside the image at every viewport", () => {
  for (const profile of ["local", "civic", "terrace", "roofed"] as const) {
    for (const [width, height] of [[390, 220], [1024, 576], [1672, 941]]) {
      const scale = Math.min(width / 1672, height / 941);
      const far = broadcastPhotoViewportPoint(-52.5, -34, width, height, profile);
      const near = broadcastPhotoViewportPoint(52.5, 34, width, height, profile);
      const inset = profile === "civic" ? .065 : profile === "local" ? .12 : .184;
      assert.ok(Math.abs(far.left - ((width - 1672 * scale) / 2 + inset * 1672 * scale)) < .001);
      assert.ok(Math.abs(near.top - ((height - 941 * scale) / 2 + (profile === "civic" ? .79 : profile === "local" ? .83 : .835) * 941 * scale)) < .001);
      for (const x of [-52.5, 0, 52.5]) for (const z of [-34, 0, 34]) {
        const point = broadcastPhotoViewportPoint(x, z, width, height, profile);
        assert.ok(point.left >= 0 && point.left <= width && point.top >= 0 && point.top <= height);
      }
    }
  }
});

test("camera selection reflects the saved ground's scale and architecture", () => {
  const standTiers = { north: 1, east: 1, south: 1, west: 1 };
  assert.equal(getBroadcastPhotoProfile({ capacity: 4000, architecture: "Clocktower brick", standTiers }), "local");
  assert.equal(getBroadcastPhotoProfile({ capacity: 8000, architecture: "Civic colonnade", standTiers }), "civic");
  assert.equal(getBroadcastPhotoProfile({ capacity: 10000, architecture: "Railway truss", standTiers }), "terrace");
  assert.equal(getBroadcastPhotoProfile({ capacity: 30000, architecture: "Civic colonnade", standTiers }), "roofed");
});
