import { db } from "@/lib/db";
import { accounts, viewer } from "@/lib/data";import { ImportForm } from "@/components/import-form";
export const metadata={title:"Import trades"};
export default async function ImportPage(){const user=await viewer();const [list,playbooks]=await Promise.all([accounts(),db.playbook.findMany({where:{userId:user.id},orderBy:[{isActive:"desc"},{name:"asc"}],select:{id:true,name:true,isActive:true}})]);return <div className="content"><div className="page-head"><div><span className="eyebrow">Tradovate + TradingView + CSV</span><h1>Import trades</h1><p>Import your CSV to create prefilled trade records, then complete each trade’s review.</p></div></div><ImportForm playbooks={playbooks} accounts={list.map(a=>({id:a.id,name:a.name}))}/></div>}
