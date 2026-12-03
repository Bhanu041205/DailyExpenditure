import "dotenv/config";
import { MongoClient } from "mongodb";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

const mongoUri=process.env.LEGACY_MONGODB_URI;
const databaseUrl=process.env.DATABASE_URL;
if(!mongoUri||!databaseUrl)throw new Error("Set LEGACY_MONGODB_URI and DATABASE_URL before migration.");
const prisma=new PrismaClient({adapter:new PrismaPg({connectionString:databaseUrl})});
const mongo=new MongoClient(mongoUri);
type Category="Food"|"Transport"|"Entertainment"|"Shopping"|"Utilities"|"Health"|"Education"|"Housing"|"Personal"|"Other";
 const categories=new Set<Category>(["Food","Transport","Entertainment","Shopping","Utilities","Health","Education","Housing","Personal","Other"]);
async function main(){
 await mongo.connect();
 const db=mongo.db(process.env.LEGACY_MONGODB_DATABASE||"expense-tracker");
 const users=await db.collection("users").find({}).toArray();
 let userCount=0,expenseCount=0;
 for(const legacy of users){
  const id=String(legacy._id);const email=String(legacy.email??"").trim().toLowerCase();
  if(!email||!legacy.password) {console.warn(`Skipping legacy user ${id}: missing email/password`);continue;}
  const existing=await prisma.user.findUnique({where:{email}});
  if(existing){console.info(`Skipping existing account ${email}`);continue;}
  const oldHash=String(legacy.password);
  if(!/^\$2[aby]\$\d\d\$/.test(oldHash)){console.warn(`Skipping ${email}: unsupported password hash`);continue;}
  const docs=await db.collection("expenses").find({userId:legacy._id}).toArray();
  await prisma.$transaction(async tx=>{
   await tx.user.create({data:{
    id,name:String(legacy.name||email.split("@")[0]),email,emailVerified:false,
    createdAt:legacy.createdAt instanceof Date?legacy.createdAt:new Date(),
    accounts:{create:{id:`legacy-${id}`,accountId:id,providerId:"credential",password:oldHash}},
   }});
   for(const e of docs){
    const amount=Number(e.amount);if(!Number.isFinite(amount)||amount<0)continue;
    const category:Category=categories.has(String(e.category) as Category)?String(e.category) as Category:"Other";
    await tx.expense.create({data:{
     id:String(e._id),userId:id,title:String(e.title||"Untitled expense").slice(0,120),
     category,amount,currency:"INR",
     description:e.description?String(e.description).slice(0,1000):null,
     date:e.date instanceof Date?e.date:new Date(e.date||Date.now()),
     createdAt:e.createdAt instanceof Date?e.createdAt:new Date(),
    }});
    expenseCount++;
   }
  });
  userCount++;
  console.info(`Migrated ${email}: ${docs.length} expense documents scanned`);
 }
 console.info(`Migration complete: ${userCount} users and ${expenseCount} expenses imported.`);
}
main().catch(error=>{console.error("Migration failed:",error);process.exitCode=1;}).finally(async()=>{await mongo.close();await prisma.$disconnect();});
