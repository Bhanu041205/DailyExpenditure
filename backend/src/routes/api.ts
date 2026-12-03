import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireSession, type AuthenticatedRequest } from "../middleware/require-session.js";

const router = Router();
router.use(requireSession);

const categories = ["Food","Transport","Entertainment","Shopping","Utilities","Health","Education","Housing","Personal","Other"] as const;
const expenseInput = z.object({
  title: z.string().trim().min(1).max(120),
  category: z.enum(categories),
  amount: z.coerce.number().positive().finite().max(9999999999),
  currency: z.string().regex(/^[A-Z]{3}$/).default("INR"),
  description: z.string().trim().max(1000).optional().or(z.literal("")),
  date: z.coerce.date(),
});
const budgetInput = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.enum(categories).nullable().optional(),
  amount: z.coerce.number().positive().finite(),
  period: z.enum(["WEEKLY","MONTHLY","YEARLY"]).default("MONTHLY"),
  startDate: z.coerce.date(),
  endDate: z.coerce.date().nullable().optional(),
  alertAt: z.number().int().min(1).max(99).default(80),
});
const recurringInput = z.object({
  title: z.string().trim().min(1).max(120),
  category: z.enum(categories),
  amount: z.coerce.number().positive().finite(),
  currency: z.string().regex(/^[A-Z]{3}$/).default("INR"),
  description: z.string().trim().max(1000).optional(),
  frequency: z.enum(["DAILY","WEEKLY","MONTHLY","YEARLY"]),
  nextRunAt: z.coerce.date(),
  endAt: z.coerce.date().nullable().optional(),
});

function userId(req: AuthenticatedRequest) { return req.user.id; }
function parseId(id: string) { return z.string().min(1).max(64).safeParse(id).success; }
function error(res: import("express").Response, status: number, message: string) {
  return res.status(status).json({ error: status === 404 ? "NOT_FOUND" : "VALIDATION_ERROR", message });
}
function addMonthsClamped(date: Date, months: number) {
  const day = date.getDate();
  const result = new Date(date);
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}
function budgetWindow(budget: { startDate: Date; endDate: Date | null; period: "WEEKLY" | "MONTHLY" | "YEARLY" }, now = new Date()) {
  if (budget.endDate) return { start: budget.startDate, end: budget.endDate };
  if (budget.period === "WEEKLY") {
    const weeks = Math.max(0, Math.floor((now.getTime() - budget.startDate.getTime()) / (7 * 86400000)));
    const start = new Date(budget.startDate.getTime() + weeks * 7 * 86400000);
    return { start, end: new Date(start.getTime() + 7 * 86400000) };
  }
  if (budget.period === "MONTHLY") {
    let months = (now.getFullYear() - budget.startDate.getFullYear()) * 12 + now.getMonth() - budget.startDate.getMonth();
    let start = addMonthsClamped(budget.startDate, Math.max(0, months));
    if (start > now && months > 0) { months -= 1; start = addMonthsClamped(budget.startDate, months); }
    return { start, end: addMonthsClamped(start, 1) };
  }
  let years = Math.max(0, now.getFullYear() - budget.startDate.getFullYear());
  let start = new Date(budget.startDate);
  start.setFullYear(budget.startDate.getFullYear() + years);
  if (start > now && years > 0) { years -= 1; start = new Date(budget.startDate); start.setFullYear(budget.startDate.getFullYear() + years); }
  const end = new Date(start); end.setFullYear(end.getFullYear() + 1);
  return { start, end };
}

function periodStart(period: string, now = new Date()) {
  const start = new Date(now);
  if (period === "week") start.setDate(start.getDate() - 6);
  else if (period === "month") start.setDate(1);
  else if (period === "year") start.setMonth(0, 1);
  else if (period === "day") start.setHours(0,0,0,0);
  else start.setDate(start.getDate() - 29);
  return start;
}

router.get("/me", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: userId(req as AuthenticatedRequest) }, select: { id:true,name:true,email:true,image:true,createdAt:true } });
  if (!user) return error(res,404,"User not found");
  return res.json(user);
});

