import { Request, Response } from "express";
import { z } from "zod";
import { v4 as uuidv4 } from "uuid";
import {
    Profile,
    PlatformSetting,
    SmtpConfig,
    EmailTemplate,
    ScheduledEmail,
    EmailLog,
    ActivityLog,
    JobInterest,
    AiJobListing,
    FeatureUsage,
} from "../db/models.js";
import { AuthedRequest } from "../middleware/auth.js";
import { decryptSmtpPassword, encryptSmtpPassword } from "../crypto/smtpPassword.js";
import { runPythonMailer } from "../utils/pythonMailer.js";

async function getPlatformSetting(key: string, fallback: string) {
    const doc = await PlatformSetting.findOne({ key }).lean();
    return doc?.value ?? fallback;
}

async function isPremiumActive(userId: string) {
    const profile = await Profile.findOne({ user_id: userId }).lean();
    const tier = profile?.subscription_tier ?? "free";
    const expiresAt = profile?.subscription_expires_at ? new Date(profile.subscription_expires_at) : null;
    return tier === "premium" && (!expiresAt || expiresAt > new Date());
}

async function getLogRetentionHoursForUser(userId: string) {
    const premiumActive = await isPremiumActive(userId);
    const freeHours = Number(await getPlatformSetting("free_log_retention_hours", "24"));
    const premHours = Number(await getPlatformSetting("premium_log_retention_hours", "168"));
    return premiumActive ? premHours : freeHours;
}

export class CustomerService {
    static async updateProfile(userId: string, fullName: string) {
        const { User } = await import("../db/models.js");
        await User.findByIdAndUpdate(userId, { full_name: fullName });
    }

    static async updateSettings(
        userId: string,
        settings: {
            notify_email_status?: boolean;
            notify_failure_alerts?: boolean;
            notify_scheduled_reminders?: boolean;
            default_timezone?: string;
        }
    ) {
        const update: Record<string, unknown> = {};
        if (typeof settings.notify_email_status === "boolean") {
            update.notify_email_status = settings.notify_email_status;
        }
        if (typeof settings.notify_failure_alerts === "boolean") {
            update.notify_failure_alerts = settings.notify_failure_alerts;
        }
        if (typeof settings.notify_scheduled_reminders === "boolean") {
            update.notify_scheduled_reminders = settings.notify_scheduled_reminders;
        }
        if (typeof settings.default_timezone === "string" && settings.default_timezone.trim()) {
            update.default_timezone = settings.default_timezone.trim();
        }
        if (Object.keys(update).length === 0) return;
        await Profile.findOneAndUpdate({ user_id: userId }, { $set: update }, { upsert: false });
    }

    static async deleteAccount(userId: string) {
        const { User, UserRole } = await import("../db/models.js");
        await Promise.all([
            SmtpConfig.deleteMany({ user_id: userId }),
            EmailTemplate.deleteMany({ user_id: userId }),
            ScheduledEmail.deleteMany({ user_id: userId }),
            EmailLog.deleteMany({ user_id: userId }),
            ActivityLog.deleteMany({ user_id: userId }),
            JobInterest.deleteMany({ user_id: userId }),
            AiJobListing.deleteMany({ user_id: userId }),
            FeatureUsage.deleteMany({ user_id: userId }),
            Profile.deleteMany({ user_id: userId }),
            UserRole.deleteMany({ user_id: userId }),
            User.deleteOne({ _id: userId }),
        ]);
    }

    static async logActivity(userId: string, action: string, details: any, ip: string | null, userAgent: string | null) {
        await ActivityLog.create({
            _id: uuidv4(),
            user_id: userId,
            action,
            details,
            ip_address: ip,
            user_agent: userAgent,
        });
    }

    static async getLogs(userId: string, limit: number) {
        const retentionHours = await getLogRetentionHoursForUser(userId);
        const cutoffDate = new Date();
        cutoffDate.setHours(cutoffDate.getHours() - retentionHours);

        const logs = await EmailLog.find({
            user_id: userId,
            created_at: { $gte: cutoffDate },
        })
            .sort({ created_at: -1 })
            .limit(limit)
            .lean();

        return logs.map((log) => ({
            id: log._id,
            subject: log.subject,
            recipient_email: log.recipient_email,
            recipient_name: log.recipient_name,
            status: log.status,
            error_message: log.error_message,
            sent_at: log.sent_at?.toISOString() || null,
            created_at: log.created_at.toISOString(),
        }));
    }

