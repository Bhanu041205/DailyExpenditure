import "dotenv/config";
import app from "./app.js";
import { prisma } from "./lib/prisma.js";
import { startRecurringScheduler } from "./jobs/recurring.js";

const port=Number(process.env.PORT??5000);
async function start(){
 await prisma.$connect();
 const server=app.listen(port,()=>console.info(`DailyExpenditure API listening on port ${port}`));
 startRecurringScheduler();
 const shutdown=()=>server.close(async()=>{await prisma.$disconnect();process.exit(0);});
 process.on("SIGINT",shutdown);process.on("SIGTERM",shutdown);
}
start().catch(error=>{console.error("API startup failed:",error instanceof Error?error.message:"Unknown error");process.exit(1);});