router.get("/expenses", async (req, res) => {
  const q = z.object({
    search:z.string().optional(), category:z.enum(categories).optional(),
    from:z.coerce.date().optional(), to:z.coerce.date().optional(),
    sort:z.enum(["newest","oldest","amount-high","amount-low"]).default("newest"),
    page:z.coerce.number().int().min(1).default(1), limit:z.coerce.number().int().min(1).max(100).default(20),
  }).safeParse(req.query);
  if (!q.success) return error(res,400,"Invalid filters");
  const {search,category,from,to,sort,page,limit}=q.data;
  const where={userId:userId(req as AuthenticatedRequest),...(category?{category}:{}),
    ...(from||to?{date:{...(from?{gte:from}:{}),...(to?{lte:to}:{})}}:{}),
    ...(search?{OR:[{title:{contains:search,mode:"insensitive" as const}},{description:{contains:search,mode:"insensitive" as const}}]}:{})};
  const orderBy=sort==="oldest"?{date:"asc" as const}:sort==="amount-high"?{amount:"desc" as const}:sort==="amount-low"?{amount:"asc" as const}:{date:"desc" as const};
  const [items,total]=await Promise.all([
    prisma.expense.findMany({where,orderBy,skip:(page-1)*limit,take:limit}),
    prisma.expense.count({where}),
  ]);
  return res.json({items,total,page,limit,pages:Math.ceil(total/limit)});
});

router.post("/expenses", async (req,res)=>{
  const parsed=expenseInput.safeParse(req.body); if(!parsed.success) return error(res,400,parsed.error.issues[0]?.message ?? "Invalid expense");
  const data=parsed.data;
  const uid=userId(req as AuthenticatedRequest);
  const expense=await prisma.expense.create({data:{...data,amount:data.amount,userId:uid}});
  const activeBudgets=await prisma.budget.findMany({where:{userId:uid,isActive:true,startDate:{lte:expense.date}}});
  for(const budget of activeBudgets){
    if(budget.category&&budget.category!==expense.category)continue;
    const {start,end}=budgetWindow(budget,expense.date);
    if(expense.date<start||expense.date>=end)continue;
    const aggregate=await prisma.expense.aggregate({where:{userId:uid,date:{gte:start,lt:end},...(budget.category?{category:budget.category}:{})},_sum:{amount:true}});
    const percent=Number(aggregate._sum.amount??0)/Number(budget.amount)*100;
    if(percent>=budget.alertAt){
      const title=percent>=100?"Budget exceeded":"Budget warning";
      const recent=await prisma.notification.findFirst({where:{userId:uid,title,message:{contains:budget.name},createdAt:{gte:new Date(Date.now()-86400000)}}});
      if(!recent)await prisma.notification.create({data:{userId:uid,type:percent>=100?"BUDGET_EXCEEDED":"BUDGET_WARNING",title,message:`${budget.name} has reached ${Math.round(percent)}% of its limit.`}});
    }
  }
  return res.status(201).json(expense);
});
router.get("/expenses/:id", async(req,res)=>{
  if(!parseId(req.params.id)) return error(res,404,"Expense not found");
  const item=await prisma.expense.findFirst({where:{id:req.params.id,userId:userId(req as AuthenticatedRequest)}});
  if(!item) return error(res,404,"Expense not found"); return res.json(item);
});
router.patch("/expenses/:id", async(req,res)=>{
  if(!parseId(req.params.id)) return error(res,404,"Expense not found");
  const parsed=expenseInput.partial().safeParse(req.body); if(!parsed.success||Object.keys(parsed.data??{}).length===0) return error(res,400,"Provide valid fields to update");
  const found=await prisma.expense.findFirst({where:{id:req.params.id,userId:userId(req as AuthenticatedRequest)}});
  if(!found) return error(res,404,"Expense not found");
  return res.json(await prisma.expense.update({where:{id:found.id},data:parsed.data}));
});
router.delete("/expenses/:id",async(req,res)=>{
  const found=await prisma.expense.findFirst({where:{id:req.params.id,userId:userId(req as AuthenticatedRequest)}});
  if(!found) return error(res,404,"Expense not found");
  await prisma.expense.delete({where:{id:found.id}}); return res.status(204).end();
});

