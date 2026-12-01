import { v4 as uuidv4 } from "uuid";
import { FeatureAccessRequest, FeatureGate, PlatformSetting, User } from "../db/models.js";
import { isUserPremium } from "../utils/featureLimits.js";

export type FeatureMode = "hidden" | "open" | "locked";

export type FeatureGateDefinition = {
  key: string;
  name: string;
  description: string;
  path: string;
  order: number;
  /** Optional PlatformSetting key kept in sync for legacy checks */
  platformFlag?: string;
};

export const DEFAULT_FEATURE_GATES: FeatureGateDefinition[] = [
  {
    key: "smtp",
    name: "SMTP Settings",
    description: "Connect and manage SMTP providers",
    path: "/dashboard/smtp",
    order: 10,
  },
  {
    key: "templates",
    name: "Email Templates",
    description: "Create and manage email templates",
    path: "/dashboard/templates",
    order: 20,
  },
  {
    key: "cold_email",
    name: "AI Cold Email",
    description: "Generate personalized cold emails with AI",
    path: "/dashboard/cold-email",
    order: 30,
    platformFlag: "enable_ai_writer",
  },
  {
    key: "lead_cleaner",
    name: "Lead Cleaner",
    description: "Clean and validate lead lists",
    path: "/dashboard/lead-cleaner",
    order: 40,
    platformFlag: "enable_lead_cleaner",
  },
  {
    key: "scheduled",
    name: "Scheduled Emails",
    description: "Schedule and send bulk campaigns",
    path: "/dashboard/scheduled",
    order: 50,
  },
  {
    key: "logs",
    name: "Logs & Reports",
    description: "Delivery logs and campaign reports",
    path: "/dashboard/logs",
    order: 60,
  },
  {
    key: "ai_jobs",
    name: "AI Jobs",
    description: "Discover AI/tech job openings",
    path: "/dashboard/ai-jobs",
    order: 70,
    platformFlag: "enable_apply_with_email",
  },
  {
    key: "hackathons",
    name: "Hackathons",
    description: "Browse open hackathons",
    path: "/dashboard/hackathons",
    order: 80,
  },
  {
    key: "deliverability_score",
    name: "Deliverability Score",
    description: "Score email copy for inbox placement",
    path: "/dashboard/scheduled",
    order: 90,
    platformFlag: "enable_deliverability_score",
  },
  {
    key: "shareable_reports",
    name: "Shareable Reports",
    description: "Share public campaign report links",
    path: "/dashboard/scheduled",
    order: 100,
    platformFlag: "enable_shareable_reports",
  },
];

function mapDoc(doc: any) {
  return {
    id: doc._id,
    key: doc.key,
    name: doc.name,
    description: doc.description || "",
    path: doc.path || "",
    mode: doc.mode as FeatureMode,
    lock_message: doc.lock_message || "",
    unlock_via_premium: doc.unlock_via_premium !== false,
    unlock_via_details: doc.unlock_via_details !== false,
    allowed_user_ids: Array.isArray(doc.allowed_user_ids) ? doc.allowed_user_ids : [],
    order: doc.order ?? 0,
    updated_at: doc.updated_at?.toISOString?.() || null,
  };
}

async function syncPlatformFlag(key: string, mode: FeatureMode) {
  const def = DEFAULT_FEATURE_GATES.find((f) => f.key === key);
  if (!def?.platformFlag) return;
  const value = mode === "hidden" ? "false" : "true";
  await PlatformSetting.findOneAndUpdate(
    { key: def.platformFlag },
    { $set: { value }, $setOnInsert: { _id: uuidv4(), key: def.platformFlag } },
    { upsert: true }
  );
}

export class FeatureGateService {
  static async ensureDefaults() {
    for (const def of DEFAULT_FEATURE_GATES) {
      const existing = await FeatureGate.findOne({ key: def.key }).lean();
      if (existing) continue;
      await FeatureGate.create({
        _id: uuidv4(),
        key: def.key,
        name: def.name,
        description: def.description,
        path: def.path,
        mode: "open",
        lock_message: "This feature is locked. Upgrade to Premium or request access.",
        unlock_via_premium: true,
        unlock_via_details: true,
        allowed_user_ids: [],
        order: def.order,
      });
    }
  }

  static async listAdmin() {
    await this.ensureDefaults();
    const rows = await FeatureGate.find({}).sort({ order: 1, name: 1 }).lean();
    const userIds = [...new Set(rows.flatMap((r) => r.allowed_user_ids || []))];
    const users = userIds.length
      ? await User.find({ _id: { $in: userIds } }).select("_id email full_name").lean()
      : [];
    const userMap = new Map(users.map((u) => [u._id, u]));

    return {
      features: rows.map((r) => ({
        ...mapDoc(r),
        allowed_users: (r.allowed_user_ids || []).map((id) => {
          const u = userMap.get(id);
          return {
            id,
            email: u?.email || id,
            full_name: u?.full_name || null,
          };
        }),
      })),
    };
  }

