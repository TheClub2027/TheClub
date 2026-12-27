import test from "node:test";
import assert from "node:assert/strict";
import { applyCommandIdentity, commandAssessment, commandPriorityEffects, normalizeCharter, normalizeRehearsal, setCommandRehearsal } from "./tactical-command";
import type { Career } from "./game";

function sample(): Career {
  return { clubId:"club", manager:"Alex", style:"Balanced", formation:"4-3-3", lineup:["p"],
    players:[{id:"p",name:"Player",position:"DEF",condition:95,roleFamiliarity:60}],
    tacticalFamiliarity:65, phasePlayerPlans:{} } as unknown as Career;
}
test("charters and rehearsal selections validate and cap saved data",()=>{
  assert.equal(normalizeCharter({identity:"invalid"}),undefined);
  assert.deepEqual(normalizeCharter({identity:"Hunt",priority:"bad"}),{identity:"Hunt",priority:"Balanced"});
  assert.deepEqual(normalizeRehearsal({fixtureId:"f",drills:["Hunt","Hunt","bad","Build","Rest"]}),{fixtureId:"f",drills:["Hunt","Build"]});
  assert.equal(normalizeRehearsal({drills:[]}),undefined);
});
test("charter changes team settings and alignment without mutating the original",()=>{
  const original=sample(), next=applyCommandIdentity(original,"Hunt");
  assert.equal(original.tacticalCharter,undefined);
  assert.equal(next.style,"High press");
  assert.equal(commandAssessment(next).alignment,100);
  assert.equal(commandAssessment({...next,pressingIntensity:10}).alignment! < 100,true);
  assert.equal(applyCommandIdentity({...original,unemployed:true},"Hunt").style,"Balanced");
  assert.ok(commandPriorityEffects({...next,tacticalCharter:{identity:"Hunt",priority:"Chance creation"}}).shot>0);
});
test("rehearsals apply only to their fixture and account for load",()=>{
  const base=sample(), next=setCommandRehearsal(base,"f",["Hunt","Release"]);
  const targeted=commandAssessment(next,"f","Press their build-up",7);
  assert.equal(targeted.load,6);
  assert.equal(targeted.targeted,true);
  assert.ok(targeted.rehearsalImpact>0);
  assert.equal(commandAssessment(next,"other","Press their build-up").rehearsalImpact,0);
  assert.ok(commandAssessment(next,"f","Press their build-up",0).rehearsalImpact < targeted.rehearsalImpact);
  assert.equal(setCommandRehearsal({...base,unemployed:true},"f",["Build"]).commandRehearsal,undefined);
});
