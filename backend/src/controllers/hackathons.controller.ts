import { Response } from "express";
import { z } from "zod";
import { AuthedRequest } from "../middleware/auth.js";
import { HackathonsService } from "../services/hackathons.service.js";

export class HackathonsController {
  static async list(req: AuthedRequest, res: Response) {
    try {
      const schema = z.object({
        search: z.string().max(120).optional(),
        status: z.enum(["open", "upcoming", "all"]).optional(),
        orderBy: z.enum(["recently-added", "nearest-deadline", "prize-amount"]).optional(),
        mode: z.enum(["all", "online", "in-person"]).optional(),
        region: z.enum(["all", "india", "global"]).optional(),
        page: z.coerce.number().int().min(1).optional(),
        perPage: z.coerce.number().int().min(1).max(50).optional(),
        force: z
          .union([z.literal("true"), z.literal("false"), z.boolean()])
          .optional()
          .transform((v) => v === true || v === "true"),
      });

      const query = schema.parse({
        search: typeof req.query.search === "string" ? req.query.search : undefined,
        status: typeof req.query.status === "string" ? req.query.status : undefined,
        orderBy: typeof req.query.orderBy === "string" ? req.query.orderBy : undefined,
        mode: typeof req.query.mode === "string" ? req.query.mode : undefined,
        region: typeof req.query.region === "string" ? req.query.region : undefined,
        page: req.query.page,
        perPage: req.query.perPage,
        force: req.query.force,
      });

      const data = await HackathonsService.list(query);
      res.json(data);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to load hackathons" });
    }
  }
}
