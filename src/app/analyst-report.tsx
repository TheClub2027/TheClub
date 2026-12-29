import {useRef,useState} from "react";
import {type Career, getMatchPreparation,getOppositionTacticalAdvice,setMatchPreparation,
  getSetPiecePlan,setSetPieceSelection,prepareSystemChange,setOppositionInstruction,tacticalPhasePlanForStyle} from "@/lib/game";

type Props={career:Career;setCareer:(next:Career)=>void};
export function AnalystReport(props:Props){
 const dialog=useRef<HTMLDialogElement>(null);
 const [visible,show]=useState(false);
 return <><button className="button button-primary" onClick={()=>{show(true);dialog.current?.showModal()}}>Open analyst report</button>
 <dialog ref={dialog} className="analyst-file" aria-label="Opposition analyst report" onClose={()=>show(false)}>
 <form method="dialog"><button className="button button-secondary">Close report</button></form>
 {visible&&<Brief {...props}/>}</dialog></>;
}
function Brief({career,setCareer}:Props){
 const prep=getMatchPreparation(career),a=getOppositionTacticalAdvice(career);
 const [notice,setNotice]=useState("");
 if(!prep?.report||!a)return <p>No upcoming fixture.</p>;
 const r=prep.report, team=prep.opponent;
 const pieces=getSetPiecePlan(career);
 const high=r.opponentStyle==="High press",sit=r.opponentStyle==="Counter attack";
 const corner=high?"Near-post dart":"Far-post overload";
 const free=high?"Whipped delivery":sit?"Direct shot":"Short combination";
 const target=r.rankedOpponents?.at(-1);
 const best=r.rankedOpponents?.[0];
 function action(title:string,why:string,setting:string,applied:boolean,change:()=>Career){
 return <article><small>{title}</small><h3>{setting}</h3><p>{why}</p>
 <button className="button button-secondary" disabled={applied||!!career.activeMatch} onClick={()=>{
 const next=change();if(next!==career){setCareer(next);setNotice(title+" updated · "+setting)}
 }}>{applied?"In place":"Apply "+title.toLowerCase()}</button></article>
 }
 const sliders=(patch:Partial<Career>)=>prepareSystemChange(career,{...career,...patch,activeTacticalSystemId:null});
 return <><small>STAFF ANALYSIS · INCLUDED</small><h2>{team.name}</h2>
 <p>Forecast · {r.opponentFormation} · {r.opponentStyle} · {r.opponentMentality} · {r.opponentConfidence}% confidence</p>
 <p>{r.opponentTacticalSampleSize? r.opponentTacticalSampleSize+" recorded setups.":"No recorded setup yet. Based on the club’s usual approach."} {r.opponentPattern}</p>
 <p>Recent form · {r.opponentForm.join("  ")||"No results yet"} {r.opponentStatsSampleSize?" · "+r.opponentAveragePossession+"% possession · "+r.opponentAverageShots+" shots · "+r.opponentAverageShotsOnTarget+" on target per match":""}</p>
 <p>Likely starters · {r.opponentObservedPlayers?.filter(p=>p.currentClubId===team.id).map(p=>p.playerName).join(", ")||"No lineup evidence yet"}</p>
 <p>Recent goal contributions · {r.opponentKeyPlayers?.map(p=>p.playerName+" ("+p.goals+" goals, "+p.assists+" assists)").join(" · ")||"No recorded contributions"}</p>
 <p role="status">{notice||"Each change applies immediately to your current plan. You can edit it in Tactics."}</p>
 <div className="analyst-grid">
 {action("Formation",r.opponentStrength+" Check player roles after reshaping your XI.",a.formation,career.formation===a.formation,()=>sliders({formation:a.formation}))}
 {action("Style",r.opponentWeakness+" Updates the three phases of play.",a.style,career.style===a.style&&JSON.stringify(career.tacticalPhasePlan)===JSON.stringify(tacticalPhasePlanForStyle(a.style)),()=>sliders({style:a.style,tacticalPhasePlan:tacticalPhasePlanForStyle(a.style)}))}
 {action("Defending",sit?"Leave cover for runners behind.":"Coordinate the defensive line with the first press.","Press "+a.pressingIntensity+" · Line "+a.defensiveLine,career.pressingIntensity===a.pressingIntensity&&career.defensiveLine===a.defensiveLine,()=>sliders({pressingIntensity:a.pressingIntensity,defensiveLine:a.defensiveLine}))}
 {action("Build-up",high?"Release the ball before pressure arrives.":"Move their midfield before playing forward.","Tempo "+a.passingTempo+" · Width "+a.attackingWidth,career.passingTempo===a.passingTempo&&career.attackingWidth===a.attackingWidth,()=>sliders({passingTempo:a.passingTempo,attackingWidth:a.attackingWidth}))}
 {action("Rehearsal","Prepare for the opponent’s expected approach in training.",a.plan,prep.plan===a.plan,()=>setMatchPreparation(career,a.plan))}
 {[best,target].map((p,i)=>{
 if(!p||i&&p===best)return null;
 const old=career.oppositionInstructions?.[team.id]?.[p.id];
 return <div key={p.id}>{action(i?"Target pressure":"Threat control",(i?"Lowest estimated outfield rating. Test their first touch.":"Highest estimated outfield rating. Close them down early.")+" Staff estimate "+p.estimate+" ± "+r.ratingMargin+" · "+r.rankingBasis,"Press "+p.name+" · "+p.position,!!old?.press,()=>setOppositionInstruction(career,team.id,p.id,{forceFoot:"Either",...old,press:true}))}</div>
 })}
 {action("Corners",high?"Attack the first delivery before they break out.":"Draw markers towards the ball and attack the back post.",corner,pieces.cornerRoutine===corner,()=>setSetPieceSelection(career,"cornerRoutine",corner))}
 {action("Free kicks",high?"Deliver before the line resets.":sit?"Test the keeper from shooting range.":"Create a new passing angle.",free,pieces.freeKickRoutine===free,()=>setSetPieceSelection(career,"freeKickRoutine",free))}
 </div></>
}