    static async getSmtpConfigs(userId: string) {
        const configs = await SmtpConfig.find({ user_id: userId })
            .sort({ created_at: -1 })
            .select("_id name host port from_name from_email username is_default status created_at")
            .lean();

        return configs.map((c) => ({
            id: c._id,
            name: c.name,
            host: c.host,
            port: c.port,
            from_name: c.from_name,
            from_email: c.from_email,
            username: c.username,
            is_default: c.is_default,
            status: c.status,
            created_at: c.created_at.toISOString(),
        }));
    }

    static async createSmtpConfig(userId: string, body: any) {
        const id = uuidv4();
        const password_enc = encryptSmtpPassword(body.password);

        const count = await SmtpConfig.countDocuments({ user_id: userId });
        const makeDefault = count === 0 || body.is_default === true;
        if (makeDefault) {
            await SmtpConfig.updateMany({ user_id: userId }, { is_default: false });
        }

        await SmtpConfig.create({
            _id: id,
            user_id: userId,
            name: body.name,
            host: body.host,
            port: body.port,
            from_name: body.from_name,
            from_email: body.from_email,
            username: body.username,
            password_enc,
            is_default: makeDefault,
            status: "inactive",
        });
        return id;
    }

    static async testSmtpConfig(userId: string, configId: string) {
        const cfg = await SmtpConfig.findOne({ _id: configId, user_id: userId }).lean();
        if (!cfg) throw new Error("SMTP configuration not found");

        try {
            let password = decryptSmtpPassword(cfg.password_enc)
                .replace(/\s+/g, '')                  // Remove accidental spaces
                .replace(/^["']|["']$/g, '');         // Remove accidental quotes
            
            const payload = {
                action: "test",
                smtp_host: cfg.host,
                smtp_port: cfg.port,
                user: cfg.username,
                password: password,
                from_name: cfg.from_name,
                from_email: cfg.from_email
            };
            
            const result = await runPythonMailer(payload);
            if (!result.success) {
                throw new Error(result.error || "Python script failed");
            }

            await SmtpConfig.updateOne({ _id: configId, user_id: userId }, { status: "active" });
        } catch (e: any) {
            await SmtpConfig.updateOne({ _id: configId, user_id: userId }, { status: "inactive" });
            
            let errorMessage = e.message || "Test failed";
            if (cfg.host.toLowerCase().includes("gmail")) {
                if (errorMessage.includes("535-5.7.8") || errorMessage.includes("Username and Password not accepted") || errorMessage.includes("535")) {
                    errorMessage = `Invalid login (${errorMessage}). Please ensure your USERNAME is your full Gmail address, and that you are using an App Password instead of your regular password. Generate it at https://myaccount.google.com/apppasswords`;
                }
            } else if (errorMessage.includes("535") || errorMessage.includes("Authentication failed") || errorMessage.includes("Username and Password not accepted")) {
                errorMessage = "Invalid login: Username and Password not accepted by the SMTP server.";
            }

            throw new Error(errorMessage);
        }
    }

    static async getTemplates(userId: string) {
        const templates = await EmailTemplate.find({ user_id: userId })
            .sort({ created_at: -1 })
            .lean();

        return templates.map((t) => ({
            id: t._id,
            name: t.name,
            subject: t.subject,
            html_content: t.html_content,
            variables: t.variables,
            tier: t.tier,
            attachments: t.attachments,
            created_at: t.created_at.toISOString(),
            updated_at: t.updated_at.toISOString(),
        }));
    }

    static async createTemplate(userId: string, body: any) {
        if (body.tier === "premium" && !(await isPremiumActive(userId))) {
            throw new Error("Premium templates require an active premium subscription.");
        }

        const id = uuidv4();
        await EmailTemplate.create({
            _id: id,
            user_id: userId,
            name: body.name,
            subject: body.subject,
            html_content: body.html_content,
            variables: body.variables,
            tier: body.tier || "standard",
            attachments: body.attachments || [],
        });
        return id;
    }

    static async updateTemplate(userId: string, templateId: string, body: any) {
        await EmailTemplate.updateOne(
            { _id: templateId, user_id: userId },
            {
                name: body.name,
                subject: body.subject,
                html_content: body.html_content,
                variables: body.variables,
                attachments: body.attachments || [],
            }
        );
    }

    static async getScheduled(userId: string, status?: string) {
        const filter: any = { user_id: userId };
        if (status) filter.status = status;

        const scheduled = await ScheduledEmail.find(filter).sort({ scheduled_time: 1 }).lean();
        return scheduled.map((s) => ({
            id: s._id,
            name: s.name,
            template_id: s.template_id,
            smtp_config_id: s.smtp_config_id,
            recipients: s.recipients,
            recipient_count: s.recipient_count,
            scheduled_time: s.scheduled_time.toISOString(),
            timezone: s.timezone,
            status: s.status,
            emails_sent: s.emails_sent,
            emails_failed: s.emails_failed,
            share_enabled: Boolean((s as any).share_enabled),
            share_token: (s as any).share_enabled ? (s as any).share_token || null : null,
            created_at: s.created_at.toISOString(),
        }));
    }

    static async createScheduled(userId: string, body: any) {
        if (body.template_id) {
            const template = await EmailTemplate.findOne({ _id: body.template_id, user_id: userId }).lean();
            if (!template) throw new Error("Template not found");
            if (template.tier === "premium" && !(await isPremiumActive(userId))) {
                throw new Error("Premium templates require an active premium subscription.");
            }
        }

        const id = uuidv4();
        await ScheduledEmail.create({
            _id: id,
            user_id: userId,
            name: body.name,
            template_id: body.template_id,
            smtp_config_id: body.smtp_config_id,
            recipients: body.recipients,
            recipient_count: body.recipient_count,
            scheduled_time: new Date(body.scheduled_time),
            timezone: body.timezone,
            status: "pending",
        });
        return id;
    }

    static async sendEmailOnDemand(userId: string, body: any) {
        const { checkUserSendAllowance } = await import("../utils/subscriptionLimits.js");
        const allowance = await checkUserSendAllowance(userId);
        if (!allowance.allowed) {
            throw new Error(allowance.reason || "Email sending is not allowed.");
        }

        const profile = await Profile.findOne({ user_id: userId });
        if (!profile) throw new Error("Profile not found");

        const smtp = await SmtpConfig.findOne({ _id: body.smtp_config_id, user_id: userId }).lean();
        if (!smtp) throw new Error("SMTP configuration not found");

        let password = decryptSmtpPassword(smtp.password_enc)
            .replace(/\s+/g, '')                  // Remove accidental spaces
            .replace(/^["']|["']$/g, '');         // Remove accidental quotes
        
        try {
            const payload = {
                action: "send",
                smtp_host: smtp.host,
                smtp_port: smtp.port,
                user: smtp.username,
                password: password,
                from_name: smtp.from_name,
                from_email: smtp.from_email,
                to_email: body.recipient_email,
                to_name: body.recipient_name || "",
                subject: body.subject,
                html_body: body.html_content
            };
            
            const result = await runPythonMailer(payload);
            if (!result.success) {
                throw new Error(result.error || "Python script failed");
            }

            await EmailLog.create({
                _id: uuidv4(),
                user_id: userId,
                scheduled_email_id: body.scheduled_email_id || null,
                recipient_email: body.recipient_email,
                recipient_name: body.recipient_name || null,
                subject: body.subject,
                status: "sent",
                error_message: null,
                sent_at: new Date(),
            });

            profile.daily_email_count += 1;
            await profile.save();
        } catch (e: any) {
            const msg = e.message || "Send failed";
            await EmailLog.create({
                _id: uuidv4(),
                user_id: userId,
                scheduled_email_id: body.scheduled_email_id || null,
                recipient_email: body.recipient_email,
                recipient_name: body.recipient_name || null,
                subject: body.subject,
                status: "failed",
                error_message: msg,
                sent_at: null,
            });
            throw new Error(msg);
        }
    }

}
