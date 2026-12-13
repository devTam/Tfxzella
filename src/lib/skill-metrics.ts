type ProcessTrade={
  followedPlan:boolean|null;qualityGrade:string|null;checkedRules:string[];
  playbook:{entryChecklist:unknown}|null;
};

export function processScore(trade:ProcessTrade){
  let earned=0,possible=0;
  if(trade.followedPlan!==null){possible+=35;if(trade.followedPlan)earned+=35}
  if(trade.qualityGrade){possible+=25;earned+=trade.qualityGrade==="A"?25:trade.qualityGrade==="B"?17:trade.qualityGrade==="C"?8:0}
  const completion=checklistCompletion(trade);
  if(completion!==null){possible+=25;earned+=25*completion/100}
  return possible?Math.round(earned/possible*100):null;
}

export function reviewCompleteness(trade:{qualityGrade:string|null;followedPlan:boolean|null;lesson:string|null;entryConditions:string|null;stopPlan:string|null;targetPlan:string|null}){
  const fields=[Boolean(trade.qualityGrade),trade.followedPlan!==null,...[trade.entryConditions,trade.stopPlan,trade.targetPlan,trade.lesson].map(value=>Boolean(value?.trim()))];
  return Math.round(fields.filter(Boolean).length/fields.length*100);
}

export function checklistCompletion(trade:ProcessTrade){
  const rules=Array.isArray(trade.playbook?.entryChecklist)?[...new Set(trade.playbook.entryChecklist.filter((rule):rule is string=>typeof rule==="string"&&Boolean(rule.trim())))]:[];
  return rules.length?rules.filter(rule=>trade.checkedRules.includes(rule)).length/rules.length*100:null;
}

export function excursionMetrics(trade:{direction:"LONG"|"SHORT";averageEntry:unknown;averageExit:unknown;maximumFavorablePrice:unknown;maximumAdversePrice:unknown}){
  const entry=Number(trade.averageEntry),exit=Number(trade.averageExit),favorable=Number(trade.maximumFavorablePrice),adverse=Number(trade.maximumAdversePrice),sign=trade.direction==="LONG"?1:-1;
  const mfe=Number.isFinite(favorable)&&favorable>0?Math.max(0,(favorable-entry)*sign):null;
  const mae=Number.isFinite(adverse)&&adverse>0?Math.max(0,(entry-adverse)*sign):null;
  const captured=mfe&&Number.isFinite(exit)?Math.max(0,Math.min(100,(exit-entry)*sign/mfe*100)):null;
  return {mfePoints:mfe,maePoints:mae,exitEfficiency:captured};
}

export function minutesBetween(earlier:Date,later:Date){return Math.max(0,(later.getTime()-earlier.getTime())/60_000)}
