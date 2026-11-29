import { v4 as uuidv4 } from "uuid";

import { Profile, SmtpConfig, EmailTemplate, ScheduledEmail, EmailLog, User } from "../db/models.js";
import { decryptSmtpPassword } from "../crypto/smtpPassword.js";
import { replaceTemplateVariables } from "../utils/templateVars.js";
import { calculateEmailDelaySec } from "../utils/emailDelay.js";
import { runPythonMailer } from "../utils/pythonMailer.js";
import { sendUserNotificationEmail } from "../services/systemMail.service.js";
import { checkUserSendAllowance } from "../utils/subscriptionLimits.js";

interface ScheduledJob {
  _id: string;
  user_id: string;
  name: string;
  template_id: string | null;
  smtp_config_id: string | null;
  recipients: any;
  recipient_count: number;
  scheduled_time: Date;
  timezone: string;
  status: string;
  emails_sent: number;
  emails_failed: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function normalizeEmail(value: unknown): string {
  return String(value || "").trim().toLowerCase();
}

/**
 * Process (or resume) a scheduled email job.
 * Already-processed recipients are skipped using EmailLog, so interrupted
 * campaigns continue from where they stopped instead of restarting.
 */
export async function processScheduledJob(job: ScheduledJob): Promise<void> {
  const jobId = job._id;
  const userId = job.user_id;

  console.log(`[scheduler] processing job ${jobId} "${job.name}" for user ${userId}`);

  if (!job.template_id) {
    await ScheduledEmail.updateOne({ _id: jobId }, { status: "failed" });
    console.error(`[scheduler] job ${jobId} has no template_id — marked failed`);
    return;
  }

  const template = await EmailTemplate.findById(job.template_id).lean();
  if (!template) {
    await ScheduledEmail.updateOne({ _id: jobId }, { status: "failed" });
    console.error(`[scheduler] job ${jobId} template not found — marked failed`);
    return;
  }

  if (!job.smtp_config_id) {
    await ScheduledEmail.updateOne({ _id: jobId }, { status: "failed" });
    console.error(`[scheduler] job ${jobId} has no smtp_config_id — marked failed`);
    return;
  }

  const smtp = await SmtpConfig.findOne({ _id: job.smtp_config_id, user_id: userId }).lean();
  if (!smtp) {
    await ScheduledEmail.updateOne({ _id: jobId }, { status: "failed" });
    console.error(`[scheduler] job ${jobId} SMTP config not found — marked failed`);
    return;
  }

  let smtpPassword = "";
  try {
    smtpPassword = decryptSmtpPassword(smtp.password_enc).replace(/\s+/g, "");
    const result = await runPythonMailer({
      action: "test",
      smtp_host: smtp.host,
      smtp_port: smtp.port,
      user: smtp.username,
      password: smtpPassword,
      from_name: smtp.from_name,
      from_email: smtp.from_email,
    });
    if (!result.success) {
      throw new Error(result.error || "Python script test failed");
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "SMTP connection failed";
    // Keep job resumable — do not wipe progress
    await ScheduledEmail.updateOne({ _id: jobId }, { status: "sending" });
    console.error(`[scheduler] job ${jobId} SMTP verify failed (will retry): ${msg}`);
    return;
  }

  let recipients: Array<Record<string, unknown>>;
  try {
    if (typeof job.recipients === "string") {
      recipients = JSON.parse(job.recipients);
    } else if (Array.isArray(job.recipients)) {
      recipients = job.recipients;
    } else {
      recipients = [];
    }
  } catch {
    await ScheduledEmail.updateOne({ _id: jobId }, { status: "failed" });
    console.error(`[scheduler] job ${jobId} invalid recipients JSON — marked failed`);
    return;
  }

  // Recipients already handled in a previous/partial run
  const processedLogs = await EmailLog.find({
    scheduled_email_id: jobId,
    status: { $in: ["sent", "failed"] },
  })
    .select("recipient_email status")
    .lean();

  const processedEmails = new Set(
    processedLogs.map((log) => normalizeEmail(log.recipient_email)).filter(Boolean)
  );

  let sent = processedLogs.filter((l) => l.status === "sent").length;
  let failed = processedLogs.filter((l) => l.status === "failed").length;
  await updateJobProgress(jobId, sent, failed);

  const totalRecipients = recipients.length;
  const startIndex = recipients.findIndex((r) => {
    const email = normalizeEmail(r.email || r.Email);
    return email && !processedEmails.has(email);
  });

  if (startIndex === -1) {
    const finalStatus = failed === totalRecipients && totalRecipients > 0 ? "failed" : "completed";
    await ScheduledEmail.updateOne(
      { _id: jobId },
      { status: finalStatus, emails_sent: sent, emails_failed: failed }
    );
    console.log(`[scheduler] job ${jobId} already finished earlier → ${finalStatus}`);
    return;
  }

  if (processedEmails.size > 0) {
    console.log(
      `[scheduler] job ${jobId} resuming — already processed ${processedEmails.size}/${totalRecipients}, continuing from index ${startIndex}`
    );
  }

  for (let i = startIndex; i < totalRecipients; i++) {
    const currentJob = await ScheduledEmail.findById(jobId).lean();
    if (!currentJob) {
      console.log(`[scheduler] job ${jobId} was deleted during execution. Stopping.`);
      return;
    }
    if (currentJob.status === "cancelled") {
      console.log(`[scheduler] job ${jobId} cancelled during execution. Stopping.`);
      return;
    }

    const recipient = recipients[i];
    const recipientEmailRaw = String(recipient.email || recipient.Email || "").trim();
    const recipientEmailKey = normalizeEmail(recipientEmailRaw);
    const recipientName = String(recipient.name || recipient.Name || recipient.full_name || "").trim();

    if (recipientEmailKey && processedEmails.has(recipientEmailKey)) {
      continue;
    }

    if (!recipientEmailRaw || !recipientEmailRaw.includes("@")) {
      failed++;
      await logEmail(userId, jobId, recipientEmailRaw || "invalid", recipientName, template.subject, "failed", "Invalid email address");
      if (recipientEmailKey) processedEmails.add(recipientEmailKey);
      await updateJobProgress(jobId, sent, failed);
      continue;
    }

    const allowance = await checkUserSendAllowance(userId);
    if (!allowance.allowed) {
      // Pause and resume later instead of failing the rest of the campaign
      await ScheduledEmail.updateOne(
        { _id: jobId },
        { status: "sending", emails_sent: sent, emails_failed: failed }
      );
      console.warn(
        `[scheduler] job ${jobId} paused at email ${i + 1}/${totalRecipients}: ${allowance.reason || "limit"}`
      );
      return;
    }

    const personalizedSubject = replaceTemplateVariables(template.subject, recipient);
    const personalizedHtml = replaceTemplateVariables(template.html_content, recipient);

    try {
      const result = await runPythonMailer({
        action: "send",
        smtp_host: smtp.host,
        smtp_port: smtp.port,
        user: smtp.username,
        password: smtpPassword,
        from_name: smtp.from_name,
        from_email: smtp.from_email,
        to_email: recipientEmailRaw,
        to_name: recipientName || "",
        subject: personalizedSubject,
        html_body: personalizedHtml,
        attachments: (template as any).attachments || [],
      });
      if (!result.success) {
        throw new Error(result.error || "Python script failed");
      }

      sent++;
      await logEmail(userId, jobId, recipientEmailRaw, recipientName, personalizedSubject, "sent", null);
      processedEmails.add(recipientEmailKey);

      const profile = await Profile.findOne({ user_id: userId });
      if (profile) {
        profile.daily_email_count += 1;
        await profile.save();
      }
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Send failed";
      failed++;
      await logEmail(userId, jobId, recipientEmailRaw, recipientName, personalizedSubject, "failed", msg);
      processedEmails.add(recipientEmailKey);
    }

    await updateJobProgress(jobId, sent, failed);

    if (i < totalRecipients - 1) {
      const delaySeconds = calculateEmailDelaySec(i, totalRecipients);
      console.log(`[scheduler] job ${jobId} email ${i + 1}/${totalRecipients} — waiting ${Math.round(delaySeconds)}s`);
      await sleep(delaySeconds * 1000);
    }
  }

  const finalStatus = failed === totalRecipients && totalRecipients > 0 ? "failed" : "completed";
  await ScheduledEmail.updateOne(
    { _id: jobId },
    { status: finalStatus, emails_sent: sent, emails_failed: failed }
  );
  console.log(`[scheduler] job ${jobId} finished: ${sent} sent, ${failed} failed → ${finalStatus}`);

  await notifyUserAboutJobResult({
    userId,
    jobName: job.name,
    sent,
    failed,
    finalStatus,
  });
}

async function notifyUserAboutJobResult(opts: {
  userId: string;
  jobName: string;
  sent: number;
  failed: number;
  finalStatus: string;
}) {
  try {
    const [user, profile] = await Promise.all([
      User.findById(opts.userId).lean(),
      Profile.findOne({ user_id: opts.userId }).lean(),
    ]);
    if (!user?.email || !profile) return;

    const wantStatus = profile.notify_email_status !== false;
    const wantFailure = profile.notify_failure_alerts !== false;

    if (opts.failed > 0 && wantFailure) {
      await sendUserNotificationEmail({
        to: user.email,
        fullName: user.full_name,
        subject: `MailFlow alert: failures in "${opts.jobName}"`,
        title: "Email send failures",
        body: `Your campaign "${opts.jobName}" finished with ${opts.failed} failed and ${opts.sent} sent emails.\n\nOpen Logs & Reports in MailFlow for details.`,
      });
      return;
    }

    if (wantStatus) {
      await sendUserNotificationEmail({
        to: user.email,
        fullName: user.full_name,
        subject: `MailFlow update: "${opts.jobName}" ${opts.finalStatus}`,
        title: "Campaign status update",
        body: `Your campaign "${opts.jobName}" is now ${opts.finalStatus}.\n\nSent: ${opts.sent}\nFailed: ${opts.failed}`,
      });
    }
  } catch (err) {
    console.error("[scheduler] notification email failed:", err);
  }
}

async function logEmail(
  userId: string,
  scheduledId: string,
  recipientEmail: string,
  recipientName: string,
  subject: string,
  status: "sent" | "failed",
  errorMessage: string | null
): Promise<void> {
  await EmailLog.create({
    _id: uuidv4(),
    user_id: userId,
    scheduled_email_id: scheduledId,
    recipient_email: recipientEmail,
    recipient_name: recipientName || null,
    subject,
    status,
    error_message: errorMessage,
    sent_at: status === "sent" ? new Date() : null,
  });
}

async function updateJobProgress(jobId: string, sent: number, failed: number): Promise<void> {
  await ScheduledEmail.updateOne({ _id: jobId }, { emails_sent: sent, emails_failed: failed });
}
