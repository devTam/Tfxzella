// Run with: npx tsx scripts/build-news-history.ts /path/to/forex_factory_cache.csv
// Source and coverage: src/lib/data/NEWS-SOURCES.md
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import Papa from "papaparse";
import { newsLabels, parseCalendarArchive, type NewsEvent } from "../src/lib/economic-news";
import { newYorkDateKey } from "../src/lib/time";

if(!process.argv[2])throw new Error("Pass the downloaded Forex Factory historical CSV path");
const parsed=Papa.parse<Record<string,string>>(readFileSync(process.argv[2],"utf8"),{header:true,skipEmptyLines:"greedy"});
if(parsed.errors.length)throw new Error("Invalid source CSV");
const grouped=new Map<string,NewsEvent[]>();
for(const row of parsed.data){
  if(row.Currency!=="USD")continue;
  // Midnight represents date-only records in this historical snapshot.
  const date=/T00:00:00/.test(row.DateTime)?row.DateTime.slice(0,10):newYorkDateKey(new Date(row.DateTime));
  const events=grouped.get(date)||[];
  events.push({date,currency:row.Currency,impact:row.Impact,title:row.Event});grouped.set(date,events);
}
const start="2007-01-01",end="2025-04-07",days:Record<string,string>={};
for(const cursor=new Date(`${start}T12:00:00Z`);cursor.toISOString().slice(0,10)<=end;cursor.setUTCDate(cursor.getUTCDate()+1)){
  const date=cursor.toISOString().slice(0,10);days[date]=newsLabels(grouped.get(date)||[],date);
}
mkdirSync("src/lib/data",{recursive:true});
writeFileSync("src/lib/data/usd-news-history.json",JSON.stringify({start,end,days},null,2)+"\n");
console.log(`Built USD news for ${Object.keys(days).length} historical days`);
if(process.argv[3]){
  const events=parseCalendarArchive(readFileSync(process.argv[3],"utf8"));
  const dates=events.map(event=>event.date).sort(),start=dates[0],end=dates[dates.length-1],days:Record<string,string>={};
  for(const cursor=new Date(`${start}T12:00:00Z`);cursor.toISOString().slice(0,10)<=end;cursor.setUTCDate(cursor.getUTCDate()+1)){
    const date=cursor.toISOString().slice(0,10);days[date]=newsLabels(events,date);
  }
  writeFileSync("src/lib/data/usd-news-recent.json",JSON.stringify({start,end,days},null,2)+"\n");
  console.log(`Built recent USD snapshot: ${start} to ${end}`);
}
