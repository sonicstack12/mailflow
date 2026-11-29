import { Router } from "express";
import rateLimit from "express-rate-limit";
import { PublicController } from "../controllers/public.controller.js";
import { GrowthController } from "../controllers/growth.controller.js";

export const publicRouter = Router();

const earlyBirdLimiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

publicRouter.get("/status", PublicController.getStatus);
publicRouter.post("/early-bird", earlyBirdLimiter, PublicController.submitEarlyBird);
publicRouter.get("/reports/:token", GrowthController.publicReport);
