import Papa from "papaparse";
import { newYorkDateKey } from "./time";

export type NewsEvent = { date: string; currency: string; impact: string; title: string };
export type DailyNews = { date: string; news: string; source: string; sourceUrl: string };
export const FOREX_FACTORY_FEED = "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
export const CALENDAR_ARCHIVE = "https://raw.githubusercontent.com/janickfarrell/forfac/main/forexfactory_calendar.csv";

export function validNewsDate(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0,10) === date;
}
function shiftDate(date: string, days: number) {
  const value=new Date(`${date}T12:00:00Z`);value.setUTCDate(value.getUTCDate()+days);return value.toISOString().slice(0,10);
}
export function calendarWeek(date: string) {
  const start=shiftDate(date,-new Date(`${date}T12:00:00Z`).getUTCDay());
  return {start,end:shiftDate(start,6)};
}
export function newsLabels(events: NewsEvent[], date: string) {
  const titles=new Set<string>(),labels=new Set<string>();
  for(const event of events){
    if(event.date!==date||event.currency.toUpperCase()!=="USD")continue;
    if(/bank holiday/i.test(event.title)){labels.add("Bank holidays");continue}
    if(event.title==="Daylight Saving Time Shift")continue;
    const impact=event.impact.toLowerCase();
    if(impact.startsWith("high"))titles.add(event.title.trim());
    else if(impact.startsWith("med"))labels.add("Orange folder");
    else if(impact.startsWith("low"))labels.add("Yellow folder");
    else if(impact!=="holiday"&&impact!=="non-economic"&&impact!=="none")throw new Error("Unrecognized calendar impact");
  }
  const result=[...titles,...["Orange folder","Yellow folder","Bank holidays"].filter(label=>labels.has(label))];
  return result.join("; ")||"No news";
}
function record(value: unknown): Record<string,unknown> {
  if(!value||typeof value!=="object")throw new Error("Invalid calendar response");return value as Record<string,unknown>;
}
export function parseForexFactory(value: unknown): NewsEvent[] {
  if(!Array.isArray(value)||!value.length)throw new Error("Calendar feed is empty or unavailable");
  return value.map(item=>{
    const row=record(item);
    if(typeof row.date!=="string"||typeof row.country!=="string"||typeof row.impact!=="string"||typeof row.title!=="string"||Number.isNaN(Date.parse(row.date)))throw new Error("Invalid calendar event");
    return {date:newYorkDateKey(new Date(row.date)),currency:row.country,impact:row.impact,title:row.title};
  });
}
export function parseCalendarArchive(csv: string): NewsEvent[] {
  const result=Papa.parse<Record<string,string>>(csv,{header:true,skipEmptyLines:"greedy",transformHeader:header=>header.replace(/^\uFEFF/,"").trim()});
  if(result.errors.length||!["date","time","currency","impact","event"].every(field=>result.meta.fields?.includes(field)))throw new Error("Invalid historical calendar");
  const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return result.data.map(row=>{
    const match=row.date.match(/^\w{3} (\w{3}) (\d{1,2}) (\d{4})$/);
    if(!match||!months.includes(match[1]))throw new Error("Invalid historical calendar date");
    let date=`${match[3]}-${String(months.indexOf(match[1])+1).padStart(2,"0")}-${match[2].padStart(2,"0")}`;
    if(!validNewsDate(date))throw new Error("Invalid historical calendar date");
    // This archive publishes timed releases in GMT; holidays stay date-only.
    if(/^\d{1,2}:\d{2}$/.test(row.time))date=newYorkDateKey(new Date(`${date}T${row.time.padStart(5,"0")}:00Z`));
    return {date,currency:row.currency.trim(),impact:row.impact.trim(),title:row.event.trim()};
  });
}
async function read(url: string) {
  const response=await fetch(url,{next:{revalidate:3600},signal:AbortSignal.timeout(15_000)});
  if(!response.ok)throw new Error("Calendar source unavailable");return response;
}
export async function dailyEconomicNews(date: string, now=new Date()): Promise<DailyNews> {
  if(!validNewsDate(date))throw new Error("Invalid trading date");
  const week=calendarWeek(newYorkDateKey(now));
  if(date>=week.start&&date<=week.end){
    try{
      const events=parseForexFactory(await (await read(FOREX_FACTORY_FEED)).json());
      // A stale weekly feed must never label another week as having no news.
      if(events.some(event=>event.date<week.start||event.date>week.end))throw new Error("Calendar feed is stale");
      return {date,news:newsLabels(events,date),source:"Forex Factory · USD",sourceUrl:"https://www.forexfactory.com/calendar"};
    }catch{/* Try the historical archive if the official feed is unavailable. */}
  }
  if(date>"2025-04-07"){
    try{
      const events=parseCalendarArchive(await (await read(CALENDAR_ARCHIVE)).text());
      const dates=events.map(event=>event.date).sort();
      if(date>=dates[0]&&date<=dates[dates.length-1])return {date,news:newsLabels(events,date),source:"Forex Factory archive · forfac · USD",sourceUrl:"https://github.com/janickfarrell/forfac"};
    }catch{/* Keep historical coverage when the archive is offline. */}
    const snapshot=await import("./data/usd-news-recent.json");
    const news=(snapshot.days as Record<string,string>)[date];
    if(news)return {date,news,source:"Forex Factory archive · forfac snapshot · USD",sourceUrl:"https://github.com/janickfarrell/forfac"};
  }
  if(date>="2007-01-01"&&date<="2025-04-07"){
    const history=await import("./data/usd-news-history.json");
    const news=(history.days as Record<string,string>)[date];
    if(news)return {date,news,source:"Forex Factory archive · Ehsanrs2 · USD",sourceUrl:"https://huggingface.co/datasets/Ehsanrs2/Forex_Factory_Calendar"};
  }
  throw new Error("News unavailable for this date. Enter the day's news manually.");
}
