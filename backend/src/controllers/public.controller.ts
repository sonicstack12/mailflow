import { Request, Response } from "express";
import { z } from "zod";
import { PlatformSetting, PricingPlan } from "../db/models.js";
import { EarlyBirdService } from "../services/earlyBird.service.js";

async function getSettingValue(key: string, fallback: string) {
  const doc = await PlatformSetting.findOne({ key }).lean();
  return doc?.value ?? fallback;
}

export class PublicController {
  static async getStatus(_req: Request, res: Response) {
    try {
      const [
        maintenance,
        maxEmailsFree,
        earlyBird,
        enableAiWriter,
        enableApply,
        enableDeliverability,
        enableReports,
        enableLeadCleaner,
        aiWriterLimit,
        applyDraftLimit,
      ] = await Promise.all([
        getSettingValue("maintenance_mode", "false"),
        getSettingValue("max_emails_per_day_free", "50"),
        EarlyBirdService.getStats(),
        getSettingValue("enable_ai_writer", "true"),
        getSettingValue("enable_apply_with_email", "true"),
        getSettingValue("enable_deliverability_score", "true"),
        getSettingValue("enable_shareable_reports", "true"),
        getSettingValue("enable_lead_cleaner", "true"),
        getSettingValue("free_ai_writer_daily_limit", "5"),
        getSettingValue("free_apply_draft_daily_limit", "5"),
      ]);

      res.json({
        maintenance_mode: maintenance === "true",
        max_emails_per_day_free: maxEmailsFree,
        early_bird: earlyBird,
        features: {
          enable_ai_writer: enableAiWriter === "true",
          enable_apply_with_email: enableApply === "true",
          enable_deliverability_score: enableDeliverability === "true",
          enable_shareable_reports: enableReports === "true",
          enable_lead_cleaner: enableLeadCleaner === "true",
          free_ai_writer_daily_limit: Number(aiWriterLimit) || 5,
          free_apply_draft_daily_limit: Number(applyDraftLimit) || 5,
        },
      });
    } catch (error) {
      console.error("Status error:", error);
      res.json({
        maintenance_mode: false,
        max_emails_per_day_free: "50",
        early_bird: {
          limit: 150,
          approved: 0,
          pending: 0,
          remaining: 150,
          monthly_price: 99,
          open: true,
        },
        features: {
          enable_ai_writer: true,
          enable_apply_with_email: true,
          enable_deliverability_score: true,
          enable_shareable_reports: true,
          enable_lead_cleaner: true,
          free_ai_writer_daily_limit: 5,
          free_apply_draft_daily_limit: 5,
        },
      });
    }
  }

  static async submitEarlyBird(req: Request, res: Response) {
    try {
      const schema = z.object({
        full_name: z.string().min(1).max(191),
        email: z.string().email(),
        rating: z.number().int().min(1).max(5),
        comments: z.string().max(2000).optional().default(""),
        source: z.enum(["pricing", "dashboard-timer"]).optional().default("pricing"),
      });
      const body = schema.parse(req.body);
      const result = await EarlyBirdService.submitRequest(body.full_name, body.email, {
        rating: body.rating,
        comments: body.comments,
        source: body.source,
      });
      res.json({ ok: true, ...result });
    } catch (e: any) {
      res.status(400).json({ error: e.message || "Failed to submit request" });
    }
  }
}

/** Keep pricing CMS text aligned with product rules for free tier. */
export async function syncPricingCopy() {
  try {
    await PricingPlan.updateOne(
      { name: "Free" },
      {
        $set: {
          description: "Try MailFlow for 1 month",
          features: [
            "Free for 1 month",
            "Max 50 emails/day",
            "Logs stored for 24 hours",
            "All templates included",
            "Excel upload support",
            "Basic email scheduling",
          ],
          cta: "Start Free Trial",
          monthlyPrice: 0,
          yearlyPrice: 0,
        },
      }
    );
    await PricingPlan.updateOne(
      { name: "Premium" },
      {
        $set: {
          description: "For power users & teams",
          features: [
            "Unlimited emails",
            "Logs stored for 7 days",
            "Priority email delivery",
            "All templates included",
            "All SMTP providers",
            "Early bird: ₹99/month for first 150 users",
          ],
          cta: "Claim Early Bird ₹99",
          monthlyPrice: 250,
          yearlyPrice: 2100,
          popular: true,
        },
      }
    );
  } catch (err) {
    console.error("[db] pricing copy sync failed:", err);
  }
}
