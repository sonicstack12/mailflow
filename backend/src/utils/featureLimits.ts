import { v4 as uuidv4 } from "uuid";
import { FeatureUsage, PlatformSetting, Profile } from "../db/models.js";
import { isPremiumProfile } from "./subscriptionLimits.js";

export async function getSetting(key: string, fallback: string) {
  const doc = await PlatformSetting.findOne({ key }).lean();
  return doc?.value ?? fallback;
}

export async function isFeatureEnabled(key: string, fallback = "true") {
  return (await getSetting(key, fallback)).toLowerCase() === "true";
}

export async function isUserPremium(userId: string) {
  const profile = await Profile.findOne({ user_id: userId }).lean();
  if (!profile) return false;
  return isPremiumProfile(profile);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

async function getOrCreateUsage(userId: string) {
  const usage_date = todayKey();
  let doc = await FeatureUsage.findOne({ user_id: userId, usage_date });
  if (!doc) {
    doc = await FeatureUsage.create({
      _id: uuidv4(),
      user_id: userId,
      usage_date,
      cold_email_count: 0,
      apply_draft_count: 0,
    });
  }
  return doc;
}

export type FeatureMeter = "cold_email" | "apply_draft";

export async function checkFeatureQuota(
  userId: string,
  meter: FeatureMeter
): Promise<{ allowed: boolean; used: number; limit: number; remaining: number; isPremium: boolean; reason?: string }> {
  const premium = await isUserPremium(userId);
  const usedField = meter === "cold_email" ? "cold_email_count" : "apply_draft_count";
  const limitKey =
    meter === "cold_email" ? "free_ai_writer_daily_limit" : "free_apply_draft_daily_limit";
  const defaultLimit = meter === "cold_email" ? "5" : "5";
  const freeLimit = Number(await getSetting(limitKey, defaultLimit));

  const usage = await getOrCreateUsage(userId);
  const used = Number((usage as any)[usedField] || 0);

  if (premium) {
    return { allowed: true, used, limit: Infinity, remaining: Infinity, isPremium: true };
  }

  const remaining = Math.max(0, freeLimit - used);
  if (remaining <= 0) {
    return {
      allowed: false,
      used,
      limit: freeLimit,
      remaining: 0,
      isPremium: false,
      reason: `Free daily limit of ${freeLimit} reached. Upgrade to Premium for unlimited access.`,
    };
  }

  return { allowed: true, used, limit: freeLimit, remaining, isPremium: false };
}

export async function incrementFeatureUsage(userId: string, meter: FeatureMeter) {
  const usage = await getOrCreateUsage(userId);
  if (meter === "cold_email") usage.cold_email_count += 1;
  else usage.apply_draft_count += 1;
  await usage.save();
  return usage;
}

export async function getFeatureUsageSummary(userId: string) {
  const premium = await isUserPremium(userId);
  const coldLimit = Number(await getSetting("free_ai_writer_daily_limit", "5"));
  const applyLimit = Number(await getSetting("free_apply_draft_daily_limit", "5"));
  const usage = await getOrCreateUsage(userId);

  return {
    isPremium: premium,
    cold_email: {
      used: usage.cold_email_count,
      limit: premium ? null : coldLimit,
      remaining: premium ? null : Math.max(0, coldLimit - usage.cold_email_count),
    },
    apply_draft: {
      used: usage.apply_draft_count,
      limit: premium ? null : applyLimit,
      remaining: premium ? null : Math.max(0, applyLimit - usage.apply_draft_count),
    },
    features: {
      enable_ai_writer: await isFeatureEnabled("enable_ai_writer", "true"),
      enable_apply_with_email: await isFeatureEnabled("enable_apply_with_email", "true"),
      enable_deliverability_score: await isFeatureEnabled("enable_deliverability_score", "true"),
      enable_shareable_reports: await isFeatureEnabled("enable_shareable_reports", "true"),
      enable_lead_cleaner: await isFeatureEnabled("enable_lead_cleaner", "true"),
    },
  };
}
