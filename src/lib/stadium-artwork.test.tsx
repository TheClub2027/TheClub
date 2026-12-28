import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ClubBroadcastArtwork from "../app/club-broadcast-artwork";
import ClubGroundArtwork from "../app/club-ground-artwork";

const club = {id:"rail-test",name:"Plymouth Sound",colors:["#148d80","#e2b755"],stadium:{name:"Plymouth Lane",capacity:18000,tiers:2,floodlights:4,siteSetting:"Railway quarter",standNames:{north:"Harrison Stand",south:"Dock End",east:"Foundry Stand"}}} as any;
const draft = {...club.stadium,standTiers:{north:2,east:1,south:2,west:1},standDesigns:{north:"steel-truss",east:"heritage-pavilion",south:"steel-truss",west:"heritage-pavilion"},standSeatColors:{north:"#148d80",south:"#148d80",east:"#e2b755",west:"#148d80"},standFacades:{north:"Brick & stone",east:"Curtain glass",south:"Brick & stone",west:"Ribbed metal"},standRoofs:{north:"Lattice roof",east:"Flat canopy",south:"Flat canopy",west:"Flat canopy"},cornerStands:{northWest:true,northEast:true,southWest:false,southEast:false}} as any;

test("stadium views render saved identity, colours and site at responsive aspect ratios", () => {
  const broadcast = renderToStaticMarkup(React.createElement(ClubBroadcastArtwork,{club,draft}));
  const ground = renderToStaticMarkup(React.createElement(ClubGroundArtwork,{club}));
  assert.match(broadcast,/HARRISON STAND/);
  assert.match(ground,/DOCK END/);
  assert.match(ground,/FOUNDRY STAND/);
  assert.equal((ground.match(/data-mounted-club-crest="true"/g) ?? []).length, 1);
  for (const svg of [broadcast,ground]) {
    assert.match(svg,/#148d80/);
    assert.doesNotMatch(svg,/NaN|Infinity|undefined/);
    assert.match(svg,/viewBox="0 0 (1000 560|640 345)"/);
  }
  const open = renderToStaticMarkup(React.createElement(ClubBroadcastArtwork,{club,draft:{...draft,cornerStands:{northWest:false,northEast:false,southWest:false,southEast:false}}}));
  assert.notEqual(broadcast,open);
  const connectedClub = {...club, stadium: {...club.stadium, ...draft}};
  const connected = renderToStaticMarkup(React.createElement(ClubGroundArtwork,{club:connectedClub}));
  assert.match(connected,/data-stadium-corner="northWest"/);
  assert.doesNotMatch(connected,/data-stadium-corner="southWest"/);
  assert.match(broadcast,/data-stadium-corner="northEast"/);
  assert.match(broadcast,/data-stadium-concourse="1"/);
  assert.match(broadcast,/data-stadium-sign="east"/);
  assert.match(broadcast,/FOUNDRY STAND/);
  const openRoof = renderToStaticMarkup(React.createElement(ClubBroadcastArtwork,{club,draft:{...draft,standRoofs:{...draft.standRoofs,north:"Open sky"}}}));
  assert.match(openRoof,/HARRISON STAND/);
  assert.doesNotMatch(openRoof,/data-stadium-roof="Lattice roof"/);
  const other = renderToStaticMarkup(React.createElement(ClubGroundArtwork,{club:{...connectedClub,id:"other-ground",stadium:{...connectedClub.stadium,siteSetting:"Parkland"}}}));
  assert.notEqual(connected,other);
});
