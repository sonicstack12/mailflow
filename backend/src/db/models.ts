import mongoose, { Schema } from "mongoose";

// User Model
const userSchema = new Schema(
  {
    _id: { type: String, required: true },
    email: { type: String, required: true, unique: true, index: true },
    password_hash: { type: String, required: true },
    full_name: { type: String, default: null },
    email_verified: { type: Boolean, default: false, index: true },
    email_verification_token: { type: String, default: null, index: true },
    email_verification_expires: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "userdata",
  }
);

// Profile Model
const profileSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, unique: true, ref: "User", index: true },
    subscription_tier: { type: String, enum: ["free", "premium"], default: "free", required: true },
    subscription_expires_at: { type: Date, default: null },
    daily_email_count: { type: Number, default: 0 },
    last_email_reset_date: { type: Date, required: true },
    free_trial_ends_at: { type: Date, default: null },
    notify_email_status: { type: Boolean, default: true },
    notify_failure_alerts: { type: Boolean, default: true },
    notify_scheduled_reminders: { type: Boolean, default: true },
    default_timezone: { type: String, default: "Asia/Kolkata" },
    early_bird: { type: Boolean, default: false },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Early bird premium interest requests (admin approve/reject)
const earlyBirdRequestSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, default: null, ref: "User", index: true },
    full_name: { type: String, required: true },
    email: { type: String, required: true, index: true },
    rating: { type: Number, min: 1, max: 5, default: null },
    comments: { type: String, default: null },
    source: { type: String, enum: ["pricing", "dashboard-timer"], default: "pricing" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
      index: true,
    },
    admin_note: { type: String, default: null },
    reviewed_at: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "early_bird_requests",
  }
);

earlyBirdRequestSchema.index({ email: 1, status: 1 });

// User Role Model
const userRoleSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    role: { type: String, enum: ["admin", "moderator", "user"], required: true },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: false },
  }
);

userRoleSchema.index({ user_id: 1, role: 1 }, { unique: true });

// Platform Settings Model
const platformSettingSchema = new Schema(
  {
    _id: { type: String, required: true },
    key: { type: String, required: true, unique: true, index: true },
    value: { type: String, required: true },
  },
  {
    timestamps: { createdAt: false, updatedAt: "updated_at" },
  }
);

// SMTP Config Model
const smtpConfigSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    name: { type: String, required: true },
    host: { type: String, required: true },
    port: { type: Number, default: 587, required: true },
    from_name: { type: String, required: true },
    from_email: { type: String, required: true },
    username: { type: String, required: true },
    password_enc: { type: String, required: true },
    is_default: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "inactive", "testing"], default: "inactive" },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Email Template Model
const emailTemplateSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    name: { type: String, required: true },
    subject: { type: String, required: true },
    html_content: { type: String, required: true },
    variables: { type: [String], default: [] },
    tier: { type: String, enum: ["standard", "premium"], default: "standard" },
    attachments: { type: [{ filename: String, content_type: String, data: String }], default: [] },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Scheduled Email Model
const scheduledEmailSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    name: { type: String, required: true },
    template_id: { type: String, default: null, ref: "EmailTemplate" },
    smtp_config_id: { type: String, default: null, ref: "SmtpConfig" },
    recipients: { type: Schema.Types.Mixed, required: true },
    recipient_count: { type: Number, default: 0, required: true },
    scheduled_time: { type: Date, required: true, index: true },
    timezone: { type: String, default: "UTC", required: true },
    status: {
      type: String,
      enum: ["pending", "sending", "completed", "failed", "cancelled"],
      default: "pending",
      required: true,
      index: true,
    },
    emails_sent: { type: Number, default: 0 },
    emails_failed: { type: Number, default: 0 },
    reminder_sent: { type: Boolean, default: false },
    share_enabled: { type: Boolean, default: false },
    share_token: { type: String, default: null },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

scheduledEmailSchema.index({ status: 1, scheduled_time: 1 });
scheduledEmailSchema.index({ status: 1, reminder_sent: 1, scheduled_time: 1 });
scheduledEmailSchema.index({ share_token: 1 }, { unique: true, sparse: true });

// Email Log Model
const emailLogSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    scheduled_email_id: { type: String, default: null, ref: "ScheduledEmail", index: true },
    recipient_email: { type: String, required: true },
    recipient_name: { type: String, default: null },
    subject: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "sent", "failed", "bounced"],
      default: "pending",
      required: true,
    },
    error_message: { type: String, default: null },
    sent_at: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: false },
  }
);

emailLogSchema.index({ created_at: -1 });

// Activity Log Model
const activityLogSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    action: { type: String, required: true },
    details: { type: Schema.Types.Mixed, default: null },
    ip_address: { type: String, default: null },
    user_agent: { type: String, default: null },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: false },
  }
);

activityLogSchema.index({ created_at: -1 });

// Migration Model
const migrationSchema = new Schema(
  {
    _id: { type: String, required: true },
  },
  {
    timestamps: { createdAt: "applied_at", updatedAt: false },
  }
);

