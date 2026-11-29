import { env } from "../config/env.js";

export type SerperJobResult = {
  title: string;
  company: string;
  location: string;
  employment_type: string;
  description: string;
  apply_url: string;
  source: string;
  salary_range: string;
  posted_label: string;
  domain_hint: string;
};

type SerperOrganic = {
  title?: string;
  link?: string;
  snippet?: string;
  date?: string;
  source?: string;
  position?: number;
};

type SerperSearchResponse = {
  organic?: SerperOrganic[];
  knowledgeGraph?: { title?: string; website?: string; description?: string };
  error?: string;
  message?: string;
};

const JOB_BOARD_HINTS = [
  "linkedin.com",
  "naukri.com",
  "indeed.com",
  "glassdoor.com",
  "lever.co",
  "greenhouse.io",
  "wellfound.com",
  "angel.co",
  "internshala.com",
  "foundit.in",
  "monster.com",
  "hirist.com",
  "instahyre.com",
  "cutshort.io",
  "jobs.",
  "careers.",
  "/jobs",
  "/careers",
  "/job/",
];

function hostnameOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function looksLikeJobResult(title: string, link: string, snippet: string): boolean {
  const hay = `${title} ${snippet} ${link}`.toLowerCase();
  if (JOB_BOARD_HINTS.some((h) => hay.includes(h))) return true;
  return /\b(hiring|job|opening|vacancy|recruit|career|apply|position|role)\b/i.test(hay);
}

function guessCompany(title: string, source: string, link: string): string {
  // Common patterns: "Role at Company" / "Role - Company" / "Company hiring Role"
  const atMatch = title.match(/\bat\s+([^|\-–—]+)$/i);
  if (atMatch?.[1]) return atMatch[1].trim().slice(0, 120);

  const dashParts = title.split(/\s[-–—|]\s/);
  if (dashParts.length >= 2) {
    const last = dashParts[dashParts.length - 1].trim();
    if (last.length > 1 && last.length < 80) return last;
  }

  if (source?.trim()) return source.trim().slice(0, 120);

  const host = hostnameOf(link);
  if (host) {
    const brand = host.split(".")[0];
    if (brand && !["linkedin", "naukri", "indeed", "glassdoor", "www"].includes(brand)) {
      return brand.charAt(0).toUpperCase() + brand.slice(1);
    }
  }
  return "Company";
}

function buildQuery(params: {
  searchQuery: string;
  experienceLevel: string;
  preferredLocations: string[];
  remoteOk: boolean;
}): string {
  const parts = [params.searchQuery, "hiring", "apply"];
  if (params.experienceLevel && params.experienceLevel !== "any") {
    parts.push(params.experienceLevel);
  }
  if (params.preferredLocations.length) {
    parts.push(params.preferredLocations.join(" "));
  } else {
    parts.push("India");
  }
  if (params.remoteOk) parts.push("remote");
  return parts.filter(Boolean).join(" ");
}

/**
 * Serper Google Search client (https://google.serper.dev)
 * API key must come from .env — never hardcode.
 */
export class SerperClient {
  static isConfigured(): boolean {
    return Boolean(env.SERPER_API_KEY?.trim());
  }

  static async search(query: string): Promise<SerperOrganic[]> {
    if (!this.isConfigured()) {
      throw new Error("SERPER_API_KEY is not configured in .env");
    }

    const url = new URL("https://google.serper.dev/search");
    url.searchParams.set("q", query);
    url.searchParams.set("apiKey", env.SERPER_API_KEY);
    url.searchParams.set("num", "10");

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    const data = (await res.json()) as SerperSearchResponse;
    if (!res.ok) {
      throw new Error(data.message || data.error || `Serper API error (${res.status})`);
    }

    return Array.isArray(data.organic) ? data.organic : [];
  }

  static async findJobs(params: {
    domains: Array<{ id: string; label: string; searchQuery: string }>;
    experienceLevel: string;
    preferredLocations: string[];
    remoteOk: boolean;
    limit: number;
  }): Promise<SerperJobResult[]> {
    if (!this.isConfigured()) {
      throw new Error("SERPER_API_KEY is not configured in .env");
    }

    const jobs: SerperJobResult[] = [];
    const seenUrls = new Set<string>();

    // Cap parallel domain searches for free-tier friendliness
    const domains = params.domains.slice(0, 6);
    const perDomain = Math.max(3, Math.ceil(params.limit / Math.max(1, domains.length)));

    for (const domain of domains) {
      const q = buildQuery({
        searchQuery: domain.searchQuery,
        experienceLevel: params.experienceLevel,
        preferredLocations: params.preferredLocations,
        remoteOk: params.remoteOk,
      });

      let organic: SerperOrganic[] = [];
      try {
        organic = await this.search(q);
      } catch (err) {
        // Continue other domains if one query fails
        console.error(`[serper] search failed for ${domain.id}:`, err instanceof Error ? err.message : err);
        continue;
      }

      let added = 0;
      for (const row of organic) {
        if (added >= perDomain) break;
        const title = String(row.title || "").trim();
        const apply_url = String(row.link || "").trim();
        const description = String(row.snippet || "").trim();
        if (!title || !apply_url || !/^https?:\/\//i.test(apply_url)) continue;
        if (!looksLikeJobResult(title, apply_url, description)) continue;

        const key = apply_url.split("?")[0].toLowerCase();
        if (seenUrls.has(key)) continue;
        seenUrls.add(key);

        const source = String(row.source || hostnameOf(apply_url) || "Google").trim();
        jobs.push({
          title: title.slice(0, 200),
          company: guessCompany(title, source, apply_url),
          location: params.preferredLocations[0] || (params.remoteOk ? "Remote / India" : "India"),
          employment_type: "Full-time",
          description: description.slice(0, 800),
          apply_url,
          source,
          salary_range: "",
          posted_label: String(row.date || "").trim(),
          domain_hint: domain.id,
        });
        added += 1;
      }
    }

    return jobs.slice(0, params.limit);
  }
}
