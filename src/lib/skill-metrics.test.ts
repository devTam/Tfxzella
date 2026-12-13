import {describe,expect,it} from "vitest";
import {checklistCompletion,excursionMetrics,processScore,reviewCompleteness} from "./skill-metrics";

describe("skill metrics",()=>{
  it("scores process independently from pnl",()=>expect(processScore({followedPlan:true,qualityGrade:"A",checkedRules:["Wait"],playbook:{entryChecklist:["Wait"]}})).toBe(100));
  it("measures review completion",()=>expect(reviewCompleteness({qualityGrade:"A",followedPlan:true,lesson:"Wait",entryConditions:"Confirmed",stopPlan:"Invalidation",targetPlan:"Liquidity"})).toBe(100));
  it("counts only recorded review fields, including an off-plan answer",()=>{
    expect(reviewCompleteness({qualityGrade:null,followedPlan:false,lesson:"  ",entryConditions:null,stopPlan:null,targetPlan:null})).toBe(17);
  });
  it("does not penalize missing legacy inputs or absent strategy rules",()=>{
    expect(processScore({followedPlan:true,qualityGrade:"A",checkedRules:[],playbook:null})).toBe(100);
    expect(processScore({followedPlan:null,qualityGrade:null,checkedRules:[],playbook:null})).toBeNull();
  });
  it("ignores duplicate and unrelated checks and distinguishes no checklist",()=>{
    const trade={followedPlan:null,qualityGrade:null,checkedRules:["Wait","Wait","Old rule"],playbook:{entryChecklist:["Wait","Wait","Confirm",""]}};
    expect(checklistCompletion(trade)).toBe(50);
    expect(processScore(trade)).toBe(50);
    expect(checklistCompletion({...trade,playbook:null})).toBeNull();
  });
  it("calculates long excursion and exit efficiency",()=>expect(excursionMetrics({direction:"LONG",averageEntry:100,averageExit:108,maximumFavorablePrice:110,maximumAdversePrice:98})).toEqual({mfePoints:10,maePoints:2,exitEfficiency:80}));
  it("calculates short excursion",()=>expect(excursionMetrics({direction:"SHORT",averageEntry:100,averageExit:94,maximumFavorablePrice:92,maximumAdversePrice:103})).toEqual({mfePoints:8,maePoints:3,exitEfficiency:75}));
});
