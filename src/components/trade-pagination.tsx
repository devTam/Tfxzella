import { Fragment } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { NavigationLink } from "@/components/navigation-link";

type TradePage = { number: number; href: string };

export function TradePagination({ current, total, links, action, parameter, query = {} }: {
  current: number;
  total: number;
  links: TradePage[];
  action: string;
  parameter: string;
  query?: Record<string, string>;
}) {
  const previous = links.find(link => link.number === current - 1);
  const next = links.find(link => link.number === current + 1);
  return <nav className="backtest-carousel-nav trade-pagination" aria-label="Trade navigation">
    <div className="trade-pagination-controls">
      {previous ? <NavigationLink className="btn secondary" href={previous.href} scroll={false}><ChevronLeft size={16}/>Previous trade</NavigationLink> : <button className="btn secondary" disabled><ChevronLeft size={16}/>Previous trade</button>}
      <span role="status" aria-live="polite">Trade {current} of {total}</span>
      {next ? <NavigationLink className="btn secondary" href={next.href} scroll={false}>Next trade<ChevronRight size={16}/></NavigationLink> : <button className="btn secondary" disabled>Next trade<ChevronRight size={16}/></button>}
    </div>
    <div className="trade-pagination-numbers">
      {links.map((link, index) => <Fragment key={link.number}>
        {index > 0 && link.number - links[index - 1].number > 1 ? <span aria-hidden="true">…</span> : null}
        <NavigationLink className={`btn ${link.number === current ? "" : "secondary"}`} href={link.href} scroll={false} prefetch={false} aria-label={`Go to trade ${link.number}`} aria-current={link.number === current ? "page" : undefined}>{link.number}</NavigationLink>
      </Fragment>)}
    </div>
    <form action={action} method="get" className="trade-pagination-jump">
      {Object.entries(query).map(([name, value]) => <input key={name} type="hidden" name={name} value={value}/>)}
      <label>Go to trade <input key={current} type="number" name={parameter} min={1} max={total} step={1} defaultValue={current} required aria-label={`Trade number, 1 to ${total}`}/></label>
      <button className="btn secondary" type="submit">Go</button>
    </form>
  </nav>;
}
