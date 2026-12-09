export function strategyRuleDetails(form: FormData): Record<string, string> {
  return Object.fromEntries([...form.entries()].filter(([key, value]) => key.startsWith("ruleDetail:") && typeof value === "string" && value.trim()).map(([key, value]) => [key.slice("ruleDetail:".length), String(value).trim()]));
}
