import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks=vi.hoisted(()=>({auth:vi.fn(),news:vi.fn()}));
vi.mock("@/auth",()=>({auth:mocks.auth}));
vi.mock("@/lib/economic-news",async original=>({...await original<typeof import("@/lib/economic-news")>(),dailyEconomicNews:mocks.news}));
import { GET } from "./route";
beforeEach(()=>{vi.clearAllMocks();mocks.auth.mockResolvedValue({user:{id:"owner"}})});
describe("news lookup API",()=>{
  it("requires authentication before requesting provider data",async()=>{
    mocks.auth.mockResolvedValue(null);
    expect((await GET(new Request("http://localhost/api/economic-news?date=2026-11-26"))).status).toBe(401);
    expect(mocks.news).not.toHaveBeenCalled();
  });
  it("rejects invalid calendar days",async()=>{
    expect((await GET(new Request("http://localhost/api/economic-news?date=2026-02-30"))).status).toBe(400);
    expect(mocks.news).not.toHaveBeenCalled();
  });
  it("returns news for the requested date",async()=>{
    mocks.news.mockResolvedValue({date:"2026-11-26",news:"Bank holidays",source:"archive",sourceUrl:"https://www.forexfactory.com/calendar"});
    const response=await GET(new Request("http://localhost/api/economic-news?date=2026-11-26"));
    expect(await response.json()).toMatchObject({date:"2026-11-26",news:"Bank holidays"});
    expect(mocks.news).toHaveBeenCalledWith("2026-11-26");
  });
  it("does not disguise failed lookups as No news or leak provider details",async()=>{
    mocks.news.mockRejectedValue(new Error("provider internal response"));
    const response=await GET(new Request("http://localhost/api/economic-news?date=2026-11-26"));
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({error:"News unavailable for this date. Enter the day's news manually."});
  });
});
