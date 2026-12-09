import { describe, expect, it } from "vitest";
import { strategyRuleDetails } from "./strategy-rules";

describe("strategy rule text details", () => {
  it("keeps descriptions separately from checked rules and omits blank details", () => {
    const form = new FormData();
    form.set("checkedRules", "Liquidity sweep");
    form.set("ruleDetail:Liquidity sweep", "  Previous day’s low  ");
    form.set("ruleDetail:Entry", "  ");
    form.set("notes", "Unrelated");
    expect(strategyRuleDetails(form)).toEqual({ "Liquidity sweep": "Previous day’s low" });
  });
});
