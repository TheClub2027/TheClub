import assert from "node:assert/strict";
import test from "node:test";
import {FORMATION_OPTIONS,getFormationSlots,getTacticalPressInterceptionChance,getTacticalPossessionActionCount,rankLivePassCandidates,type TacticalPhasePlan} from "./game";
test("all formations supply a legal XI for every phase combination",()=>{
 const build:TacticalPhasePlan["onBall"][]=["Patient build-up","Quick combinations","Direct play","Play through the press","Overload the flanks","Switch play early"];
 const change:TacticalPhasePlan["transition"][]=["Counter-press","Counter-attack","Regroup","Hold shape","Release quickly","Secure possession"];
 const defend:TacticalPhasePlan["offBall"][]=["High press","Mid block","Low block","Press on goal kicks","Force play wide","Protect the centre"];
 let count=0;
 for(const formation of FORMATION_OPTIONS){
 const slots=getFormationSlots(formation);
 assert.equal(slots.length,11,formation);
 assert.equal(slots.filter(p=>p==="GK").length,1);
 const players=slots.map((position,i)=>({position,id:String(i),x:10+7*i,y:8+11*(i%5)}));
 for(const onBall of build)for(const transition of change)for(const offBall of defend){
 const plan={onBall,transition,offBall};
 const odds=getTacticalPressInterceptionChance({plan,pressingIntensity:65,defensiveLine:55,defensiveCompactness:55,nearestDefenderDistance:10});
 assert.ok(odds>=0&&odds<=1);
 for(const direction of [-1,1] as const){
 const order=rankLivePassCandidates(players[5],players.filter(p=>p.id!=="5"),plan,direction,32,true);
 assert.ok(order.length&&players.some(p=>p.id===order[0].id));
 }
 assert.ok(getTacticalPossessionActionCount(()=>0.5,true,plan,75)>0);
 count++;
 }}
 console.log({formations:FORMATION_OPTIONS.length,combinations:count});
});
