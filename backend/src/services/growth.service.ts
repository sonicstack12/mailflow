import { randomBytes } from "node:crypto";
import { AiWriterClient } from "../clients/aiWriter.client.js";
import { EmailLog, Profile, ScheduledEmail, User } from "../db/models.js";
import { env } from "../config/env.js";
import {
  checkFeatureQuota,
  getFeatureUsageSummary,
  incrementFeatureUsage,
  isFeatureEnabled,
  isUserPremium,
} from "../utils/featureLimits.js";
import { FeatureGateService } from "./featureGate.service.js";
import { scoreDeliverability } from "../utils/deliverabilityScore.js";
import { analyzeLeads, cleanLeads, type LeadRow } from "../utils/leadCleaner.js";

export class GrowthService {
  static usage(userId: string) {
    return getFeatureUsageSummary(userId);
  }

  static async generateColdEmail(
    userId: string,
    body: {
      goal: string;
      recipientName?: string;
      company?: string;
      roleOrLead?: string;
      tone?: string;
      senderName?: string;
      variants?: number;
    }
  ) {
    await FeatureGateService.assertCanUse(userId, "cold_email");
    if (!(await isFeatureEnabled("enable_ai_writer"))) {
      throw new Error("AI Cold Email Writer is disabled by the administrator.");
    }

    const premium = await isUserPremium(userId);
    const variants = premium ? Math.min(5, Math.max(1, body.variants || 1)) : 1;
    const quota = await checkFeatureQuota(userId, "cold_email");
    if (!quota.allowed) throw new Error(quota.reason || "Daily limit reached");

    const profile = await Profile.findOne({ user_id: userId }).lean();
    const user = await User.findById(userId).lean();

    const emails = await AiWriterClient.generateColdEmail({
      goal: body.goal,
      recipientName: body.recipientName,
      company: body.company,
      roleOrLead: body.roleOrLead,
      tone: body.tone || "professional",
      senderName: body.senderName || user?.full_name || undefined,
      variants,
    });

    await incrementFeatureUsage(userId, "cold_email");
    const usage = await getFeatureUsageSummary(userId);

    return {
      emails,
      usage,
      engine: AiWriterClient.isConfigured() ? "gemini" : "template",
      premium_unlocked: {
        unlimited: premium,
        ab_variants: premium,
        tone_packs: premium,
        follow_up_sequences: premium,
      },
      timezone: profile?.default_timezone || "Asia/Kolkata",
    };
  }

  static async generateApplyDraft(
    userId: string,
    body: {
      jobTitle: string;
      company: string;
      jobDescription?: string;
      applyUrl?: string;
      highlights?: string;
      tone?: string;
    }
  ) {
    await FeatureGateService.assertCanUse(userId, "ai_jobs");
    if (!(await isFeatureEnabled("enable_apply_with_email"))) {
      throw new Error("Apply with Email is disabled by the administrator.");
    }

    const quota = await checkFeatureQuota(userId, "apply_draft");
    if (!quota.allowed) throw new Error(quota.reason || "Daily limit reached");

    const user = await User.findById(userId).lean();
    const premium = await isUserPremium(userId);

    const email = await AiWriterClient.generateApplyEmail({
      jobTitle: body.jobTitle,
      company: body.company,
      jobDescription: body.jobDescription,
      applyUrl: body.applyUrl,
      applicantName: user?.full_name || undefined,
      highlights: body.highlights,
      tone: body.tone || "professional",
    });

    await incrementFeatureUsage(userId, "apply_draft");
    const usage = await getFeatureUsageSummary(userId);

    return {
      email,
      apply_url: body.applyUrl || null,
      usage,
      engine: AiWriterClient.isConfigured() ? "gemini" : "template",
      premium_unlocked: {
        auto_send: premium,
        schedule_followups: premium,
      },
    };
  }

