import { existsSync, readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { v4 as uuidv4 } from "uuid";
import {
  Benefit,
  Feature,
  PlatformSetting,
  PricingPlan,
  Step,
  UseCase,
} from "./models.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

function resolveDataFile(name: string): string {
  const candidates = [
    join(process.cwd(), "src", "data", name),
    join(process.cwd(), "dist", "data", name),
    join(__dirname, "../data", name),
    join(__dirname, "../../src/data", name),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  throw new Error(`Missing data file: ${name} (looked in ${candidates.join(", ")})`);
}

const DEFAULT_PLATFORM_SETTINGS: Array<{ key: string; value: string }> = [
  { key: "site_name", value: "MailFlow" },
  { key: "support_email", value: "support@mailflow.app" },
  { key: "max_emails_per_day_free", value: "50" },
  { key: "premium_max_emails", value: "0" },
  { key: "free_log_retention_hours", value: "24" },
  { key: "premium_log_retention_hours", value: "168" },
  { key: "enable_signups", value: "true" },
  { key: "require_email_verification", value: "true" },
  { key: "enable_notifications", value: "true" },
  { key: "maintenance_mode", value: "false" },
  // Freemium growth features
  { key: "enable_ai_writer", value: "true" },
  { key: "free_ai_writer_daily_limit", value: "5" },
  { key: "enable_apply_with_email", value: "true" },
  { key: "free_apply_draft_daily_limit", value: "5" },
  { key: "enable_deliverability_score", value: "true" },
  { key: "enable_shareable_reports", value: "true" },
  { key: "enable_lead_cleaner", value: "true" },
];

export async function ensurePlatformSettings() {
  for (const s of DEFAULT_PLATFORM_SETTINGS) {
    await PlatformSetting.findOneAndUpdate(
      { key: s.key },
      { $setOnInsert: { _id: uuidv4(), key: s.key, value: s.value } },
      { upsert: true }
    );
  }

  // Migrate legacy free daily cap 250 → 50 (1-month free tier policy)
  await PlatformSetting.updateOne(
    { key: "max_emails_per_day_free", value: "250" },
    { $set: { value: "50" } }
  );
}

/** Idempotent: seeds landing-page CMS content when Feature collection is empty. */
export async function seedSiteContentIfEmpty() {
  const count = await Feature.countDocuments();
  if (count > 0) {
    console.log(`[db] site content already present (${count} features), skip seed`);
    return;
  }

  const raw = readFileSync(resolveDataFile("site-content.json"), "utf-8");
  const data = JSON.parse(raw) as {
    features?: Array<{ icon: string; title: string; description: string; order?: number; isActive?: boolean }>;
    benefits?: Array<{ icon: string; title: string; description: string; order?: number; isActive?: boolean }>;
    steps?: Array<{ number: string; title: string; description: string; icon: string; order?: number; isActive?: boolean }>;
    useCases?: Array<{ title: string; description: string; icon: string; order?: number; isActive?: boolean }>;
    pricingPlans?: Array<{
      name: string;
      icon: string;
      description: string;
      monthlyPrice: number;
      yearlyPrice: number;
      features: string[];
      cta: string;
      popular?: boolean;
      highlight?: string | null;
      order?: number;
      isActive?: boolean;
    }>;
  };

  if (data.features?.length) {
    await Feature.insertMany(
      data.features.map((row) => ({ _id: uuidv4(), isActive: true, order: 0, ...row })),
      { ordered: false }
    );
  }
  if (data.benefits?.length) {
    await Benefit.insertMany(
      data.benefits.map((row) => ({ _id: uuidv4(), isActive: true, order: 0, ...row })),
      { ordered: false }
    );
  }
  if (data.steps?.length) {
    await Step.insertMany(
      data.steps.map((row) => ({ _id: uuidv4(), isActive: true, order: 0, ...row })),
      { ordered: false }
    );
  }
  if (data.useCases?.length) {
    await UseCase.insertMany(
      data.useCases.map((row) => ({ _id: uuidv4(), isActive: true, order: 0, ...row })),
      { ordered: false }
    );
  }
  if (data.pricingPlans?.length) {
    await PricingPlan.insertMany(
      data.pricingPlans.map((row) => ({
        _id: uuidv4(),
        isActive: true,
        order: 0,
        popular: false,
        highlight: null,
        ...row,
      })),
      { ordered: false }
    );
  }

  console.log(
    `[db] seeded site content (features=${data.features?.length ?? 0}, benefits=${data.benefits?.length ?? 0}, steps=${data.steps?.length ?? 0}, useCases=${data.useCases?.length ?? 0}, pricing=${data.pricingPlans?.length ?? 0})`
  );
}

/** Safe for every boot — skips when data already exists (no Render Shell needed). */
export async function seedDirectoryDataIfEmpty() {
  await ensurePlatformSettings();
  await seedSiteContentIfEmpty();
}
