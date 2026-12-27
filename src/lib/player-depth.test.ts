import test from "node:test";
import assert from "node:assert/strict";
import { positionAttributePriorities, positionAttributeReview, ATTRIBUTE_GROUPS } from "./position-attributes";
import { getGroundSignature } from "./ground-signature";
import { searchWorldDatabase, getWorldPlayerDetails } from "./world-database";

test("position priorities highlight distinct keeper and striker attributes",()=>{
  const keeper=positionAttributePriorities({position:"GK"});
  const striker=positionAttributePriorities({position:"FWD",detailedPositionProficiency:{ST:90}});
  assert.ok(keeper.keys.includes("handling"));
  assert.ok(striker.keys.includes("finishing"));
  assert.ok(!striker.keys.includes("handling"));
  const review=positionAttributeReview({position:"FWD"},k=>k==="finishing"?90:60);
  assert.equal(review.strength,"finishing");
  assert.equal(review.score,66);
  assert.equal(ATTRIBUTE_GROUPS.flatMap(g=>g.items).length,22);
});
test("ground signatures retain architecture and vary by club",()=>{
  const a=getGroundSignature("a","Clocktower brick","Dense terraces");
  assert.equal(a.name,"Clocktower quarter");
  assert.deepEqual(a,getGroundSignature("a","Clocktower brick","Dense terraces"));
  assert.notEqual(a.seed,getGroundSignature("b","Clocktower brick").seed);
});
test("ranked market respects interest, geography and valuation order",()=>{
  const result=searchWorldDatabase("","All players",0,12,{sort:"value",direction:-1,continent:"Europe",nationality:"France",marketInterest:p=>p.overall>=65});
  assert.ok(result.total>0);
  for(const listing of result.players) {
    assert.equal(listing.continent,"Europe");
    assert.equal(listing.nationality,"France");
    assert.ok(getWorldPlayerDetails(listing.id)!.overall>=65);
  }
  const fees=result.players.map(p=>getWorldPlayerDetails(p.id)!.value);
  assert.ok(fees.every((v,i)=>i===0 || v<=fees[i-1]+16000));
});

test("ranked market supports text, club exclusion and alternative position analysis",()=>{
  const result=searchWorldDatabase("","All players",0,5,{sort:"value",direction:-1,nationality:"France",nameQuery:"a",excludeClubId:"test-club"});
  assert.ok(result.total>0);
  assert.ok(result.players.every(p=>p.name.toLowerCase().includes("a") && p.nationality==="France" && p.clubId!=="test-club"));
  const review=positionAttributeReview({position:"DEF"},k=>k==="finishing"?90:50,"ST");
  assert.equal(review.position,"ST"); assert.equal(review.strength,"finishing");
});
