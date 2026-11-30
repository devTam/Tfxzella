import { TradePagination } from "@/components/trade-pagination";
import { pageNumber } from "@/lib/pagination";
import { WorkflowNav } from "@/components/workflow-nav";
import { BacktestTradeCard } from "@/components/backtest-trade-card";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { viewer } from "@/lib/data";
import { formatNewYorkDateTime, newYorkDateKey } from "@/lib/time";
import { adjacentTradeWhere, journalFilters, journalReviewHref, journalWhere, type JournalQuery } from "@/lib/journal-view";

export default async function TradeReview({ params, searchParams }: { params: Promise<{ id: string }>; searchParams?: Promise<JournalQuery & { tradeNumber?: string }> }) {
  const user = await viewer(), { id } = await params;
  const query = await searchParams || {};
  const filters = journalFilters(query);
  const trade = await db.trade.findFirst({ where: { id, account: { userId: user.id }, deletedAt: null }, include: { account: true, instrument: true, playbook: true, plan: true, attachments: { orderBy: { createdAt: "asc" } } } });
  if (!trade) notFound();
  const live = trade.source === "LIVE";
  const scope = live ? journalWhere(user.id, filters) : { account: { userId: user.id }, source: "BACKTEST" as const, backtestSessionId: trade.backtestSessionId, deletedAt: null };
  const href = (tradeId: string) => live ? journalReviewHref(tradeId, filters) : `/app/journal/${tradeId}`;
  const [total, before] = await Promise.all([
    db.trade.count({ where: scope }),
    db.trade.count({ where: { AND: [scope, adjacentTradeWhere(trade, !live)] } }),
  ]);
  if (query.tradeNumber && total) {
    const target = Math.min(pageNumber(query.tradeNumber), total);
    const selected = await db.trade.findFirst({ where: scope, select: { id: true }, orderBy: [{ openedAt: live ? "desc" : "asc" }, { id: live ? "desc" : "asc" }], skip: target - 1 });
    if (selected) redirect(href(selected.id));
  }
  const current = before + 1;
  const numbers = [...new Set([1, ...Array.from({ length: 5 }, (_, index) => current - 2 + index), total])].filter(number => number >= 1 && number <= total).sort((a, b) => a - b);
  const targets = await Promise.all(numbers.map(async number => {
    const target = await db.trade.findFirst({ where: scope, select: { id: true }, orderBy: [{ openedAt: live ? "desc" : "asc" }, { id: live ? "desc" : "asc" }], skip: number - 1 });
    return { number, href: target ? href(target.id) : href(id) };
  }));
  const back = trade.backtestSessionId ? `/app/backtests/${trade.backtestSessionId}` : `/app/journal?${new URLSearchParams(filters)}`;
  return <div className="content trade-review">
    {live ? <WorkflowNav current="trade" account={trade.accountId} date={newYorkDateKey(trade.openedAt)}/> : null}
    <div className="page-head"><div><Link className="back-link" href={back}><ArrowLeft size={15}/>{live ? "All trades" : "Back to session"}</Link><span className="eyebrow">Trade review</span><h1>{trade.instrument.symbol} · {trade.direction}</h1><p>{formatNewYorkDateTime(trade.openedAt)} · {trade.account.name}</p></div></div>
    <section className="card section" aria-label="Journal trade review">
      <TradePagination current={current} total={total} links={targets} action={`/app/journal/${id}`} parameter="tradeNumber" query={live ? filters : {}}/>
      <BacktestTradeCard trade={trade} currency={trade.account.currency} journal={live}/>
    </section>
  </div>;
}
