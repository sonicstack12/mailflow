import { createHash } from "node:crypto";
import { v4 as uuidv4 } from "uuid";
import { env } from "../config/env.js";
import { JOB_DOMAINS, JOB_DOMAIN_IDS, resolveDomains } from "../constants/jobDomains.js";
import { SerperClient } from "../clients/serper.client.js";
import { AiJobListing, JobInterest } from "../db/models.js";

function fingerprintOf(title: string, company: string, applyUrl: string): string {
  return createHash("sha256")
    .update(`${title.trim().toLowerCase()}|${company.trim().toLowerCase()}|${applyUrl.trim()}`)
    .digest("hex")
    .slice(0, 40);
}

function mapListing(doc: {
  _id: string;
  domain_id: string;
  title: string;
  company: string;
  location?: string;
  employment_type?: string;
  description?: string;
  apply_url: string;
  source?: string;
  salary_range?: string;
  posted_label?: string;
  fetched_at: Date;
}) {
  return {
    id: doc._id,
    domain_id: doc.domain_id,
    title: doc.title,
    company: doc.company,
    location: doc.location || "",
    employment_type: doc.employment_type || "Full-time",
    description: doc.description || "",
    apply_url: doc.apply_url,
    source: doc.source || "Web",
    salary_range: doc.salary_range || "",
    posted_label: doc.posted_label || "",
    fetched_at: doc.fetched_at.toISOString(),
  };
}

export class AiJobsService {
  static getDomains() {
    return JOB_DOMAINS.map(({ id, label, category }) => ({ id, label, category }));
  }

  static async getInterest(userId: string) {
    const doc = await JobInterest.findOne({ user_id: userId }).lean();
    if (!doc) {
      return {
        domains: [] as string[],
        experience_level: "any",
        preferred_locations: [] as string[],
        remote_ok: true,
        last_refreshed_at: null as string | null,
        search_configured: SerperClient.isConfigured(),
      };
    }
    return {
      domains: doc.domains || [],
      experience_level: doc.experience_level || "any",
      preferred_locations: doc.preferred_locations || [],
      remote_ok: doc.remote_ok !== false,
      last_refreshed_at: doc.last_refreshed_at ? doc.last_refreshed_at.toISOString() : null,
      search_configured: SerperClient.isConfigured(),
    };
  }

  static async saveInterest(
    userId: string,
    body: {
      domains: string[];
      experience_level?: string;
      preferred_locations?: string[];
      remote_ok?: boolean;
    }
  ) {
    const uniqueDomains = [...new Set(body.domains.map((d) => d.trim()).filter(Boolean))];
    if (uniqueDomains.length === 0) {
      throw new Error("Select at least one domain");
    }
    const invalid = uniqueDomains.filter((id) => !JOB_DOMAIN_IDS.has(id));
    if (invalid.length) {
      throw new Error(`Unknown domain(s): ${invalid.join(", ")}`);
    }

    const experience_level = body.experience_level || "any";
    const preferred_locations = (body.preferred_locations || [])
      .map((l) => l.trim())
      .filter(Boolean)
      .slice(0, 8);
    const remote_ok = body.remote_ok !== false;

    const existing = await JobInterest.findOne({ user_id: userId }).lean();
    if (existing) {
      await JobInterest.updateOne(
        { user_id: userId },
        {
          domains: uniqueDomains,
          experience_level,
          preferred_locations,
          remote_ok,
        }
      );
    } else {
      await JobInterest.create({
        _id: uuidv4(),
        user_id: userId,
        domains: uniqueDomains,
        experience_level,
        preferred_locations,
        remote_ok,
        last_refreshed_at: null,
      });
    }

    return this.getInterest(userId);
  }

  static async listJobs(userId: string, domainId?: string) {
    const filter: Record<string, unknown> = { user_id: userId };
    if (domainId) filter.domain_id = domainId;

    const rows = await AiJobListing.find(filter).sort({ fetched_at: -1 }).limit(100).lean();
    return rows.map(mapListing);
  }

  static async refreshJobs(userId: string, opts?: { force?: boolean }) {
    if (!SerperClient.isConfigured()) {
      throw new Error("SERPER_API_KEY is not set. Add it to backend/.env to enable AI Jobs search.");
    }

    const interest = await JobInterest.findOne({ user_id: userId });
    if (!interest || !interest.domains?.length) {
      throw new Error("Save your job interests before searching for openings.");
    }

    const cacheHours = env.AI_JOBS_CACHE_HOURS;
    const cooldownMs = env.AI_JOBS_REFRESH_COOLDOWN_SEC * 1000;
    const now = Date.now();

    if (!opts?.force && interest.last_refreshed_at) {
      const elapsed = now - interest.last_refreshed_at.getTime();
      if (elapsed < cooldownMs) {
        const waitSec = Math.ceil((cooldownMs - elapsed) / 1000);
        throw new Error(`Please wait ${waitSec}s before refreshing again.`);
      }
    }

    if (!opts?.force && interest.last_refreshed_at) {
      const ageMs = now - interest.last_refreshed_at.getTime();
      if (ageMs < cacheHours * 60 * 60 * 1000) {
        const jobs = await this.listJobs(userId);
        return {
          jobs,
          cached: true,
          refreshed_at: interest.last_refreshed_at.toISOString(),
          message: `Showing cached results (refreshed within ${cacheHours}h).`,
        };
      }
    }

    const domains = resolveDomains(interest.domains);
    if (!domains.length) {
      throw new Error("No valid domains found on your profile.");
    }

    const rawJobs = await SerperClient.findJobs({
      domains: domains.map((d) => ({
        id: d.id,
        label: d.label,
        searchQuery: d.searchQuery,
      })),
      experienceLevel: interest.experience_level || "any",
      preferredLocations: interest.preferred_locations || [],
      remoteOk: interest.remote_ok !== false,
      limit: Math.min(24, Math.max(8, domains.length * 4)),
    });

    const fetchedAt = new Date();
    const domainIdSet = new Set(domains.map((d) => d.id));
    const fallbackDomain = domains[0].id;

    await AiJobListing.deleteMany({ user_id: userId });

    const toInsert = [];
    const seen = new Set<string>();
    for (const job of rawJobs) {
      const fp = fingerprintOf(job.title, job.company, job.apply_url);
      if (seen.has(fp)) continue;
      seen.add(fp);

      const domain_id =
        job.domain_hint && domainIdSet.has(job.domain_hint) ? job.domain_hint : fallbackDomain;

      toInsert.push({
        _id: uuidv4(),
        user_id: userId,
        domain_id,
        title: job.title,
        company: job.company,
        location: job.location,
        employment_type: job.employment_type,
        description: job.description,
        apply_url: job.apply_url,
        source: job.source,
        salary_range: job.salary_range,
        posted_label: job.posted_label,
        fingerprint: fp,
        fetched_at: fetchedAt,
      });
    }

    if (toInsert.length) {
      await AiJobListing.insertMany(toInsert, { ordered: false });
    }

    interest.last_refreshed_at = fetchedAt;
    await interest.save();

    const jobs = await this.listJobs(userId);
    return {
      jobs,
      cached: false,
      refreshed_at: fetchedAt.toISOString(),
      message:
        jobs.length > 0
          ? `Found ${jobs.length} personalized opening(s).`
          : "No openings matched. Try different domains or refresh later.",
    };
  }
}
