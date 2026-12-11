import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";
import { EconomicNewsField } from "./economic-news-field";

const hooks=vi.hoisted(()=>({values:[] as unknown[],cursor:0,effectCursor:0,field:null as unknown,effects:[] as {deps:unknown[];cleanup?:()=>void}[]}));
vi.mock("react",async original=>({...await original<typeof import("react")>(),
  useState:(initial:unknown)=>{const index=hooks.cursor++;if(!(index in hooks.values))hooks.values[index]=initial;return [hooks.values[index],(value:unknown)=>{hooks.values[index]=value}]},
  useRef:()=>({current:hooks.field}),
  useEffect:(effect:()=>void|(()=>void),deps:unknown[])=>{
    const index=hooks.effectCursor++,previous=hooks.effects[index];
    if(previous&&deps.every((value,i)=>Object.is(value,previous.deps[i])))return;
    previous?.cleanup?.();hooks.effects[index]={deps,cleanup:effect()||undefined};
  },
}));
function render(date="2026-11-26", options:Partial<Parameters<typeof EconomicNewsField>[0]>={}){
  hooks.cursor=0;hooks.effectCursor=0;
  const tree=EconomicNewsField({date,...options});
  const children=tree.props.children as ReactElement[];
  return {input:children[1] as ReactElement<{value:string;onChange:(event:{target:{value:string}})=>void}>,status:children[2] as ReactElement<{children:unknown}>};
}
beforeEach(()=>{hooks.field=null;hooks.values=[];hooks.cursor=0;hooks.effectCursor=0;hooks.effects=[]});
afterEach(()=>{for(const effect of hooks.effects)effect.cleanup?.();vi.unstubAllGlobals()});

describe("automatic trade news",()=>{
  it("preserves manual input if the news lookup finishes afterward",async()=>{
    let resolve!:(response:Response)=>void;
    vi.stubGlobal("fetch",vi.fn(()=>new Promise<Response>(done=>{resolve=done})));
    render().input.props.onChange({target:{value:"My session notes"}});
    resolve(Response.json({date:"2026-11-26",news:"Bank holidays",source:"archive",sourceUrl:"https://www.forexfactory.com/calendar"}));
    await vi.waitFor(()=>expect(hooks.values[2]).not.toBeNull());
    expect(render().input.props.value).toBe("My session notes");
  });
  it("clears the old day's news and cancels its request when the trading day changes",async()=>{
    const pending:{resolve:(response:Response)=>void;signal:AbortSignal}[]=[];
    vi.stubGlobal("fetch",vi.fn((_url:string,options:{signal:AbortSignal})=>new Promise<Response>(resolve=>pending.push({resolve,signal:options.signal}))));
    render();
    expect(render("2026-11-27").input.props.value).toBe("");
    expect(pending[0].signal.aborted).toBe(true);
    pending[1].resolve(Response.json({date:"2026-11-27",news:"Yellow folder",source:"archive",sourceUrl:"https://www.forexfactory.com/calendar"}));
    await vi.waitFor(()=>expect(hooks.values[2]).not.toBeNull());
    pending[0].resolve(Response.json({date:"2026-11-26",news:"Bank holidays"}));
    await Promise.resolve();
    expect(render("2026-11-27").input.props.value).toBe("Yellow folder");
  });
  it("leaves the field editable and blank when the provider is unavailable",async()=>{
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue(new Response("{}",{status:503})));
    render();
    await vi.waitFor(()=>expect(hooks.values[3]).not.toBeNull());
    const field=render();
    expect(field.input.props.value).toBe("");
    expect(field.status.props.children).toContain("News unavailable");
  });
});

describe("daily bias news",()=>{
  it("preserves saved news without fetching over it",()=>{
    const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
    expect(render("2026-11-26",{dateFieldName:"planDate",defaultValue:"Saved CPI notes"}).input.props.value).toBe("Saved CPI notes");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("loads news for the newly selected plan date",async()=>{
    class DateInput {name="planDate";value="2026-11-27"}
    vi.stubGlobal("HTMLInputElement",DateInput);
    let listener!:(event:unknown)=>void;
    hooks.field={form:{addEventListener:(_name:string,callback:typeof listener)=>{listener=callback},removeEventListener:vi.fn()}};
    const fetch=vi.fn().mockResolvedValue(Response.json({date:"2026-11-27",news:"Updated calendar",source:"archive",sourceUrl:"https://www.forexfactory.com/calendar"}));
    vi.stubGlobal("fetch",fetch);
    render("2026-11-26",{dateFieldName:"planDate",defaultValue:"Saved CPI notes"});
    listener({target:new DateInput()});
    expect(render("2026-11-26",{dateFieldName:"planDate",defaultValue:"Saved CPI notes"}).input.props.value).toBe("");
    expect(fetch).toHaveBeenCalledWith("/api/economic-news?date=2026-11-27",expect.anything());
    await vi.waitFor(()=>expect(hooks.values[2]).not.toBeNull());
    expect(render("2026-11-26",{dateFieldName:"planDate",defaultValue:"Saved CPI notes"}).input.props.value).toBe("Updated calendar");
  });
});
