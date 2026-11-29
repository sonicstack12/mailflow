import { Profile, PlatformSetting } from "../db/models.js";

async function getPlatformSetting(key: string, fallback: string) {
  const doc = await PlatformSetting.findOne({ key }).lean();
  return doc?.value ?? fallback;
}

export function isPremiumProfile(profile: {
  subscription_tier: string;
  subscription_expires_at?: Date | null;
}) {
  return (
    profile.subscription_tier === "premium" &&
    (!profile.subscription_expires_at || new Date(profile.subscription_expires_at) > new Date())
  );
}

export function isFreeTrialActive(profile: { free_trial_ends_at?: Date | null }) {
  if (!profile.free_trial_ends_at) return true; // legacy accounts without trial end
  return new Date(profile.free_trial_ends_at) > new Date();
}

export async function getFreeDailyLimit() {
  return Number(await getPlatformSetting("max_emails_per_day_free", "50"));
}

/** Resets daily counter if needed and returns send allowance. */
export async function checkUserSendAllowance(userId: string): Promise<{
  allowed: boolean;
  remaining: number;
  reason?: string;
}> {
  const profile = await Profile.findOne({ user_id: userId });
  if (!profile) return { allowed: false, remaining: 0, reason: "Profile not found" };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const lastReset = new Date(profile.last_email_reset_date);
  lastReset.setHours(0, 0, 0, 0);
  if (lastReset < today) {
    profile.daily_email_count = 0;
    profile.last_email_reset_date = today;
    await profile.save();
  }

  if (isPremiumProfile(profile)) {
    return { allowed: true, remaining: Infinity };
  }

  if (!isFreeTrialActive(profile)) {
    return {
      allowed: false,
      remaining: 0,
      reason: "Your free 1-month trial has ended. Request early bird premium or wait for eligibility.",
    };
  }

  const freeLimit = await getFreeDailyLimit();
  const remaining = Math.max(0, freeLimit - profile.daily_email_count);
  if (remaining <= 0) {
    return {
      allowed: false,
      remaining: 0,
      reason: `Daily free limit of ${freeLimit} emails reached. Upgrade to premium for unlimited sending.`,
    };
  }
  return { allowed: true, remaining };
}
