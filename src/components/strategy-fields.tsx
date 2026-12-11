"use client";

import { useId, useState } from "react";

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
  const prefix = useId();
  const [selected, setSelected] = useState(() => new Set(checkedRules));
  return <div className="field full strategy-checklist">
    <input type="hidden" name="editStrategyRules" value="1"/>
    {rules.length ? <fieldset className="strategy-rule-group">
      <legend>Strategy checklist</legend>
      <p className="help">Check each rule you followed. Add optional details to capture what you saw.</p>
      <span className="badge" role="status">{rules.filter(rule => selected.has(rule)).length} of {rules.length} followed</span>
      <div className="strategy-rule-list">{rules.map((rule, index) => <div className="strategy-rule" key={rule}>
        <label className="strategy-rule-toggle"><input type="checkbox" name="checkedRules" value={rule} checked={selected.has(rule)} onChange={event => setSelected(previous => { const next = new Set(previous); if(event.target.checked) next.add(rule); else next.delete(rule); return next; })}/><span>{rule}</span></label>
        <div className="strategy-rule-detail"><label htmlFor={`${prefix}-${index}`}>Details <span className="help">(optional)</span></label><input id={`${prefix}-${index}`} aria-label={`${rule} details`} name={`ruleDetail:${rule}`} defaultValue={typeof details[rule] === "string" ? details[rule] as string : ""} placeholder="e.g. Sweep of the previous day’s low"/></div>
      </div>)}</div>
    </fieldset> : playbook ? <span className="help">This strategy has no checklist rules yet.</span> : null}
  </div>;
}
