"use client";

import { useEffect, useRef, useState } from "react";
import type { DailyNews } from "@/lib/economic-news";

export function EconomicNewsField({date,defaultValue="",followExecutionDate=false,dateFieldName,helpText}:{date:string;defaultValue?:string|null;followExecutionDate?:boolean;dateFieldName?:string;helpText?:string}){
  const [tradingDate,setTradingDate]=useState(date),[manual,setManual]=useState<{date:string;value:string}|null>(null),[result,setResult]=useState<DailyNews|null>(null),[error,setError]=useState<{date:string;message:string}|null>(null);
  const field=useRef<HTMLTextAreaElement>(null);
  const watchedDateField=dateFieldName||(followExecutionDate?"openedAt":null);
  const effectiveDate=watchedDateField?tradingDate:date;
  const initial=effectiveDate===date?defaultValue||"":"";
  const value=manual?.date===effectiveDate?manual.value:initial||(result?.date===effectiveDate?result.news:"");
  useEffect(()=>{
    if(!watchedDateField)return;
    const form=field.current?.form;
    const changed=(event:Event)=>{if(event.target instanceof HTMLInputElement&&event.target.name===watchedDateField)setTradingDate(event.target.value.slice(0,10))};
    form?.addEventListener("input",changed);
    return()=>form?.removeEventListener("input",changed);
  },[watchedDateField]);
  useEffect(()=>{
    if(!effectiveDate||initial)return;
    const controller=new AbortController();
    fetch(`/api/economic-news?date=${encodeURIComponent(effectiveDate)}`,{signal:controller.signal})
      .then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||"News unavailable");if(!controller.signal.aborted){setResult(data);setError(null)}})
      .catch(()=>{if(!controller.signal.aborted)setError({date:effectiveDate,message:"News unavailable for this date. Enter the day's news manually."})});
    return()=>controller.abort();
  },[effectiveDate,initial]);
  return <div className="field full"><label htmlFor="trade-news">News on the day</label><textarea ref={field} id="trade-news" name="newsOnDay" value={value} onChange={event=>setManual({date:effectiveDate,value:event.target.value})} placeholder="USD calendar news"/><span className="help" role="status">{initial?"Saved news. You can edit it.":result?.date===effectiveDate?<><a href={result.sourceUrl} target="_blank" rel="noreferrer">{result.source}</a> · New York trading day. You can edit this.</>:error?.date===effectiveDate?error.message:"Loading USD calendar news for the selected trading day…"}</span>{helpText?<span className="help">{helpText}</span>:null}</div>;
}
