import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StrategyFields } from "./strategy-fields";

describe("strategy review fields", () => {
  it("restores the selected strategy, checked rules and text details", () => {
    const html = renderToStaticMarkup(createElement(StrategyFields, {playbooks:[{id:"sweep",name:"Sweep reversal",entryChecklist:["Liquidity sweep"]}],initialId:"sweep",checkedRules:["Liquidity sweep"],ruleDetails:{"Liquidity sweep":"Previous day’s low"}}));
    expect(html).toContain('value="sweep" selected=""');
    expect(html).toContain('checked=""');
    expect(html).toContain('name="ruleDetail:Liquidity sweep"');
    expect(html).toContain('value="Previous day’s low"');
  });
});
