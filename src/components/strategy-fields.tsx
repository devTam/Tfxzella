"use client";

import { useState } from "react";

export type StrategyOption = { id: string; name: string; isActive?: boolean; entryChecklist?: unknown };

export function StrategyFields({ playbooks, initialId = "", checkedRules = [], ruleDetails = {} }: { playbooks: StrategyOption[]; initialId?: string; checkedRules?: string[]; ruleDetails?: unknown }) {
  const [id, setId] = useState(initialId);
  return <>
    <div className="field"><label>Strategy</label><select name="playbookId" value={id} onChange={event => setId(event.target.value)}><option value="">Off-plan / no strategy</option>{playbooks.map(playbook => <option key={playbook.id} value={playbook.id}>{playbook.name}{playbook.isActive === false ? " · archived" : ""}</option>)}</select></div>
    <StrategyRules key={id} playbook={playbooks.find(playbook => playbook.id === id)} checkedRules={id === initialId ? checkedRules : []} ruleDetails={id === initialId ? ruleDetails : {}}/>
  </>;
}

export function StrategyRules({ playbook, checkedRules = [], ruleDetails = {} }: { playbook?: StrategyOption; checkedRules?: string[]; ruleDetails?: unknown }) {
  const rules = Array.isArray(playbook?.entryChecklist) ? [...new Set(playbook.entryChecklist.filter((rule): rule is string => typeof rule === "string"))] : [];
  const details = ruleDetails && typeof ruleDetails === "object" && !Array.isArray(ruleDetails) ? ruleDetails as Record<string, unknown> : {};
  return <div className="field full">
    <input type="hidden" name="editStrategyRules" value="1"/>
    {rules.length ? <><label>Playbook rules followed & details</label>{rules.map(rule => <div className="field" key={rule}>
      <label><input type="checkbox" name="checkedRules" value={rule} defaultChecked={checkedRules.includes(rule)}/> {rule}</label>
      <input aria-label={`${rule} details`} name={`ruleDetail:${rule}`} defaultValue={typeof details[rule] === "string" ? details[rule] as string : ""} placeholder="Describe the exact detail, e.g. previous day’s low"/>
    </div>)}<span className="help">Check the rules you followed and describe what happened for each one.</span></> : null}
  </div>;
}
