import { afterEach, describe, expect, it, vi } from "vitest";
import { CALENDAR_ARCHIVE, FOREX_FACTORY_FEED, calendarWeek, dailyEconomicNews, newsLabels, parseCalendarArchive, parseForexFactory, validNewsDate } from "./economic-news";

const day="2026-11-26";
const event=(title:string,impact:string,currency="USD",date=day)=>({title,impact,currency,date});
afterEach(()=>vi.unstubAllGlobals());

describe("daily USD news labels",()=>{
  it("names red events and collapses orange, yellow and holiday labels",()=>{
    expect(newsLabels([event("CPI m/m","High"),event("CPI m/m","High"),event("Core CPI m/m","High"),event("Medium one","Medium"),event("Medium two","Medium"),event("Low one","Low"),event("Bank Holiday","Holiday"),event("Other holiday","Low","GBP"),event("Tomorrow","High","USD","2026-11-27")],day)).toBe("CPI m/m; Core CPI m/m; Orange folder; Yellow folder; Bank holidays");
  });
  it("labels a covered date without USD releases as No news",()=>expect(newsLabels([event("GBP CPI","High","GBP")],day)).toBe("No news"));
  it("does not report unknown USD impact categories as No news",()=>expect(()=>newsLabels([event("Unknown","unexpected")],day)).toThrow());
  it("filters offset timestamps by the New York trading day",()=>{
    const events=parseForexFactory([{title:"CPI",country:"USD",impact:"High",date:"2026-11-27T00:30:00Z"}]);
    expect(newsLabels(events,day)).toBe("CPI");
    expect(()=>parseForexFactory([])).toThrow();
  });
  it("converts archive GMT releases but preserves all-day holidays",()=>{
    const events=parseCalendarArchive("date,time,currency,impact,event\nThu Nov 26 2026,All Day,USD,,Bank Holiday\nFri Nov 27 2026,00:30,USD,Medium,Release");
    expect(newsLabels(events,day)).toBe("Orange folder; Bank holidays");
  });
  it("rejects invalid dates and calculates weeks across year boundaries",()=>{
    expect(validNewsDate("2026-02-30")).toBe(false);
    expect(calendarWeek("2027-01-01")).toEqual({start:"2026-12-27",end:"2027-01-02"});
  });
});

describe("economic calendar providers",()=>{
  const now=new Date("2026-11-29T12:00:00Z");
  it("uses the official feed for this week",async()=>{
    const fetch=vi.fn().mockResolvedValue(Response.json([{title:"Payrolls",country:"USD",impact:"High",date:"2026-12-04T08:30:00-05:00"}]));vi.stubGlobal("fetch",fetch);
    expect(await dailyEconomicNews("2026-12-04",now)).toMatchObject({news:"Payrolls",source:"Forex Factory · USD"});
    expect(fetch).toHaveBeenCalledWith(FOREX_FACTORY_FEED,expect.anything());
  });
  it("uses the free archive for a historical bank holiday",async()=>{
    const fetch=vi.fn().mockResolvedValue(new Response("date,time,currency,impact,event\nThu Jan 1 2026,All Day,USD,,Bank Holiday\nThu Nov 26 2026,All Day,USD,,Bank Holiday\nThu Dec 31 2026,All Day,JPY,,Bank Holiday"));vi.stubGlobal("fetch",fetch);
    expect(await dailyEconomicNews(day,now)).toMatchObject({news:"Bank holidays"});
    expect(fetch).toHaveBeenCalledWith(CALENDAR_ARCHIVE,expect.anything());
  });
  it("refuses stale official feeds and unavailable archives instead of saying No news",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(Response.json([{title:"Old",country:"USD",impact:"High",date:"2026-11-26T08:30:00-05:00"}])).mockResolvedValueOnce(new Response("blocked",{status:403})));
    await expect(dailyEconomicNews("2027-01-02",new Date("2026-12-31T12:00:00Z"))).rejects.toThrow();
  });
  it("keeps backtest news available from the recent snapshot during archive outages",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockRejectedValue(new Error("offline")));
    expect(await dailyEconomicNews(day,now)).toMatchObject({news:"Bank holidays",source:"Forex Factory archive · forfac snapshot · USD"});
  });
  it("serves older history offline without shifting date-only entries to yesterday",async()=>{
    const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
    const result=await dailyEconomicNews("2024-11-26",now);
    expect(result.news).toContain("CB Consumer Confidence");
    expect(result.news).toContain("FOMC Meeting Minutes");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("leaves dates outside archive coverage unavailable",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response("date,time,currency,impact,event\nThu Jan 1 2026,All Day,USD,,Bank Holiday")));
    await expect(dailyEconomicNews("2025-11-26",now)).rejects.toThrow("News unavailable");
  });
});
