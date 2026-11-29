import {describe,expect,it} from "vitest";import{parseTradeImport}from"./trade-import";
import { readFileSync } from "node:fs";
describe("parseTradeImport",()=>{
 it("imports filled TradingView orders and ignores cancelled orders",()=>{const csv=`Symbol,Side,Type,Quantity,Limit price,Stop price,Fill price,Status,Commission,Placing time,Closing time,Order ID\nNASDAQ:AAPL,Sell,Limit,2,120,,,Cancelled,,2026-01-02 09:00:00,2026-01-02 10:30:00,1\nNASDAQ:AAPL,Buy,Market,2,,,100,Filled,1,2026-01-02 10:00:00,2026-01-02 10:00:00,2\nNASDAQ:AAPL,Sell,Market,2,,,110,Filled,1,2026-01-02 11:00:00,2026-01-02 11:00:00,3`;const result=parseTradeImport(csv,{timezone:"America/New_York"});expect(result.format).toBe("tradingview-orders");expect(result.trades).toHaveLength(1);expect(result.errors).toHaveLength(0);expect(result.trades[0].cycle.netPnl.toNumber()).toBe(18);expect(result.trades[0].cycle.openedAt.toISOString()).toBe("2026-01-02T15:00:00.000Z")});
 it("imports the TradingView Paper Trading trade-history shape without doubling commission",()=>{const csv=`Symbol,Trade number,Type,Date and time,Order ID,Signal,Price,Size (qty),Size (value),Net PnL USD,Return %,Commission USD,Cumulative PnL USD,Cumulative PnL %\nCME_MINI:MNQ1!,1,Exit long,"Sep 25, 2026, 14:16",2,2,30879.5,10,308792.5,-13.2,0,18.2,-13.2,-0.03\nCME_MINI:MNQ1!,1,Entry long,"Sep 25, 2026, 14:03",1,1,30879.25,10,308792.5,-13.2,0,18.2,-13.2,-0.03`;const result=parseTradeImport(csv,{timezone:"America/New_York",assetClass:"FUTURE"});expect(result.format).toBe("tradingview-trades");expect(result.trades).toHaveLength(1);expect(result.trades[0].multiplier).toBe("2");expect(result.trades[0].cycle.grossPnl.toNumber()).toBe(5);expect(result.trades[0].cycle.fees.toNumber()).toBe(18.2);expect(result.trades[0].cycle.netPnl.toNumber()).toBe(-13.2)});
 it("imports a newest-first TradingView strategy report",()=>{const csv=`Trade #,Type,Signal,Date and time,Price,Contracts,Profit\n1,Exit long,Exit,2026-01-02 11:00:00,110,2,20\n1,Entry long,Long,2026-01-02 10:00:00,100,2,`;const result=parseTradeImport(csv,{strategySymbol:"ES1!",assetClass:"FUTURE",multiplier:"50"});expect(result.format).toBe("tradingview-strategy");expect(result.trades[0].cycle.grossPnl.toNumber()).toBe(1000);expect(result.trades[0].assetClass).toBe("FUTURE")});
 it("keeps supporting the native TFXZella format",()=>{const csv=`symbol,direction,quantity,entry,exit,openedAt,closedAt,fees\nEURUSD,SHORT,1,1.1,1.09,2026-01-02T10:00:00Z,2026-01-02T11:00:00Z,0`;const result=parseTradeImport(csv);expect(result.format).toBe("tfxzella");expect(result.trades[0].cycle.direction).toBe("SHORT")});
 it("imports news recorded for a native TFXZella trade",()=>{const csv=`symbol,direction,quantity,entry,exit,openedAt,closedAt,newsOnDay\nNQ,LONG,1,100,110,2026-01-02T10:00:00Z,2026-01-02T11:00:00Z,FOMC minutes`;const result=parseTradeImport(csv);expect(result.trades[0].newsOnDay).toBe("FOMC minutes")});
});