router.get("/analytics/overview",async(req,res)=>{
  const uid=userId(req as AuthenticatedRequest); const now=new Date(); const start=periodStart("month",now);
  const [all,month,previous,categoriesRecent,trend]=await Promise.all([
    prisma.expense.aggregate({where:{userId:uid},_sum:{amount:true},_count:{_all:true}}),
    prisma.expense.aggregate({where:{userId:uid,date:{gte:start}},_sum:{amount:true},_count:{_all:true}}),
    prisma.expense.aggregate({where:{userId:uid,date:{gte:new Date(start.getFullYear(),start.getMonth()-1,1),lt:start}},_sum:{amount:true}}),
    prisma.expense.groupBy({by:["category"],where:{userId:uid,date:{gte:periodStart("year",now)}},_sum:{amount:true},_count:{_all:true},orderBy:{_sum:{amount:"desc"}}}),
    prisma.expense.findMany({where:{userId:uid,date:{gte:periodStart("month",now)}},select:{date:true,amount:true},orderBy:{date:"asc"}}),
  ]);
  const daily=new Map<string,number>();
  for(const e of trend){const key=e.date.toISOString().slice(0,10);daily.set(key,(daily.get(key)??0)+Number(e.amount));}
  const thisMonth=Number(month._sum.amount??0),lastMonth=Number(previous._sum.amount??0);
  return res.json({
    totalSpent:Number(all._sum.amount??0),totalTransactions:all._count._all,
    monthSpent:thisMonth,monthTransactions:month._count._all,
    monthChange:lastMonth===0?(thisMonth===0?0:100):((thisMonth-lastMonth)/lastMonth)*100,
    categoryBreakdown:categoriesRecent.map(c=>({category:c.category,total:Number(c._sum.amount??0),count:c._count._all})),
    dailyTrend:Array.from(daily,([date,total])=>({date,total})),
  });
});
router.get("/analytics/summary/:period",async(req,res)=>{
  const valid=["day","week","month","year"].includes(req.params.period);
  if(!valid) return error(res,400,"Period must be day, week, month, or year");
  const rows=await prisma.expense.findMany({where:{userId:userId(req as AuthenticatedRequest),date:{gte:periodStart(req.params.period)}},select:{date:true,amount:true,category:true}});
  const grouped=new Map<string,{total:number,count:number}>();
  for(const row of rows){
    const d=row.date; const key=req.params.period==="year"?String(d.getFullYear()):req.params.period==="month"?d.toISOString().slice(0,7):req.params.period==="week"?`${d.getFullYear()}-W${Math.ceil((d.getDate()+new Date(d.getFullYear(),d.getMonth(),1).getDay())/7)}`:d.toISOString().slice(0,10);
    const v=grouped.get(key)??{total:0,count:0};v.total+=Number(row.amount);v.count++;grouped.set(key,v);
  }
  return res.json(Array.from(grouped,([label,v])=>({_id:label,...v})).sort((a,b)=>a._id.localeCompare(b._id)));
});
router.get("/analytics/categories",async(req,res)=>{
  const rows=await prisma.expense.groupBy({by:["category"],where:{userId:userId(req as AuthenticatedRequest)},_sum:{amount:true},_count:{_all:true},orderBy:{_sum:{amount:"desc"}}});
  return res.json(rows.map(r=>({_id:r.category,total:Number(r._sum.amount??0),count:r._count._all})));
});
router.get("/analytics/total",async(req,res)=>{
  const r=await prisma.expense.aggregate({where:{userId:userId(req as AuthenticatedRequest)},_sum:{amount:true},_count:{_all:true}});
  return res.json({totalAmount:Number(r._sum.amount??0),totalExpenses:r._count._all});
});

