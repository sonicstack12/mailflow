import { Response } from "express";
import { z } from "zod";
import { AuthedRequest } from "../middleware/auth.js";
import { AiJobsService } from "../services/aiJobs.service.js";

export class AiJobsController {
  static async getDomains(_req: AuthedRequest, res: Response) {
    try {
      res.json({ domains: AiJobsService.getDomains() });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to load domains" });
    }
  }

  static async getInterest(req: AuthedRequest, res: Response) {
    try {
      const interest = await AiJobsService.getInterest(req.auth!.userId);
      res.json({ interest });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to load interests" });
    }
  }

  static async saveInterest(req: AuthedRequest, res: Response) {
    try {
      const schema = z.object({
        domains: z.array(z.string().min(1)).min(1).max(12),
        experience_level: z
          .enum(["fresher", "junior", "mid", "senior", "any"])
          .optional(),
        preferred_locations: z.array(z.string().max(80)).max(8).optional(),
        remote_ok: z.boolean().optional(),
      });
      const body = schema.parse(req.body);
      const interest = await AiJobsService.saveInterest(req.auth!.userId, body);
      res.json({ ok: true, interest });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to save interests" });
    }
  }

  static async listJobs(req: AuthedRequest, res: Response) {
    try {
      const domainId =
        typeof req.query.domain === "string" && req.query.domain.trim()
          ? req.query.domain.trim()
          : undefined;
      const jobs = await AiJobsService.listJobs(req.auth!.userId, domainId);
      res.json({ jobs });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to load jobs" });
    }
  }

  static async refreshJobs(req: AuthedRequest, res: Response) {
    try {
      const schema = z.object({ force: z.boolean().optional() }).optional();
      const body = schema.parse(req.body || {});
      const result = await AiJobsService.refreshJobs(req.auth!.userId, {
        force: body?.force === true,
      });
      res.json(result);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to refresh jobs" });
    }
  }
}
