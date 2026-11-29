import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { v4 as uuidv4 } from "uuid";
import { User, Profile, UserRole, PlatformSetting } from "../db/models.js";
import { signAccessToken } from "../auth/jwt.js";
import { sendVerificationEmail } from "./systemMail.service.js";

async function isEmailVerificationRequired() {
  const doc = await PlatformSetting.findOne({ key: "require_email_verification" }).lean();
  return (doc?.value ?? "true").toLowerCase() === "true";
}

const CODE_TTL_MS = 5 * 60 * 1000;

function makeVerificationCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export class AuthService {
  static async signup(body: { email: string; password: string; fullName: string }) {
    const email = body.email.toLowerCase().trim();
    const existing = await User.findOne({ email }).lean();
    if (existing) throw new Error("Email already exists");

    const userId = uuidv4();
    const hash = await bcrypt.hash(body.password, 12);
    const requireVerification = await isEmailVerificationRequired();
    const verificationCode = requireVerification ? makeVerificationCode() : null;

    await User.create({
      _id: userId,
      email,
      password_hash: hash,
      full_name: body.fullName,
      email_verified: !requireVerification,
      email_verification_token: verificationCode,
      email_verification_expires: verificationCode ? new Date(Date.now() + CODE_TTL_MS) : null,
    });

    const freeTrialEnds = new Date();
    freeTrialEnds.setMonth(freeTrialEnds.getMonth() + 1);

    await Profile.create({
      _id: uuidv4(),
      user_id: userId,
      subscription_tier: "free",
      last_email_reset_date: new Date(),
      free_trial_ends_at: freeTrialEnds,
    });

    await UserRole.create({
      _id: uuidv4(),
      user_id: userId,
      role: "user",
    });

    if (requireVerification && verificationCode) {
      try {
        await sendVerificationEmail(email, body.fullName, verificationCode);
      } catch (err: any) {
        // Roll back account if we cannot deliver verification mail
        await Promise.all([
          User.deleteOne({ _id: userId }),
          Profile.deleteOne({ user_id: userId }),
          UserRole.deleteMany({ user_id: userId }),
        ]);
        throw new Error(err?.message || "Failed to send verification email. Please try again later.");
      }

      return { requiresVerification: true as const };
    }

    const token = signAccessToken({ userId, email, roles: ["user"] });
    return { requiresVerification: false as const, token };
  }

  static async login(body: { email: string; password: string }) {
    const user = await User.findOne({ email: body.email.toLowerCase().trim() });
    if (!user) throw new Error("Invalid credentials");

    const ok = await bcrypt.compare(body.password, user.password_hash);
    if (!ok) throw new Error("Invalid credentials");

    const requireVerification = await isEmailVerificationRequired();
    if (requireVerification && user.email_verified === false) {
      throw new Error("Please verify your email before signing in. Enter the 6-digit code we sent you.");
    }

    const roleDocs = await UserRole.find({ user_id: user._id }).lean();
    const roles = roleDocs.map((r) => r.role as "admin" | "moderator" | "user");
    if (roles.length === 0) roles.push("user");

    return signAccessToken({ userId: user._id, email: user.email, roles });
  }

  static async verifyEmail(email: string, code: string) {
    const normalizedCode = code.replace(/\s+/g, "");
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user || !user.email_verification_token) {
      throw new Error("Invalid verification code.");
    }

    if (user.email_verified) {
      const roleDocs = await UserRole.find({ user_id: user._id }).lean();
      const roles = roleDocs.map((r) => r.role as "admin" | "moderator" | "user");
      if (roles.length === 0) roles.push("user");
      return signAccessToken({ userId: user._id, email: user.email, roles });
    }

    if (user.email_verification_expires && user.email_verification_expires.getTime() < Date.now()) {
      throw new Error("Verification code has expired. Please request a new one.");
    }

    if (user.email_verification_token !== normalizedCode) {
      throw new Error("Invalid verification code.");
    }

    user.email_verified = true;
    user.email_verification_token = null;
    user.email_verification_expires = null;
    await user.save();

    const roleDocs = await UserRole.find({ user_id: user._id }).lean();
    const roles = roleDocs.map((r) => r.role as "admin" | "moderator" | "user");
    if (roles.length === 0) roles.push("user");

    return signAccessToken({ userId: user._id, email: user.email, roles });
  }

  static async resendVerification(email: string) {
    const requireVerification = await isEmailVerificationRequired();
    if (!requireVerification) {
      return { ok: true as const, message: "Email verification is not required." };
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      // Do not leak whether the email exists
      return { ok: true as const, message: "If an account exists, a new code has been sent." };
    }

    if (user.email_verified) {
      return { ok: true as const, message: "Email is already verified. You can sign in." };
    }

    const verificationCode = makeVerificationCode();
    user.email_verification_token = verificationCode;
    user.email_verification_expires = new Date(Date.now() + CODE_TTL_MS);
    await user.save();

    await sendVerificationEmail(user.email, user.full_name || "there", verificationCode);
    return { ok: true as const, message: "A new 6-digit code has been sent. It expires in 5 minutes." };
  }

  static async getMe(userId: string, authRoles: string[]) {
    const user = await User.findById(userId).lean();
    if (!user) throw new Error("Unauthorized");

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const profile = await Profile.findOne({ user_id: userId });

    if (profile) {
      const lastReset = new Date(profile.last_email_reset_date);
      lastReset.setHours(0, 0, 0, 0);
      if (lastReset < today) {
        profile.daily_email_count = 0;
        profile.last_email_reset_date = today;
        await profile.save();
      }
    }

    const profileDoc = await Profile.findOne({ user_id: userId }).lean();

    return {
      user: {
        id: user._id,
        email: user.email,
        full_name: user.full_name,
        roles: authRoles,
        email_verified: user.email_verified !== false,
      },
      profile: profileDoc
        ? {
            user_id: profileDoc.user_id,
            subscription_tier: profileDoc.subscription_tier,
            subscription_expires_at: profileDoc.subscription_expires_at?.toISOString() || null,
            daily_email_count: profileDoc.daily_email_count,
            last_email_reset_date: profileDoc.last_email_reset_date.toISOString().split("T")[0],
            free_trial_ends_at: profileDoc.free_trial_ends_at?.toISOString() || null,
            early_bird: profileDoc.early_bird === true,
            notify_email_status: profileDoc.notify_email_status !== false,
            notify_failure_alerts: profileDoc.notify_failure_alerts !== false,
            notify_scheduled_reminders: profileDoc.notify_scheduled_reminders !== false,
            default_timezone: profileDoc.default_timezone || "Asia/Kolkata",
          }
        : null,
    };
  }

  static async changePassword(userId: string, body: { currentPassword: string; newPassword: string }) {
    const user = await User.findById(userId);
    if (!user) throw new Error("Unauthorized");

    const ok = await bcrypt.compare(body.currentPassword, user.password_hash);
    if (!ok) throw new Error("Current password is incorrect");

    const newHash = await bcrypt.hash(body.newPassword, 12);
    user.password_hash = newHash;
    await user.save();
  }
}
