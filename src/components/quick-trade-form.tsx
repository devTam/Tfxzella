"use client";
import { StrategyRules } from "@/components/strategy-fields";
import { EconomicNewsField } from "@/components/economic-news-field";
import { TradeVideoField } from "@/components/trade-video-field";
import Link from "next/link";
import { workflowHref } from "@/lib/workflow";
import { useState } from "react";
import { createTrade } from "@/app/actions";
import { useInstrumentFields } from "@/components/instrument-fields";
import { TradeScreenshots } from "@/components/trade-screenshots";
import { calculateCommission, TRADEIFY_ROUND_TRIP } from "@/lib/fees";
import { SubmitButton } from "@/components/confirm-submit-button";
import { MistakeFields } from "@/components/mistake-fields";
import { backtestRiskReward } from "@/lib/backtest-risk";
import { duration, money } from "@/lib/format";
import { fromNewYorkTime } from "@/lib/time";
import { planForTradingDay } from "@/lib/plans";

type Account={id:string;name:string;currency:string};
type Option={id:string;name:string;color?:string;entryChecklist?:unknown;isActive?:boolean};
type DailyPlan={id:string;accountId:string;planDate:string;playbookId:string|null;marketBias:string|null;drawOnLiquidity:string|null;thesis:string|null;riskBudget:string|null;maxTrades:number|null;newsOnDay:string|null};

