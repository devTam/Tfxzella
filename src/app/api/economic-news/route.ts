import { auth } from "@/auth";
import { dailyEconomicNews, validNewsDate } from "@/lib/economic-news";

export async function GET(request: Request) {
  const session=await auth();
  if(!session?.user?.id)return Response.json({error:"Unauthorized"},{status:401});
  const date=new URL(request.url).searchParams.get("date")||"";
  if(!validNewsDate(date))return Response.json({error:"Choose a valid trading date"},{status:400});
  try{return Response.json(await dailyEconomicNews(date))}
  catch{return Response.json({error:"News unavailable for this date. Enter the day's news manually."},{status:503})}
}
