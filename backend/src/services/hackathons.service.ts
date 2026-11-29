import { env } from "../config/env.js";
import { DevpostClient, type HackathonListing } from "../clients/devpost.client.js";

type CacheEntry = {
  key: string;
  fetchedAt: number;
  hackathons: HackathonListing[];
  total: number;
};

let cache: CacheEntry | null = null;

function cacheKey(opts: {
  search?: string;
  status?: string;
  orderBy?: string;
  page?: number;
  perPage?: number;
  mode?: string;
  region?: string;
}) {
  return JSON.stringify({
    search: opts.search || "",
    status: opts.status || "all",
    orderBy: opts.orderBy || "recently-added",
    page: opts.page || 1,
    perPage: opts.perPage || 24,
    mode: opts.mode || "all",
    region: opts.region || "all",
  });
}

function mergeUnique(lists: HackathonListing[][]): HackathonListing[] {
  const seen = new Set<string>();
  const out: HackathonListing[] = [];
  for (const list of lists) {
    for (const item of list) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

export class HackathonsService {
  static async list(opts: {
    search?: string;
    status?: "open" | "upcoming" | "all";
    orderBy?: "recently-added" | "nearest-deadline" | "prize-amount";
    page?: number;
    perPage?: number;
    mode?: "all" | "online" | "in-person";
    region?: "all" | "india" | "global";
    force?: boolean;
  }) {
    const region = opts.region || "all";
    const key = cacheKey({ ...opts, region });
    const ttlMs = env.HACKATHONS_CACHE_MINUTES * 60 * 1000;
    const now = Date.now();

    if (!opts.force && cache && cache.key === key && now - cache.fetchedAt < ttlMs) {
      return {
        hackathons: cache.hackathons,
        total: cache.total,
        cached: true,
        refreshed_at: new Date(cache.fetchedAt).toISOString(),
        source: "Devpost",
        region,
      };
    }

    const base = {
      status: opts.status,
      orderBy: opts.orderBy,
      page: opts.page,
      perPage: Math.min(50, Math.max(opts.perPage || 24, region === "india" ? 36 : 24)),
    };

    let hackathons: HackathonListing[] = [];
    let total = 0;

    if (region === "india") {
      // Bias Devpost search toward India. Tag India-query hits as India so
      // online Indian events without city names still appear.
      const indiaQuery = opts.search?.trim()
        ? `${opts.search.trim()} India`
        : "India";
      const [primary, indiaBoost] = await Promise.all([
        opts.search?.trim()
          ? DevpostClient.listHackathons({ ...base, search: opts.search.trim() })
          : Promise.resolve({ hackathons: [] as HackathonListing[], total: 0 }),
        DevpostClient.listHackathons({ ...base, search: indiaQuery }),
      ]);
      const indiaTagged = indiaBoost.hackathons.map((h) => ({
        ...h,
        region: "india" as const,
      }));
      hackathons = mergeUnique([
        primary.hackathons.filter((h) => h.region === "india"),
        indiaTagged,
      ]);
      total = hackathons.length;
    } else {
      const result = await DevpostClient.listHackathons({
        ...base,
        search: opts.search,
        perPage: opts.perPage,
      });
      hackathons = result.hackathons;
      total = result.total;

      if (region === "global") {
        hackathons = hackathons.filter((h) => h.region === "global");
        total = hackathons.length;
      }
    }

    if (opts.mode && opts.mode !== "all") {
      hackathons = hackathons.filter((h) => h.mode === opts.mode);
      total = hackathons.length;
    }

    cache = {
      key,
      fetchedAt: now,
      hackathons,
      total,
    };

    return {
      hackathons,
      total,
      cached: false,
      refreshed_at: new Date(now).toISOString(),
      source: "Devpost",
      region,
    };
  }
}
