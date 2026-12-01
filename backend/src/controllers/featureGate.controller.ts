import { Response } from "express";
import { z } from "zod";
import { AuthedRequest } from "../middleware/auth.js";
import { FeatureGateService } from "../services/featureGate.service.js";

export class FeatureGateController {
  static async adminList(_req: AuthedRequest, res: Response) {
    try {
      const data = await FeatureGateService.listAdmin();
      res.json(data);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to load feature gates" });
    }
  }

  static async adminUpdate(req: AuthedRequest, res: Response) {
    try {
      const key = z.string().min(1).parse(req.params.key);
      const schema = z.object({
        mode: z.enum(["hidden", "open", "locked"]).optional(),
        lock_message: z.string().max(500).optional(),
        unlock_via_premium: z.boolean().optional(),
        unlock_via_details: z.boolean().optional(),
        allowed_user_ids: z.array(z.string().min(1)).optional(),
        name: z.string().min(1).max(120).optional(),
        description: z.string().max(500).optional(),
      });
      const body = schema.parse(req.body);
      const feature = await FeatureGateService.updateGate(key, body);
      res.json({ ok: true, feature });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to update feature" });
    }
  }

  static async adminAddUser(req: AuthedRequest, res: Response) {
    try {
      const key = z.string().min(1).parse(req.params.key);
      const body = z.object({ user_id: z.string().min(1) }).parse(req.body);
      const feature = await FeatureGateService.addAllowedUser(key, body.user_id);
      res.json({ ok: true, feature });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to add user" });
    }
  }

  static async adminRemoveUser(req: AuthedRequest, res: Response) {
    try {
      const key = z.string().min(1).parse(req.params.key);
      const userId = z.string().min(1).parse(req.params.userId);
      const feature = await FeatureGateService.removeAllowedUser(key, userId);
      res.json({ ok: true, feature });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to remove user" });
    }
  }

  static async adminListRequests(req: AuthedRequest, res: Response) {
    try {
      const status = typeof req.query.status === "string" ? req.query.status : "all";
      const data = await FeatureGateService.listAccessRequests(status);
      res.json(data);
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to load requests" });
    }
  }

  static async adminReviewRequest(req: AuthedRequest, res: Response) {
    try {
      const id = z.string().uuid().parse(req.params.id);
      const body = z
        .object({
          status: z.enum(["approved", "rejected"]),
          admin_note: z.string().max(500).optional(),
        })
        .parse(req.body);
      await FeatureGateService.reviewAccessRequest(id, body.status, body.admin_note);
      res.json({ ok: true });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to review request" });
    }
  }

  static async customerList(req: AuthedRequest, res: Response) {
    try {
      const features = await FeatureGateService.resolveForUser(req.auth!.userId);
      res.json({ features });
    } catch (e: any) {
      res.status(500).json({ error: e.message || "Failed to load features" });
    }
  }

  static async customerRequestAccess(req: AuthedRequest, res: Response) {
    try {
      const body = z
        .object({
          feature_key: z.string().min(1),
          full_name: z.string().min(1).max(191),
          email: z.string().email(),
          comments: z.string().max(2000).optional().default(""),
        })
        .parse(req.body);
      const result = await FeatureGateService.submitAccessRequest(req.auth!.userId, body);
      res.json({ ok: true, ...result });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to submit request" });
    }
  }
}
