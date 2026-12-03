import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../lib/auth.js";

export type AuthenticatedRequest = Request & {
  user: { id: string; name: string; email: string };
};

export async function requireSession(req: Request,res: Response,next: NextFunction) {
  try {
    const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
    if (!session) {
      res.status(401).json({ error: "UNAUTHENTICATED", message: "Please sign in to continue." });
      return;
    }
    (req as AuthenticatedRequest).user = session.user;
    next();
  } catch {
    res.status(401).json({ error: "UNAUTHENTICATED", message: "Your session is invalid or expired." });
  }
}