router.get("/budgets",async(req,res)=>{
  const uid=userId(req as AuthenticatedRequest);
  const budgets=await prisma.budget.findMany({where:{userId:uid,isActive:true},orderBy:{createdAt:"desc"}});
  const now=new Date(); const results=await Promise.all(budgets.map(async b=>{
    const {start,end}=budgetWindow(b,now);
    const aggregate=await prisma.expense.aggregate({where:{userId:uid,date:{gte:start,lt:end},...(b.category?{category:b.category}:{})},_sum:{amount:true}});
    const spent=Number(aggregate._sum.amount??0); return {...b,spent,percent:Math.round(spent/Number(b.amount)*100)};
  }));
  return res.json(results);
});
router.post("/budgets",async(req,res)=>{
  const parsed=budgetInput.safeParse(req.body);if(!parsed.success)return error(res,400,parsed.error.issues[0]?.message??"Invalid budget");
  const b=parsed.data;return res.status(201).json(await prisma.budget.create({data:{...b,userId:userId(req as AuthenticatedRequest)}}));
});
router.patch("/budgets/:id",async(req,res)=>{
  const parsed=budgetInput.partial().safeParse(req.body);if(!parsed.success||!Object.keys(parsed.data??{}).length)return error(res,400,"Invalid budget update");
  const uid=userId(req as AuthenticatedRequest);const existing=await prisma.budget.findFirst({where:{id:req.params.id,userId:uid}});
  if(!existing)return error(res,404,"Budget not found");
  return res.json(await prisma.budget.update({where:{id:existing.id},data:parsed.data}));
});
router.delete("/budgets/:id",async(req,res)=>{
  const uid=userId(req as AuthenticatedRequest);const existing=await prisma.budget.findFirst({where:{id:req.params.id,userId:uid}});
  if(!existing)return error(res,404,"Budget not found");
  await prisma.budget.delete({where:{id:existing.id}});return res.status(204).end();
});

router.get("/recurring",async(req,res)=>res.json(await prisma.recurringExpense.findMany({where:{userId:userId(req as AuthenticatedRequest)},orderBy:{nextRunAt:"asc"}})));
router.post("/recurring",async(req,res)=>{
  const parsed=recurringInput.safeParse(req.body);if(!parsed.success)return error(res,400,parsed.error.issues[0]?.message??"Invalid recurring expense");
  return res.status(201).json(await prisma.recurringExpense.create({data:{...parsed.data,userId:userId(req as AuthenticatedRequest)}}));
});
router.patch("/recurring/:id",async(req,res)=>{
  const parsed=recurringInput.partial().extend({isActive:z.boolean().optional()}).safeParse(req.body);
  if(!parsed.success||!Object.keys(parsed.data??{}).length)return error(res,400,"Invalid recurring expense update");
  const existing=await prisma.recurringExpense.findFirst({where:{id:req.params.id,userId:userId(req as AuthenticatedRequest)}});
  if(!existing)return error(res,404,"Recurring expense not found");
  return res.json(await prisma.recurringExpense.update({where:{id:existing.id},data:parsed.data}));
});
router.delete("/recurring/:id",async(req,res)=>{
  const existing=await prisma.recurringExpense.findFirst({where:{id:req.params.id,userId:userId(req as AuthenticatedRequest)}});
  if(!existing)return error(res,404,"Recurring expense not found");
  await prisma.recurringExpense.delete({where:{id:existing.id}});return res.status(204).end();
});
router.post("/recurring/:id/run",async(req,res)=>{
  const uid=userId(req as AuthenticatedRequest);
  const result=await prisma.$transaction(async tx=>{
    const r=await tx.recurringExpense.findFirst({where:{id:req.params.id,userId:uid,isActive:true}});
    if(!r)return null;
    const expense=await tx.expense.create({data:{userId:uid,title:r.title,category:r.category,amount:r.amount,currency:r.currency,description:r.description,date:new Date(),recurringId:r.id}});
    const next=new Date(r.nextRunAt);
    if(r.frequency==="DAILY")next.setDate(next.getDate()+1);
    if(r.frequency==="WEEKLY")next.setDate(next.getDate()+7);
    if(r.frequency==="MONTHLY"){const day=next.getDate();next.setDate(1);next.setMonth(next.getMonth()+1);next.setDate(Math.min(day,new Date(next.getFullYear(),next.getMonth()+1,0).getDate()));}
    if(r.frequency==="YEARLY")next.setFullYear(next.getFullYear()+1);
    await tx.recurringExpense.update({where:{id:r.id},data:{lastRunAt:new Date(),nextRunAt:next,...(r.endAt&&next>r.endAt?{isActive:false}:{})}});
    await tx.notification.create({data:{userId:uid,type:"RECURRING_CREATED",title:"Recurring expense added",message:`${r.title} was added to your expenses.`}});
    return expense;
  });
  if(!result)return error(res,404,"Recurring expense not found or inactive");
  return res.status(201).json(result);
});

