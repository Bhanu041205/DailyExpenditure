import express from "express";
import cors from "cors";
import helmet from "helmet";
import { toNodeHandler } from "better-auth/node";
import { rateLimit } from "express-rate-limit";
import { auth } from "./lib/auth.js";
import apiRoutes from "./routes/api.js";

const app = express();
const allowedOrigins = (process.env.CORS_ORIGINS ?? "http://localhost:5173").split(",").map((v) => v.trim()).filter(Boolean);
app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(new Error("Origin is not allowed by CORS"));
  },
  credentials: true,
}));
const authLimiter = rateLimit({windowMs:15*60*1000,limit:30,standardHeaders:"draft-8",legacyHeaders:false,message:{error:"RATE_LIMITED",message:"Too many authentication requests. Try again later."}});
const apiLimiter = rateLimit({windowMs:60*1000,limit:180,standardHeaders:"draft-8",legacyHeaders:false});
app.all("/api/auth/*splat", authLimiter, toNodeHandler(auth));
app.use(express.json({limit:"32kb"}));
app.get("/api/health",(_req,res)=>res.status(200).json({status:"ok"}));
app.use("/api",apiLimiter,apiRoutes);
app.use((_req,res)=>res.status(404).json({error:"NOT_FOUND",message:"Route not found."}));
app.use((error:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{
  if(process.env.NODE_ENV!=="production")console.error(error);
  res.status(500).json({error:"INTERNAL_ERROR",message:"An unexpected error occurred."});
});
export default app;
