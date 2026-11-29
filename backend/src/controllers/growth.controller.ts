import { Request, Response } from "express";
import { z } from "zod";
import { AuthedRequest } from "../middleware/auth.js";
import { GrowthService } from "../services/growth.service.js";

export class GrowthController {
  static async usage(req: AuthedRequest, res: Response) {
    try {
      res.json({ usage: await GrowthService.usage(req.auth!.userId) });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to load usage" });
    }
  }

  static async generateColdEmail(req: AuthedRequest, res: Response) {
    try {
      const body = z
        .object({
          goal: z.string().min(5).max(2000),
          recipientName: z.string().max(120).optional(),
          company: z.string().max(160).optional(),
          roleOrLead: z.string().max(200).optional(),
          tone: z.enum(["professional", "casual", "bold", "friendly"]).optional(),
          senderName: z.string().max(120).optional(),
          variants: z.number().int().min(1).max(5).optional(),
        })
        .parse(req.body);
      const data = await GrowthService.generateColdEmail(req.auth!.userId, body);
      res.json(data);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to generate email" });
    }
  }

  static async generateApplyDraft(req: AuthedRequest, res: Response) {
    try {
      const body = z
        .object({
          jobTitle: z.string().min(2).max(200),
          company: z.string().min(1).max(160),
          jobDescription: z.string().max(2000).optional(),
          applyUrl: z
            .string()
            .max(500)
            .optional()
            .transform((v) => {
              if (!v) return undefined;
              try {
                // eslint-disable-next-line no-new
                new URL(v);
                return v;
              } catch {
                return undefined;
              }
            }),
          highlights: z.string().max(1000).optional(),
          tone: z.enum(["professional", "casual", "bold", "friendly"]).optional(),
        })
        .parse(req.body);
      const data = await GrowthService.generateApplyDraft(req.auth!.userId, body);
      res.json(data);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to draft application" });
    }
  }

  static async deliverabilityScore(req: AuthedRequest, res: Response) {
    try {
      const body = z
        .object({
          subject: z.string().max(300),
          body: z.string().max(50000),
          recipientCount: z.number().int().min(0).optional(),
          autoFix: z.boolean().optional(),
        })
        .parse(req.body);
      const data = await GrowthService.deliverabilityScore(req.auth!.userId, body);
      res.json(data);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to score email" });
    }
  }

  static async analyzeLeads(req: AuthedRequest, res: Response) {
    try {
      const body = z
        .object({
          rows: z.array(z.record(z.any())).min(1).max(5000),
          templateVars: z.array(z.string()).optional(),
        })
        .parse(req.body);
      const data = await GrowthService.analyzeLeadList(req.auth!.userId, body as any);
      res.json(data);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to analyze leads" });
    }
  }

  static async cleanLeads(req: AuthedRequest, res: Response) {
    try {
      const body = z
        .object({
          rows: z.array(z.record(z.any())).min(1).max(5000),
        })
        .parse(req.body);
      const data = await GrowthService.cleanLeadList(req.auth!.userId, body as any);
      res.json(data);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to clean leads" });
    }
  }

  static async setShare(req: AuthedRequest, res: Response) {
    try {
      const id = z.string().uuid().parse(req.params.id);
      const body = z.object({ enabled: z.boolean() }).parse(req.body);
      const data = await GrowthService.setCampaignShare(req.auth!.userId, id, body.enabled);
      res.json(data);
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to update share settings" });
    }
  }

  static async publicReport(req: Request, res: Response) {
    try {
      const token = z.string().min(16).max(80).parse(req.params.token);
      const data = await GrowthService.getPublicReport(token);
      res.json(data);
    } catch (e: any) {
      res.status(404).json({ error: e.message || "Report not found" });
    }
  }
}
