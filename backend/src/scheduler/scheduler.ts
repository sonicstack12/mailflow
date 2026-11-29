import cron from "node-cron";
import { ScheduledEmail, Profile, User } from "../db/models.js";
import { processScheduledJob } from "./emailWorker.js";
import { sendUserNotificationEmail } from "../services/systemMail.service.js";

/** Jobs currently running in this process — prevents double-processing on resume. */
const activeJobIds = new Set<string>();

async function processReadyJobs() {
  try {
    const now = new Date();

    // 1) New due campaigns
    const pendingJobs = await ScheduledEmail.find({
      status: "pending",
      scheduled_time: { $lte: now },
    })
      .sort({ scheduled_time: 1 })
      .limit(5)
      .lean();

    // 2) Interrupted / in-progress campaigns to resume
    const resumeJobs = await ScheduledEmail.find({
      status: "sending",
      _id: { $nin: [...activeJobIds] },
    })
      .sort({ updated_at: 1 })
      .limit(5)
      .lean();

    const jobs = [...pendingJobs, ...resumeJobs].filter(
      (job, index, arr) => arr.findIndex((j) => j._id === job._id) === index
    );

    if (jobs.length === 0) return;

    console.log(
      `[scheduler] found ${jobs.length} job(s) (${pendingJobs.length} pending, ${resumeJobs.length} to resume)`
    );

    for (const job of jobs) {
      if (activeJobIds.has(job._id)) continue;

      if (job.status === "pending") {
        const updateResult = await ScheduledEmail.updateOne(
          { _id: job._id, status: "pending" },
          { status: "sending" }
        );
        if (updateResult.modifiedCount === 0) continue;
      } else if (job.status === "sending") {
        // Claim for resume — skip if another tick already claimed it
        if (activeJobIds.has(job._id)) continue;
      }

      activeJobIds.add(job._id);
      try {
        await processScheduledJob({ ...job, status: "sending" } as any);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Unknown error";
        console.error(`[scheduler] job ${job._id} crashed (left as sending for resume): ${msg}`);
        // Keep status "sending" so the next tick can resume from EmailLog progress
        await ScheduledEmail.updateOne({ _id: job._id }, { status: "sending" });
      } finally {
        activeJobIds.delete(job._id);
      }
    }
  } catch (err: unknown) {
    console.error("[scheduler] tick error:", err);
  }
}

/** Notify users ~15 minutes before a pending campaign starts. */
async function sendScheduledReminders() {
  try {
    const now = new Date();
    const windowStart = new Date(now.getTime() + 14 * 60_000);
    const windowEnd = new Date(now.getTime() + 16 * 60_000);

    const jobs = await ScheduledEmail.find({
      status: "pending",
      reminder_sent: { $ne: true },
      scheduled_time: { $gte: windowStart, $lte: windowEnd },
    })
      .limit(20)
      .lean();

    for (const job of jobs) {
      const [profile, user] = await Promise.all([
        Profile.findOne({ user_id: job.user_id }).lean(),
        User.findById(job.user_id).lean(),
      ]);
      if (!user?.email || !profile || profile.notify_scheduled_reminders === false) {
        await ScheduledEmail.updateOne({ _id: job._id }, { $set: { reminder_sent: true } });
        continue;
      }

      try {
        await sendUserNotificationEmail({
          to: user.email,
          fullName: user.full_name,
          subject: `Reminder: "${job.name}" starts soon`,
          title: "Scheduled email reminder",
          body: `Your campaign "${job.name}" is scheduled to start around ${new Date(job.scheduled_time).toLocaleString()} (${job.timezone}).\n\nRecipients: ${job.recipient_count}`,
        });
      } catch (err) {
        console.error(`[scheduler] reminder failed for job ${job._id}:`, err);
      }

      await ScheduledEmail.updateOne({ _id: job._id }, { $set: { reminder_sent: true } });
    }
  } catch (err) {
    console.error("[scheduler] reminder tick error:", err);
  }
}

export function startScheduler() {
  cron.schedule("* * * * *", () => {
    void processReadyJobs();
    void sendScheduledReminders();
  });
  // Resume any interrupted campaigns soon after boot
  setTimeout(() => {
    void processReadyJobs();
  }, 5_000);
  console.log("[scheduler] started — pending + resume checks every minute");
}
