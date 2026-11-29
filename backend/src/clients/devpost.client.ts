export type HackathonListing = {
  id: string;
  title: string;
  url: string;
  organization: string;
  location: string;
  region: "india" | "global";
  mode: "online" | "in-person" | "unknown";
  status: string;
  dates: string;
  time_left: string;
  themes: string[];
  prize_label: string;
  registrations: number;
  thumbnail_url: string | null;
  invite_only: boolean;
  source: "Devpost";
};

const INDIA_MARKERS = [
  "india",
  "indian",
  "mumbai",
  "delhi",
  "new delhi",
  "bengaluru",
  "bangalore",
  "hyderabad",
  "chennai",
  "pune",
  "kolkata",
  "calcutta",
  "ahmedabad",
  "jaipur",
  "surat",
  "noida",
  "gurgaon",
  "gurugram",
  "kochi",
  "cochin",
  "trivandrum",
  "thiruvananthapuram",
  "chandigarh",
  "indore",
  "lucknow",
  "nagpur",
  "coimbatore",
  "mysore",
  "mysuru",
  "vadodara",
  "bhopal",
  "visakhapatnam",
  "goa",
  "kerala",
  "karnataka",
  "maharashtra",
  "tamil nadu",
  "tamilnadu",
  "telangana",
  "andhra",
  "rajasthan",
  "gujarat",
  "west bengal",
  "uttar pradesh",
  "haryana",
  "punjab",
  "iit ",
  "nit ",
  "bits pilani",
  "vit ",
  "srm ",
];

export function detectHackathonRegion(input: {
  location: string;
  title: string;
  organization: string;
}): "india" | "global" {
  const haystack = `${input.location} ${input.title} ${input.organization}`.toLowerCase();
  return INDIA_MARKERS.some((marker) => haystack.includes(marker)) ? "india" : "global";
}

type DevpostHackathon = {
  id?: number | string;
  title?: string;
  url?: string;
  organization_name?: string;
  open_state?: string;
  submission_period_dates?: string;
  time_left_to_submission?: string;
  prize_amount?: string;
  registrations_count?: number;
  thumbnail_url?: string;
  invite_only?: boolean;
  displayed_location?: { icon?: string; location?: string };
  themes?: Array<{ id?: number; name?: string }>;
};

type DevpostResponse = {
  hackathons?: DevpostHackathon[];
  meta?: { total_count?: number; per_page?: number };
};

function stripHtml(value: string): string {
  return value.replace(/<[^>]*>/g, "").replace(/&[^;]+;/g, " ").replace(/\s+/g, " ").trim();
}

function absoluteUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  if (url.startsWith("//")) return `https:${url}`;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  return null;
}

function detectMode(location: string, icon?: string): HackathonListing["mode"] {
  const loc = location.toLowerCase();
  if (icon === "globe" || loc === "online" || loc.includes("online")) return "online";
  if (!location.trim()) return "unknown";
  return "in-person";
}

function normalize(row: DevpostHackathon): HackathonListing | null {
  const title = String(row.title || "").trim();
  const url = String(row.url || "").trim();
  if (!title || !/^https?:\/\//i.test(url)) return null;

  const location = String(row.displayed_location?.location || "").trim() || "Not specified";
  const prizeRaw = stripHtml(String(row.prize_amount || ""));
  const organization = String(row.organization_name || "Organizer").trim() || "Organizer";

  return {
    id: String(row.id ?? url),
    title,
    url,
    organization,
    location,
    region: detectHackathonRegion({ location, title, organization }),
    mode: detectMode(location, row.displayed_location?.icon),
    status: String(row.open_state || "open").trim() || "open",
    dates: String(row.submission_period_dates || "").trim(),
    time_left: String(row.time_left_to_submission || "").trim(),
    themes: (row.themes || []).map((t) => String(t.name || "").trim()).filter(Boolean),
    prize_label: prizeRaw && prizeRaw !== "0" ? prizeRaw : "See listing",
    registrations: Number(row.registrations_count || 0) || 0,
    thumbnail_url: absoluteUrl(row.thumbnail_url),
    invite_only: Boolean(row.invite_only),
    source: "Devpost",
  };
}

/**
 * Free Devpost public API — no API key required.
 * https://devpost.com/api/hackathons
 */
export class DevpostClient {
  static async listHackathons(opts: {
    search?: string;
    status?: "open" | "upcoming" | "all";
    orderBy?: "recently-added" | "nearest-deadline" | "prize-amount";
    page?: number;
    perPage?: number;
  }): Promise<{ hackathons: HackathonListing[]; total: number }> {
    const perPage = Math.min(50, Math.max(1, opts.perPage || 24));
    const page = Math.max(1, opts.page || 1);

    const url = new URL("https://devpost.com/api/hackathons");
    url.searchParams.set("per_page", String(perPage));
    url.searchParams.set("page", String(page));
    url.searchParams.set("order_by", opts.orderBy || "recently-added");

    const status = opts.status || "all";
    if (status === "all") {
      url.searchParams.append("status[]", "upcoming");
      url.searchParams.append("status[]", "open");
    } else {
      url.searchParams.append("status[]", status);
    }

    if (opts.search?.trim()) {
      url.searchParams.set("search", opts.search.trim());
    }

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        Accept: "application/json",
        "User-Agent": "MailFlow/1.0 (hackathons)",
      },
    });

    if (!res.ok) {
      throw new Error(`Devpost API error (${res.status})`);
    }

    const data = (await res.json()) as DevpostResponse;
    const hackathons = (data.hackathons || [])
      .map(normalize)
      .filter((h): h is HackathonListing => Boolean(h));

    return {
      hackathons,
      total: Number(data.meta?.total_count || hackathons.length) || hackathons.length,
    };
  }
}