  static async deliverabilityScore(
    userId: string,
    body: { subject: string; body: string; recipientCount?: number; autoFix?: boolean }
  ) {
    await FeatureGateService.assertCanUse(userId, "deliverability_score");
    if (!(await isFeatureEnabled("enable_deliverability_score"))) {
      throw new Error("Deliverability Score is disabled by the administrator.");
    }

    const premium = await isUserPremium(userId);
    const report = scoreDeliverability({
      subject: body.subject,
      body: body.body,
      recipientCount: body.recipientCount,
    });

    return {
      ...report,
      // Free: score + tips. Premium: include auto-fix payload when requested.
      fixed: premium && body.autoFix !== false ? report.fixed : undefined,
      isPremium: premium,
    };
  }

  static async analyzeLeadList(
    userId: string,
    body: { rows: LeadRow[]; templateVars?: string[] }
  ) {
    await FeatureGateService.assertCanUse(userId, "lead_cleaner");
    if (!(await isFeatureEnabled("enable_lead_cleaner"))) {
      throw new Error("Lead List Cleaner is disabled by the administrator.");
    }
    const premium = await isUserPremium(userId);
    const report = analyzeLeads(body.rows || [], body.templateVars || []);
    return {
      report,
      isPremium: premium,
      can_auto_clean: premium,
    };
  }

  static async cleanLeadList(userId: string, body: { rows: LeadRow[] }) {
    await FeatureGateService.assertCanUse(userId, "lead_cleaner");
    if (!(await isFeatureEnabled("enable_lead_cleaner"))) {
      throw new Error("Lead List Cleaner is disabled by the administrator.");
    }
    if (!(await isUserPremium(userId))) {
      throw new Error("Auto-clean is a Premium feature. Free users can view the report only.");
    }
    const cleaned = cleanLeads(body.rows || []);
    return { cleaned, count: cleaned.length };
  }

  static async setCampaignShare(userId: string, scheduledId: string, enabled: boolean) {
    await FeatureGateService.assertCanUse(userId, "shareable_reports");
    if (!(await isFeatureEnabled("enable_shareable_reports"))) {
      throw new Error("Shareable Reports are disabled by the administrator.");
    }

    const job = await ScheduledEmail.findOne({ _id: scheduledId, user_id: userId });
    if (!job) throw new Error("Campaign not found");

    if (enabled) {
      if (!job.share_token) job.share_token = randomBytes(16).toString("hex");
      job.share_enabled = true;
    } else {
      job.share_enabled = false;
    }
    await job.save();

    return {
      share_enabled: job.share_enabled,
      share_token: job.share_enabled ? job.share_token : null,
      share_url: job.share_enabled
        ? `${env.CUSTOMER_APP_URL.replace(/\/$/, "")}/report/${job.share_token}`
        : null,
    };
  }

  static async getPublicReport(token: string) {
    if (!(await isFeatureEnabled("enable_shareable_reports"))) {
      throw new Error("Shareable Reports are currently disabled.");
    }

    const job = await ScheduledEmail.findOne({ share_token: token, share_enabled: true }).lean();
    if (!job) throw new Error("Report not found or sharing is disabled");

    const logs = await EmailLog.find({ scheduled_email_id: job._id })
      .sort({ created_at: -1 })
      .limit(200)
      .lean();

    const sent = logs.filter((l) => l.status === "sent").length;
    const failed = logs.filter((l) => l.status === "failed" || l.status === "bounced").length;
    const pending = logs.filter((l) => l.status === "pending").length;

    return {
      campaign: {
        name: job.name,
        status: job.status,
        scheduled_time: job.scheduled_time.toISOString(),
        recipient_count: job.recipient_count,
        emails_sent: job.emails_sent,
        emails_failed: job.emails_failed,
      },
      stats: {
        sent,
        failed,
        pending,
        total_logged: logs.length,
      },
      recent: logs.slice(0, 25).map((l) => ({
        recipient_email: l.recipient_email.replace(
          /(?<=.).(?=.*@)/g,
          "*"
        ),
        status: l.status,
        sent_at: l.sent_at ? l.sent_at.toISOString() : null,
      })),
      generated_at: new Date().toISOString(),
    };
  }
}