  static async updateGate(
    key: string,
    patch: {
      mode?: FeatureMode;
      lock_message?: string;
      unlock_via_premium?: boolean;
      unlock_via_details?: boolean;
      allowed_user_ids?: string[];
      name?: string;
      description?: string;
    }
  ) {
    await this.ensureDefaults();
    const gate = await FeatureGate.findOne({ key });
    if (!gate) throw new Error("Feature not found");

    if (patch.mode) gate.mode = patch.mode;
    if (typeof patch.lock_message === "string") gate.lock_message = patch.lock_message;
    if (typeof patch.unlock_via_premium === "boolean") gate.unlock_via_premium = patch.unlock_via_premium;
    if (typeof patch.unlock_via_details === "boolean") gate.unlock_via_details = patch.unlock_via_details;
    if (Array.isArray(patch.allowed_user_ids)) {
      gate.allowed_user_ids = [...new Set(patch.allowed_user_ids.filter(Boolean))];
    }
    if (typeof patch.name === "string" && patch.name.trim()) gate.name = patch.name.trim();
    if (typeof patch.description === "string") gate.description = patch.description;

    await gate.save();
    await syncPlatformFlag(key, gate.mode as FeatureMode);
    return mapDoc(gate);
  }

  static async addAllowedUser(key: string, userId: string) {
    const gate = await FeatureGate.findOne({ key });
    if (!gate) throw new Error("Feature not found");
    if (!gate.allowed_user_ids.includes(userId)) {
      gate.allowed_user_ids.push(userId);
      await gate.save();
    }
    return mapDoc(gate);
  }

  static async removeAllowedUser(key: string, userId: string) {
    const gate = await FeatureGate.findOne({ key });
    if (!gate) throw new Error("Feature not found");
    gate.allowed_user_ids = (gate.allowed_user_ids || []).filter((id) => id !== userId);
    await gate.save();
    return mapDoc(gate);
  }

  static async resolveForUser(userId: string) {
    await this.ensureDefaults();
    const [gates, premium, pendingReqs] = await Promise.all([
      FeatureGate.find({}).sort({ order: 1 }).lean(),
      isUserPremium(userId),
      FeatureAccessRequest.find({ user_id: userId, status: "pending" }).select("feature_key").lean(),
    ]);
    const pendingKeys = new Set(pendingReqs.map((r) => r.feature_key));

    return gates.map((gate) => {
      const whitelisted = (gate.allowed_user_ids || []).includes(userId);
      const mode = gate.mode as FeatureMode;

      let visible = mode !== "hidden" || whitelisted;
      let canUse = false;
      let locked = false;

      if (whitelisted) {
        visible = true;
        canUse = true;
      } else if (mode === "open") {
        canUse = true;
      } else if (mode === "locked") {
        locked = true;
        if (gate.unlock_via_premium && premium) {
          canUse = true;
          locked = false;
        }
      }

      return {
        key: gate.key,
        name: gate.name,
        description: gate.description || "",
        path: gate.path || "",
        mode,
        visible,
        locked: locked && !canUse,
        can_use: canUse,
        lock_message: gate.lock_message || "",
        unlock_via_premium: gate.unlock_via_premium !== false,
        unlock_via_details: gate.unlock_via_details !== false,
        access_request_pending: pendingKeys.has(gate.key),
        order: gate.order ?? 0,
      };
    });
  }

  static async assertCanUse(userId: string, key: string) {
    const features = await this.resolveForUser(userId);
    const feature = features.find((f) => f.key === key);
    if (!feature || !feature.can_use) {
      throw new Error(feature?.lock_message || "This feature is not available for your account.");
    }
    return feature;
  }

  static async submitAccessRequest(
    userId: string,
    body: { feature_key: string; full_name: string; email: string; comments?: string }
  ) {
    await this.ensureDefaults();
    const gate = await FeatureGate.findOne({ key: body.feature_key }).lean();
    if (!gate) throw new Error("Feature not found");
    if (gate.mode !== "locked") throw new Error("This feature is not accepting access requests.");
    if (!gate.unlock_via_details) throw new Error("Access requests are disabled for this feature.");

    const existing = await FeatureAccessRequest.findOne({
      feature_key: body.feature_key,
      user_id: userId,
      status: "pending",
    }).lean();
    if (existing) {
      throw new Error("You already have a pending access request for this feature.");
    }

    const id = uuidv4();
    await FeatureAccessRequest.create({
      _id: id,
      feature_key: body.feature_key,
      user_id: userId,
      full_name: body.full_name.trim(),
      email: body.email.toLowerCase().trim(),
      comments: body.comments?.trim() || "",
      status: "pending",
    });

    return {
      id,
      message: "Access request submitted. An admin will review it shortly.",
    };
  }

  static async listAccessRequests(status?: string) {
    const filter = status && status !== "all" ? { status } : {};
    const rows = await FeatureAccessRequest.find(filter).sort({ created_at: -1 }).lean();
    return {
      requests: rows.map((r) => ({
        id: r._id,
        feature_key: r.feature_key,
        user_id: r.user_id,
        full_name: r.full_name,
        email: r.email,
        comments: r.comments || "",
        status: r.status,
        admin_note: r.admin_note,
        reviewed_at: r.reviewed_at?.toISOString() || null,
        created_at: r.created_at.toISOString(),
      })),
    };
  }

  static async reviewAccessRequest(id: string, status: "approved" | "rejected", adminNote?: string) {
    const req = await FeatureAccessRequest.findById(id);
    if (!req) throw new Error("Request not found");
    if (req.status !== "pending") throw new Error("Only pending requests can be reviewed");

    req.status = status;
    req.admin_note = adminNote?.trim() || null;
    req.reviewed_at = new Date();
    await req.save();

    if (status === "approved") {
      await this.addAllowedUser(req.feature_key, req.user_id);
    }

    return { ok: true as const };
  }
}