router.get("/notifications",async(req,res)=>res.json(await prisma.notification.findMany({where:{userId:userId(req as AuthenticatedRequest)},orderBy:{createdAt:"desc"},take:50})));
router.patch("/notifications/:id/read",async(req,res)=>{
  const uid=userId(req as AuthenticatedRequest);const n=await prisma.notification.findFirst({where:{id:req.params.id,userId:uid}});
  if(!n)return error(res,404,"Notification not found");
  return res.json(await prisma.notification.update({where:{id:n.id},data:{readAt:new Date()}}));
});
router.post("/insights",async(req,res)=>{
  const uid=userId(req as AuthenticatedRequest);const start=periodStart("month");
  const [spent,byCategory,budgets]=await Promise.all([
    prisma.expense.aggregate({where:{userId:uid,date:{gte:start}},_sum:{amount:true},_count:{_all:true}}),
    prisma.expense.groupBy({by:["category"],where:{userId:uid,date:{gte:start}},_sum:{amount:true},orderBy:{_sum:{amount:"desc"}}}),
    prisma.budget.findMany({where:{userId:uid,isActive:true}}),
  ]);
  const total=Number(spent._sum.amount??0);
  const notes:string[]=[];
  if(total===0)notes.push("Add your first expense to start seeing your spending insights.");
  else {
    const top=byCategory[0];if(top)notes.push(`${top.category} is your highest spending category this month at ₹${Number(top._sum.amount??0).toFixed(2)}.`);
    notes.push(`You recorded ${spent._count._all} transactions this month, averaging ₹${(total/spent._count._all).toFixed(2)} each.`);
  }
  for(const b of budgets){
    const {start,end}=budgetWindow(b,new Date());
    const a=await prisma.expense.aggregate({where:{userId:uid,date:{gte:start,lt:end},...(b.category?{category:b.category}:{})},_sum:{amount:true}});
    const pct=Number(a._sum.amount??0)/Number(b.amount)*100;
    if(pct>=b.alertAt)notes.push(`${b.name} budget is at ${Math.round(pct)}% of its limit.`);
  }
  return res.json({monthSpent:total,notes});
});
router.get("/export/expenses.csv",async(req,res)=>{
  const rows=await prisma.expense.findMany({where:{userId:userId(req as AuthenticatedRequest)},orderBy:{date:"desc"}});
  const cell=(v:unknown)=>{let value=String(v??"");if(/^\s*[=+\-@]/.test(value))value="'"+value;return "\"" + value.replace(/\"/g,"\"\"") + "\"";};
  const csv=["Date,Title,Category,Amount,Currency,Description",...rows.map(r=>[r.date.toISOString(),r.title,r.category,r.amount.toString(),r.currency,r.description].map(cell).join(","))].join("\r\n");
  res.setHeader("Content-Type","text/csv; charset=utf-8");res.setHeader("Content-Disposition",'attachment; filename="daily-expenditure.csv"');return res.send(csv);
});

export default router;
