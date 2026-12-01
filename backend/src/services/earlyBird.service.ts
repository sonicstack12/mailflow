import { v4 as uuidv4 } from "uuid";
import { EarlyBirdRequest, Profile, User } from "../db/models.js";

export const EARLY_BIRD_LIMIT = 150;
export const EARLY_BIRD_MONTHLY_PRICE = 99;

export class EarlyBirdService {
  static async getStats() {
    const [approved, pending] = await Promise.all([
      EarlyBirdRequest.countDocuments({ status: "approved" }),
      EarlyBirdRequest.countDocuments({ status: "pending" }),
    ]);
    return {
      limit: EARLY_BIRD_LIMIT,
      approved,
      pending,
      remaining: Math.max(0, EARLY_BIRD_LIMIT - approved),
      monthly_price: EARLY_BIRD_MONTHLY_PRICE,
      open: approved < EARLY_BIRD_LIMIT,
    };
  }

  static async submitRequest(
    fullName: string,
    email: string,
    feedback?: {
      userId?: string;
      rating?: number;
      comments?: string;
      source?: "pricing" | "dashboard-timer";
    }
  ) {
    const normalizedEmail = email.toLowerCase().trim();
    const source = feedback?.source || "pricing";
    const stats = await this.getStats();
    if (!stats.open && source !== "dashboard-timer") {
      throw new Error("Early bird offer is full. Please use the free tier for now.");
    }

    const existingPending = await EarlyBirdRequest.findOne({
      email: normalizedEmail,
      status: "pending",
    });
    const notify = async (requestId: string, rating: number | null | undefined, comments: string | null | undefined) => {
      try {
        const { sendEarlyBirdAlertEmail } = await import("./systemMail.service.js");
        await sendEarlyBirdAlertEmail({
          fullName: fullName.trim(),
          email: normalizedEmail,
          rating: typeof rating === "number" ? rating : null,
          comments: comments || null,
          source,
          requestId,
        });
      } catch (err) {
        console.error("[early-bird] alert email failed:", err);
      }
    };

    if (existingPending) {
      existingPending.full_name = fullName.trim();
      existingPending.user_id = feedback?.userId || existingPending.user_id || null;
      existingPending.rating = typeof feedback?.rating === "number" ? feedback.rating : existingPending.rating ?? null;
      existingPending.comments = feedback?.comments?.trim() || existingPending.comments || null;
      existingPending.source = source;
      await existingPending.save();
      await notify(String(existingPending._id), existingPending.rating, existingPending.comments);
      return {
        id: existingPending._id,
        message: "Your existing request was updated with the latest feedback.",
      };
    }

    const existingApproved = await EarlyBirdRequest.findOne({
      email: normalizedEmail,
      status: "approved",
    });
    if (existingApproved) {
      if (source === "dashboard-timer") {
        existingApproved.full_name = fullName.trim();
        existingApproved.user_id = feedback?.userId || existingApproved.user_id || null;
        existingApproved.rating =
          typeof feedback?.rating === "number" ? feedback.rating : existingApproved.rating ?? null;
        existingApproved.comments = feedback?.comments?.trim() || existingApproved.comments || null;
        existingApproved.source = source;
        await existingApproved.save();
        await notify(String(existingApproved._id), existingApproved.rating, existingApproved.comments);
        return {
          id: existingApproved._id,
          message: "Thanks for the feedback!",
        };
      }
      throw new Error("This email is already approved for the early bird offer.");
    }

    const id = uuidv4();
    const rating = typeof feedback?.rating === "number" ? feedback.rating : null;
    const comments = feedback?.comments?.trim() || null;
    await EarlyBirdRequest.create({
      _id: id,
      user_id: feedback?.userId || null,
      full_name: fullName.trim(),
      email: normalizedEmail,
      rating,
      comments,
      source,
      status: "pending",
    });

    await notify(id, rating, comments);

    return {
      id,
      message:
        "Thanks! You will be notified once you are eligible for the early bird offer. Until then, please use the free tier.",
    };
  }

  static async listRequests(status?: string) {
    const filter = status && status !== "all" ? { status } : {};
    const rows = await EarlyBirdRequest.find(filter).sort({ created_at: -1 }).lean();
    const stats = await this.getStats();
    return {
      requests: rows.map((r) => ({
        id: r._id,
        user_id: r.user_id || null,
        full_name: r.full_name,
        email: r.email,
        rating: typeof r.rating === "number" ? r.rating : null,
        comments: r.comments || null,
        source: r.source || "pricing",
        status: r.status,
        admin_note: r.admin_note,
        reviewed_at: r.reviewed_at?.toISOString() || null,
        created_at: r.created_at.toISOString(),
      })),
      stats,
    };
  }

  static async reviewRequest(id: string, status: "approved" | "rejected", adminNote?: string) {
    const req = await EarlyBirdRequest.findById(id);
    if (!req) throw new Error("Request not found");
    if (req.status !== "pending") throw new Error("Only pending requests can be reviewed");

    if (status === "approved") {
      const stats = await this.getStats();
      if (!stats.open) {
        throw new Error("Early bird limit of 150 approved users has been reached.");
      }
    }

    req.status = status;
    req.admin_note = adminNote?.trim() || null;
    req.reviewed_at = new Date();
    await req.save();

    if (status === "approved") {
      const user = await User.findOne({ email: req.email }).lean();
      if (user) {
        const expires = new Date();
        expires.setMonth(expires.getMonth() + 1);
        await Profile.findOneAndUpdate(
          { user_id: user._id },
          {
            $set: {
              subscription_tier: "premium",
              subscription_expires_at: expires,
              early_bird: true,
            },
          }
        );
      }
    }

    return { ok: true as const };
  }
}