// Feature Model
const featureSchema = new Schema(
  {
    _id: { type: String, required: true },
    icon: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Step Model (How It Works)
const stepSchema = new Schema(
  {
    _id: { type: String, required: true },
    number: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, required: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Benefit Model
const benefitSchema = new Schema(
  {
    _id: { type: String, required: true },
    icon: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Use Case Model
const useCaseSchema = new Schema(
  {
    _id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, required: true },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Pricing Plan Model
const pricingPlanSchema = new Schema(
  {
    _id: { type: String, required: true },
    name: { type: String, required: true },
    icon: { type: String, required: true },
    description: { type: String, required: true },
    monthlyPrice: { type: Number, required: true },
    yearlyPrice: { type: Number, required: true },
    features: { type: [String], required: true },
    cta: { type: String, required: true },
    popular: { type: Boolean, default: false },
    highlight: { type: String, default: null },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// AI Jobs — user domain interests
const jobInterestSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, unique: true, ref: "User", index: true },
    domains: { type: [String], default: [], required: true },
    experience_level: {
      type: String,
      enum: ["fresher", "junior", "mid", "senior", "any"],
      default: "any",
    },
    preferred_locations: { type: [String], default: [] },
    remote_ok: { type: Boolean, default: true },
    last_refreshed_at: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "job_interests",
  }
);

// AI Jobs — personalized openings cached per user
const aiJobListingSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    domain_id: { type: String, required: true, index: true },
    title: { type: String, required: true },
    company: { type: String, required: true },
    location: { type: String, default: "" },
    employment_type: { type: String, default: "Full-time" },
    description: { type: String, default: "" },
    apply_url: { type: String, required: true },
    source: { type: String, default: "Web" },
    salary_range: { type: String, default: "" },
    posted_label: { type: String, default: "" },
    fingerprint: { type: String, required: true, index: true },
    fetched_at: { type: Date, required: true, index: true },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "ai_job_listings",
  }
);

aiJobListingSchema.index({ user_id: 1, fingerprint: 1 }, { unique: true });
aiJobListingSchema.index({ user_id: 1, fetched_at: -1 });

export const User = mongoose.model("User", userSchema);
export const Profile = mongoose.model("Profile", profileSchema);
export const EarlyBirdRequest = mongoose.model("EarlyBirdRequest", earlyBirdRequestSchema);
export const UserRole = mongoose.model("UserRole", userRoleSchema);
export const PlatformSetting = mongoose.model("PlatformSetting", platformSettingSchema);
export const SmtpConfig = mongoose.model("SmtpConfig", smtpConfigSchema);
export const EmailTemplate = mongoose.model("EmailTemplate", emailTemplateSchema);
export const ScheduledEmail = mongoose.model("ScheduledEmail", scheduledEmailSchema);
export const EmailLog = mongoose.model("EmailLog", emailLogSchema);
export const ActivityLog = mongoose.model("ActivityLog", activityLogSchema);
export const Migration = mongoose.model("Migration", migrationSchema);
export const JobInterest = mongoose.model("JobInterest", jobInterestSchema);
export const AiJobListing = mongoose.model("AiJobListing", aiJobListingSchema);

// Daily freemium feature usage (AI writer, apply drafts, etc.)
const featureUsageSchema = new Schema(
  {
    _id: { type: String, required: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    usage_date: { type: String, required: true, index: true }, // YYYY-MM-DD UTC
    cold_email_count: { type: Number, default: 0 },
    apply_draft_count: { type: Number, default: 0 },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "feature_usage",
  }
);
featureUsageSchema.index({ user_id: 1, usage_date: 1 }, { unique: true });

export const FeatureUsage = mongoose.model("FeatureUsage", featureUsageSchema);

// Admin-controlled product feature gates (show / lock / per-user unlock)
const featureGateSchema = new Schema(
  {
    _id: { type: String, required: true },
    key: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    description: { type: String, default: "" },
    path: { type: String, default: "" },
    /** hidden = not shown; open = usable; locked = shown but needs premium/details/whitelist */
    mode: {
      type: String,
      enum: ["hidden", "open", "locked"],
      default: "open",
      required: true,
      index: true,
    },
    lock_message: {
      type: String,
      default: "This feature requires Premium or an approved access request.",
    },
    unlock_via_premium: { type: Boolean, default: true },
    unlock_via_details: { type: Boolean, default: true },
    allowed_user_ids: { type: [String], default: [] },
    order: { type: Number, default: 0 },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "feature_gates",
  }
);

const featureAccessRequestSchema = new Schema(
  {
    _id: { type: String, required: true },
    feature_key: { type: String, required: true, index: true },
    user_id: { type: String, required: true, ref: "User", index: true },
    full_name: { type: String, required: true },
    email: { type: String, required: true, index: true },
    comments: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      required: true,
      index: true,
    },
    admin_note: { type: String, default: null },
    reviewed_at: { type: Date, default: null },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "feature_access_requests",
  }
);

featureAccessRequestSchema.index({ feature_key: 1, user_id: 1, status: 1 });

export const FeatureGate = mongoose.model("FeatureGate", featureGateSchema);
export const FeatureAccessRequest = mongoose.model("FeatureAccessRequest", featureAccessRequestSchema);

// Dynamic Content Models
export const Feature = mongoose.model("Feature", featureSchema);
export const Step = mongoose.model("Step", stepSchema);
export const Benefit = mongoose.model("Benefit", benefitSchema);
export const UseCase = mongoose.model("UseCase", useCaseSchema);
export const PricingPlan = mongoose.model("PricingPlan", pricingPlanSchema);

