import test from "node:test";
import assert from "node:assert/strict";
import { filterPerformanceEvidence, playerPerformanceHistory } from "./player-performance-history";
import { positionMatchEvidence } from "./position-match-evidence";
import { matchesRecruitmentStatistics, EMPTY_STATISTICS_FILTER } from "./recruitment-statistics";
import { followUpDate, publishDueMediaStories, storyFollowUp, relatedMediaStories } from "./media-storylines";
import { estimateScoutingReport } from "./scouting-estimates";
import { contextualMediaQuestions } from "./contextual-media";
import type { Career, Fixture, MatchEvent, NewsItem } from "./game";

test("historical evidence respects starts, substitutions and missing data", () => {
  const f = { id:"f", played:true, date:"2026-08-01", season:2026, homeClubId:"a", awayClubId:"b",
    homePlayerIds:["p"], homeStartingPlayerIds:[], awayStartingPlayerIds:[],
    events:[{id:"s",type:"substitution",playerId:"p",minute:60}],
    playerAnalysisContext:{p:{position:"MID",managerId:"m",opponentReputation:70}} } as unknown as Fixture;
  const career = {fixtures:[f],season:2026} as Career;
  const rows = playerPerformanceHistory(career,"p","Last 5","All","All");
  assert.equal(rows[0].minutes,30);
  assert.equal(filterPerformanceEvidence(rows,{minimumMinutes:30,position:"MID",manager:"m",strongerThan:60}).length,1);
  assert.equal(filterPerformanceEvidence(rows,{minimumMinutes:31,position:"All",manager:"All",strongerThan:null}).length,0);
  const old = {...f,homeStartingPlayerIds:undefined,awayStartingPlayerIds:undefined,events:[]};
  assert.equal(playerPerformanceHistory({...career,fixtures:[old]},"p","Last 5","All","All")[0].minutes,null);
});

test("position analysis links only recorded shot assists and rotates attack direction", () => {
  const events: MatchEvent[] = [
    {id:"p",type:"pass",minute:10,clubId:"a",playerId:"x",passOutcome:"completed",passStartX:40,passStartY:50,x:65,y:50,description:""},
    {id:"s",type:"shot",minute:11,clubId:"a",playerId:"y",keyPassId:"p",expectedGoals:.25,shotOutcome:"saved",description:""}
  ];
  const rows = new Map(positionMatchEvidence(events,"x","MID",{isHome:true}));
  assert.equal(rows.get("Shot assists"),1);
  assert.equal(rows.get("Expected assists"),"0.25");
  assert.equal(rows.get("Progressive passes"),1);
  assert.equal(new Map(positionMatchEvidence(events,"x","MID",{isHome:false})).get("Progressive passes"),0);
});

test("opportunity and league filters require evidence", () => {
  const p = {age:24,contractYears:1,wage:5000,seasonStats:{goals:8,minutes:900}};
  assert.equal(matchesRecruitmentStatistics(p,{...EMPTY_STATISTICS_FILTER,aboveAverage:"on"},true,5000,100000,{goalsPer90:.4}),true);
  assert.equal(matchesRecruitmentStatistics(p,{...EMPTY_STATISTICS_FILTER,aboveAverage:"on"},true,5000,100000),false);
  assert.equal(matchesRecruitmentStatistics(p,{...EMPTY_STATISTICS_FILTER,valueOpportunity:"on"},false,5000,100000,{ability:70}),false);
});

test("media follow-ups publish once on their scheduled date", () => {
  const article = {id:"a",date:"01 Aug",type:"press",headline:"Club statement",body:"",source:"Touchline Wire"} as NewsItem;
  const follow = storyFollowUp(article,"Request correction","04 Aug","club")!;
  const queue = [{dueDate:followUpDate("2026-08-01",3),article:follow}];
  assert.equal(publishDueMediaStories(queue,"2026-08-03",[]).due.length,0);
  assert.equal(publishDueMediaStories(queue,"2026-08-04",[]).due.length,1);
  assert.equal(publishDueMediaStories(queue,"2026-08-04",[follow]).due.length,0);
  assert.equal(relatedMediaStories(article,[follow]).length,1);
  assert.equal(storyFollowUp(article,"No comment","04 Aug","club"),null);
});

test("scout assessments and interviews include contextual evidence", () => {
  const report = estimateScoutingReport({playerId:"p",clubId:"c",assignment:1,ability:60,potential:70,
    value:100000,scoutQuality:70,age:20,position:"GK",attributes:{handling:40,reflexes:45,commandOfArea:42},
    character:{professionalism:80,adaptability:65}});
  assert.equal(report.recommendation,"Pass");
  assert.match(report.characterAssessment!,/Professionalism/);
  assert.ok(contextualMediaQuestions("Retirement","Player").length >= 4);
  assert.ok(contextualMediaQuestions("Emergency","Player").length >= 4);
});