describe("Tradovate orders",()=>{
 it("imports the supplied order-history layout with US dates and overlapping and partial fills",()=>{
   const csv=readFileSync(new URL("./fixtures/tradovate-orders.csv",import.meta.url),"utf8");
   const result=parseTradeImport(csv,{timezone:"America/New_York"});
   expect(result.format).toBe("tradovate-orders");
   expect(result.rowCount).toBe(30);
   expect(result.errors).toEqual([]);
   expect(result.trades).toHaveLength(8);
   expect(result.trades.flatMap(trade=>trade.cycle.fills)).toHaveLength(19);
   expect(result.trades.every(trade=>trade.symbol==="MNQZ6"&&trade.multiplier==="2"&&trade.assetClass==="FUTURE"&&trade.cycle.closedAt)).toBe(true);
   expect(result.trades[0].cycle.openedAt.toISOString()).toBe("2026-11-26T20:45:48.000Z");
   expect(result.trades[0].cycle.quantity.toString()).toBe("10");
   expect(result.trades.reduce((sum,trade)=>sum+trade.cycle.grossPnl.toNumber(),0)).toBe(-463);
 });
 it("uses the selected timezone and actual fill time for order history",()=>{
   const csv=`Contract,B/S,avgPrice,filledQty,Fill Time,Timestamp,Status\nMNQZ6, Buy,100,2,1/2/2026 9:00:00,1/2/2026 8:00:00, Filled\nMNQZ6, Sell,110,2,1/2/2026 10:00:00,1/2/2026 8:30:00, Filled`;
   const result=parseTradeImport(csv,{timezone:"UTC"});
   expect(result.errors).toEqual([]);
   expect(result.trades[0].cycle.openedAt.toISOString()).toBe("2026-01-02T09:00:00.000Z");
   expect(result.trades[0].cycle.grossPnl.toNumber()).toBe(40);
 });
 it("reports invalid US dates rather than silently importing a different date",()=>{
   const result=parseTradeImport(`Contract,B/S,avgPrice,filledQty,Fill Time,Status\nMNQZ6,Buy,100,1,2/30/2026 09:00:00,Filled`);
   expect(result.trades).toEqual([]);
   expect(result.errors).toEqual([{row:2,message:"Invalid date/time: 2/30/2026 09:00:00"}]);
 });
 const header="Symbol,Side,Type,Qty,Remaining Qty,Filled Qty,Limit Price,Stop Price,Take Profit,Stop Loss,Avg Fill Price,Status,Update Time,Order ID,Expiry,Expiry Time";
 it("groups newest-first fills and detects the MNQ multiplier",()=>{
   const result=parseTradeImport(header+`\nMNQZ6,Buy,Limit,5,,,26389.25,,,,,Cancelled,2026-11-20 04:54:52,3,Day,\nMNQZ6,Buy,Stop,5,0,5,,26513.25,,,26513.35,Filled,2026-11-20 04:54:47,2,Day,\nMNQZ6,Sell,Market,5,0,5,,,,,26488.75,Filled,2026-11-20 04:51:14,1,Day,`);
   expect(result.format).toBe("tradovate-orders");expect(result.errors).toEqual([]);expect(result.trades).toHaveLength(1);
   const trade=result.trades[0];expect(trade.assetClass).toBe("FUTURE");expect(trade.multiplier).toBe("2");expect(trade.cycle.direction).toBe("SHORT");expect(trade.cycle.quantity.toString()).toBe("5");expect(trade.cycle.grossPnl.toNumber()).toBe(-246);expect(trade.cycle.openedAt.toISOString()).toBe("2026-11-20T09:51:14.000Z");
 });
 it("keeps partial fills on cancelled orders and reports invalid fills",()=>{
   const result=parseTradeImport(header+`\nMNQZ6,Buy,Limit,5,3,2,100,,,,100,Cancelled,2026-11-20 04:00:00,1,Day,\nMNQZ6,Sell,Market,2,0,2,,,,,,Filled,2026-11-20 04:01:00,2,Day,`,{timezone:"UTC"});
   expect(result.trades[0].cycle.status).toBe("OPEN");expect(result.trades[0].cycle.quantity.toString()).toBe("2");expect(result.trades[0].cycle.openedAt.toISOString()).toBe("2026-11-20T04:00:00.000Z");expect(result.errors[0].row).toBe(3);
 });
});