export function QuickTradeForm({accounts,playbooks,plans,initialDate,initialEntryTime,initialExitTime,source="LIVE",backtestSessionId,initialAccount}:{initialAccount?:string;accounts:Account[];playbooks:Option[];plans:DailyPlan[];tags:Option[];initialDate:string;initialEntryTime:string;initialExitTime:string;source?:"LIVE"|"BACKTEST";backtestSessionId?:string}){
  const instrument = useInstrumentFields();
  const initialAccountId=accounts.find(account=>account.id===initialAccount)?.id||accounts[0]?.id||"",initialPlan=planForTradingDay(plans,initialAccountId,initialDate);
  const [direction,setDirection]=useState<"LONG"|"SHORT">("LONG"),[accountId,setAccountId]=useState(initialAccountId),[date,setDate]=useState(initialDate),[entryTime,setEntryTime]=useState(initialEntryTime),[exitTime,setExitTime]=useState(initialExitTime),[preview,setPreview]=useState<number|null>(null),[levelPoints,setLevelPoints]=useState<{stop:number|null;target:number|null}>({stop:null,target:null}),[rewardRisk,setRewardRisk]=useState<string|null>(null),[planId,setPlanId]=useState(initialPlan?.id||""),[playbookId,setPlaybookId]=useState(initialPlan?.playbookId||""),[feeSchedule,setFeeSchedule]=useState("TRADEIFY");
  const matchingPlans=plans.filter(plan=>plan.accountId===accountId&&plan.planDate===date),selectedPlan=matchingPlans.find(plan=>plan.id===planId);
  const selectedPlaybook=playbooks.find(playbook=>playbook.id===playbookId);
  function selectPlanFor(nextAccountId:string,nextDate:string){const plan=planForTradingDay(plans,nextAccountId,nextDate);setPlanId(plan?.id||"");setPlaybookId(plan?.playbookId||"")}
  function recalculate(form:HTMLFormElement,nextDirection=direction,nextSchedule=feeSchedule,autoFees=false){let data=new FormData(form);const quantity=Number(data.get("quantity")),symbol=String(data.get("symbol")||"").trim().toUpperCase(),rate=nextSchedule==="TRADEIFY"?TRADEIFY_ROUND_TRIP[symbol]:undefined,feesInput=form.elements.namedItem("fees") as HTMLInputElement;if(autoFees&&rate!==undefined&&quantity>0){feesInput.value=calculateCommission(nextSchedule,symbol,quantity).toFixed(2);data=new FormData(form)}const entry=Number(data.get("entry")),exit=Number(data.get("exit")),stop=Number(data.get("stopPrice")),target=Number(data.get("targetPrice")),multiplier=Number(data.get("multiplier")),fees=Number(data.get("fees")||0);if([entry,exit,quantity,multiplier,fees].every(Number.isFinite)&&entry>0&&exit>0&&quantity>0&&multiplier>0)setPreview((nextDirection==="LONG"?exit-entry:entry-exit)*quantity*multiplier-fees);else setPreview(null);setLevelPoints({stop:entry>0&&stop>0?Math.abs(entry-stop):null,target:entry>0&&target>0?Math.abs(target-entry):null});const ratio=backtestRiskReward({entry:entry||null,stop:stop||null,target:target||null,exit:exit||null,direction:nextDirection});setRewardRisk(ratio?`1:${ratio.ratio.toFixed(2)}`:null)}
  function setQuantity(form:HTMLFormElement,value:number){const input=form.elements.namedItem("quantity") as HTMLInputElement;input.value=String(value);input.dispatchEvent(new Event("input",{bubbles:true}))}
  return <form action={createTrade} className="card form-grid quick-trade" onInput={event=>{const target=event.target;if(target instanceof HTMLInputElement&&["symbol","quantity","entry","exit","stopPrice","targetPrice","multiplier","fees","assetClass"].includes(target.name))recalculate(event.currentTarget,direction,feeSchedule,["symbol","quantity"].includes(target.name))}}>
    <input type="hidden" name="source" value={source}/>{backtestSessionId?<input type="hidden" name="backtestSessionId" value={backtestSessionId}/>:null}
    <div className="full trade-context"><span className="eyebrow">Your session context</span>{selectedPlan?<><p><b>{selectedPlan.marketBias||"Neutral"} bias</b> · {selectedPlan.thesis||"No thesis recorded"}</p><p><b>DOL:</b> {selectedPlan.drawOnLiquidity||"Not recorded"}</p><p className="help">Risk budget: {selectedPlan.riskBudget||"Not set"} · Maximum trades: {selectedPlan.maxTrades??"Not set"}</p><Link href={`/app/plans/${selectedPlan.id}`} target="_blank" rel="noreferrer">View expectation charts ↗</Link></>:<p>No daily bias for this account and day. <Link href={workflowHref("/app/plans",accountId,date)} target="_blank" rel="noreferrer">Prepare one in a new tab ↗</Link></p>}</div>
    <Field label="Trading day (New York)"><input type="date" value={date} onChange={event=>{const nextDate=event.target.value;setDate(nextDate);selectPlanFor(accountId,nextDate)}} required/></Field><Field label="Entry time (New York)"><input type="time" value={entryTime} onChange={event=>setEntryTime(event.target.value)} required/></Field><Field label="Exit time (New York)"><input type="time" value={exitTime} onChange={event=>setExitTime(event.target.value)} required/></Field>
    <input type="hidden" name="openedAt" value={`${date}T${entryTime}`}/><input type="hidden" name="closedAt" value={`${date}T${exitTime}`}/>
    <div className="field full"><label>Direction</label><div className="segmented"><button type="button" className={direction==="LONG"?"active":""} onClick={event=>{setDirection("LONG");recalculate(event.currentTarget.form!,"LONG")}}>Long</button><button type="button" className={direction==="SHORT"?"active":""} onClick={event=>{setDirection("SHORT");recalculate(event.currentTarget.form!,"SHORT")}}>Short</button></div><input type="hidden" name="direction" value={direction}/></div>
    <Field label="Account"><select name="accountId" value={accountId} onChange={event=>{const nextAccountId=event.target.value;setAccountId(nextAccountId);selectPlanFor(nextAccountId,date)}} required>{accounts.map(account=><option key={account.id} value={account.id}>{account.name} · {account.currency}</option>)}</select></Field>{instrument.symbolField}
    <div className="field"><label>Quantity</label><input name="quantity" type="number" min="0.00000001" step="any" defaultValue="5" required/><div className="quick-picks">{[1,2,5,10].map(quantity=><button type="button" key={quantity} onClick={event=>setQuantity(event.currentTarget.form!,quantity)}>{quantity}</button>)}</div></div>
      <Field label="Daily plan"><select name="planId" value={planId} onChange={event=>{const id=event.target.value,plan=matchingPlans.find(item=>item.id===id);setPlanId(id);if(plan?.playbookId)setPlaybookId(plan.playbookId)}}><option value="">No daily plan</option>{matchingPlans.map(plan=><option key={plan.id} value={plan.id}>{plan.marketBias||"Neutral"} plan{plan.thesis?` · ${plan.thesis.slice(0,45)}`:""}</option>)}</select><span className="help">{matchingPlans.length?selectedPlan?.thesis||"Choose the plan prepared for this account and date.":"No daily plan exists for this account and trading day."}</span></Field>
      <Field label="Strategy"><select name="playbookId" value={playbookId} onChange={event=>setPlaybookId(event.target.value)}><option value="">Off-plan / no strategy</option>{playbooks.map(playbook=><option key={playbook.id} value={playbook.id}>{playbook.name}{playbook.isActive===false?" · archived":""}</option>)}</select></Field>
    <Field label="Entry price"><input name="entry" type="number" inputMode="decimal" min="0.00000001" step="any" autoFocus required/></Field><Field label="Exit price"><input name="exit" type="number" inputMode="decimal" min="0.00000001" step="any" required/></Field>
    <Field label="Stop loss price"><input name="stopPrice" type="number" inputMode="decimal" min="0.00000001" step="any"/><span className="help">{levelPoints.stop===null?"Optional":`${levelPoints.stop.toLocaleString(undefined,{maximumFractionDigits:8})} points from entry`}</span></Field><Field label="Take profit price"><input name="targetPrice" type="number" inputMode="decimal" min="0.00000001" step="any"/><span className="help">{levelPoints.target===null?"Optional":`${levelPoints.target.toLocaleString(undefined,{maximumFractionDigits:8})} points from entry`}</span></Field>
    <Field label="Fee schedule"><select name="feeSchedule" value={feeSchedule} onChange={event=>{setFeeSchedule(event.target.value);recalculate(event.currentTarget.form!,direction,event.target.value,true)}}><option value="TRADEIFY">Tradeify</option><option value="MANUAL">Manual</option></select><span className="help">Tradeify MNQ: $1.82 per contract, round trip.</span></Field><Field label="Commissions & fees"><input name="fees" type="number" min="0" step="any" defaultValue="0" onChange={()=>setFeeSchedule("MANUAL")}/><span className="help">Automatically multiplied by contract quantity for supported symbols; still editable.</span></Field>
    <div className="pnl-preview full"><span>Estimated net P&amp;L</span><strong className={preview===null?"":preview>=0?"positive":"negative"}>{preview===null?"Enter prices":money(preview,accounts.find(account=>account.id===accountId)?.currency||"USD")}</strong></div>
    <div className="pnl-preview full"><span>Risk to reward</span><strong>{rewardRisk||"Add entry, stop and take profit or exit"}</strong><span>Hold time: {duration(fromNewYorkTime(`${date}T${exitTime}`).getTime()-fromNewYorkTime(`${date}T${entryTime}`).getTime())}</span></div>
    <div className="full section"><h2>Plan & trade review</h2></div>
    <div className="field full"><label>Entry conditions</label><textarea name="entryConditions" placeholder="What confirmed this entry?"/></div>
    <Field label="Exit conditions · stop"><input name="stopPlan" placeholder="Invalidation or exit rule"/></Field>
    <Field label="Exit conditions · profit-taking"><input name="targetPlan" placeholder="Profit-taking rule"/></Field>
      <Field label="Trade quality"><select name="qualityGrade"><option value="">Not graded</option><option value="A">A · Textbook</option><option value="B">B · Valid, minor flaws</option><option value="C">C · Low quality</option></select></Field>
      <Field label="Did you follow your plan?"><select name="followedPlan"><option value="">Not reviewed</option><option value="true">Yes — followed plan</option><option value="false">No — off-plan</option></select></Field>
      <StrategyRules key={playbookId} playbook={selectedPlaybook}/>
    <MistakeFields/>
    <EconomicNewsField key={`${accountId}-${date}-${planId}`} date={date} defaultValue={selectedPlan?.newsOnDay}/><div className="field full"><label>One lesson from this trade</label><input name="lesson" placeholder="Wait for the candle to close before entering"/></div>
    <div className="full section"><h2>Trade video & chart images</h2></div>
    <TradeVideoField/><TradeScreenshots/>
    <details className="full optional-metrics"><summary>Instrument settings · asset class & multiplier</summary><div className="form-grid section">{instrument.settingsFields}</div></details>
    <div className="form-footer full"><SubmitButton className="btn save-trade" pendingLabel="Saving trade…" successMessage="Trade saved">Save trade</SubmitButton><span className="help">Tab through fields and press Enter to save.</span></div>
  </form>;
}
function Field({label,children}:{label:string;children:React.ReactNode}){return <div className="field"><label>{label}</label>{children}</div>}
