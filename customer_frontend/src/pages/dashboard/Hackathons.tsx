import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CalendarDays,
  ExternalLink,
  Globe2,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Trophy,
  Users,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Hackathon {
  id: string;
  title: string;
  url: string;
  organization: string;
  location: string;
  region?: "india" | "global";
  mode: "online" | "in-person" | "unknown";
  status: string;
  dates: string;
  time_left: string;
  themes: string[];
  prize_label: string;
  registrations: number;
  thumbnail_url: string | null;
  invite_only: boolean;
  source: string;
}

const Hackathons = () => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [items, setItems] = useState<Hackathon[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState<"all" | "open" | "upcoming">("all");
  const [mode, setMode] = useState<"all" | "online" | "in-person">("all");
  const [region, setRegion] = useState<"all" | "india" | "global">("all");
  const [orderBy, setOrderBy] = useState<"recently-added" | "nearest-deadline" | "prize-amount">(
    "recently-added"
  );
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(
    async (force = false) => {
      if (force) setRefreshing(true);
      else setLoading(true);
      try {
        const params = new URLSearchParams({
          status,
          mode,
          region,
          orderBy,
          perPage: "24",
          page: "1",
        });
        if (debouncedSearch) params.set("search", debouncedSearch);
        if (force) params.set("force", "true");

        const data = await apiFetch<{
          hackathons: Hackathon[];
          total: number;
          refreshed_at: string;
          cached: boolean;
        }>(`/api/customer/hackathons?${params.toString()}`);

        setItems(data.hackathons || []);
        setTotal(data.total || 0);
        setRefreshedAt(data.refreshed_at || null);
      } catch (error) {
        toast({
          title: "Failed to load hackathons",
          description: error instanceof Error ? error.message : "Please try again.",
          variant: "destructive",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [debouncedSearch, status, mode, region, orderBy, toast]
  );

  useEffect(() => {
    load(false);
  }, [load]);

  const onlineCount = useMemo(() => items.filter((h) => h.mode === "online").length, [items]);
  const indiaCount = useMemo(() => items.filter((h) => h.region === "india").length, [items]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-6xl">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-navy-900 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500 shrink-0" />
            Hackathons
          </h1>
          <p className="text-sm text-muted-foreground">
            Latest open & upcoming events from Devpost
            {refreshedAt ? ` · Updated ${new Date(refreshedAt).toLocaleString()}` : ""}
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => load(true)}
          disabled={refreshing}
          className="border-yellow-300"
        >
          {refreshing ? (
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 mr-2" />
          )}
          Refresh
        </Button>
      </div>

      <Card className="border-border/50 shadow-sm overflow-hidden bg-gradient-to-b from-white to-slate-50/80">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9 h-10 rounded-xl bg-white/90"
                placeholder="Search hackathons (AI, web, health…)"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={region} onValueChange={(v) => setRegion(v as typeof region)}>
              <SelectTrigger className="h-10 rounded-xl bg-white/90">
                <SelectValue placeholder="Region" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All regions</SelectItem>
                <SelectItem value="india">India</SelectItem>
                <SelectItem value="global">Global</SelectItem>
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
              <SelectTrigger className="h-10 rounded-xl bg-white/90">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Open + Upcoming</SelectItem>
                <SelectItem value="open">Open now</SelectItem>
                <SelectItem value="upcoming">Upcoming</SelectItem>
              </SelectContent>
            </Select>
            <Select value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
              <SelectTrigger className="h-10 rounded-xl bg-white/90">
                <SelectValue placeholder="Mode" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All modes</SelectItem>
                <SelectItem value="online">Online</SelectItem>
                <SelectItem value="in-person">In person</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
              <Badge variant="secondary" className="font-normal">
                {total} listed
              </Badge>
              {region === "all" && (
                <Badge variant="secondary" className="font-normal">
                  {indiaCount} India on this page
                </Badge>
              )}
              <Badge variant="secondary" className="font-normal">
                {onlineCount} online on this page
              </Badge>
            </div>
            <Select value={orderBy} onValueChange={(v) => setOrderBy(v as typeof orderBy)}>
              <SelectTrigger className="h-9 w-[180px] rounded-xl bg-white/90 text-sm">
                <SelectValue placeholder="Sort" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="recently-added">Recently added</SelectItem>
                <SelectItem value="nearest-deadline">Nearest deadline</SelectItem>
                <SelectItem value="prize-amount">Prize amount</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-12 text-center text-muted-foreground">
          <Trophy className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm font-medium text-navy-900">No hackathons found</p>
          <p className="text-xs mt-1">Try a different search or status filter.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((h) => (
            <div
              key={h.id}
              className="rounded-xl border border-border/80 bg-card p-3.5 flex gap-3 hover:border-yellow-300/70 transition-colors"
            >
              <div
                className={cn(
                  "shrink-0 w-14 h-14 rounded-lg overflow-hidden bg-slate-100 border border-border/60",
                  !h.thumbnail_url && "flex items-center justify-center"
                )}
              >
                {h.thumbnail_url ? (
                  <img src={h.thumbnail_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Trophy className="w-6 h-6 text-yellow-500" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-navy-900 text-sm leading-snug line-clamp-2">
                      {h.title}
                    </h3>
                    <p className="text-xs text-muted-foreground truncate">{h.organization}</p>
                  </div>
                  <Button
                    asChild
                    size="sm"
                    className="shrink-0 h-8 bg-yellow-500 hover:bg-yellow-600 text-navy-950"
                  >
                    <a href={h.url} target="_blank" rel="noopener noreferrer">
                      Open
                      <ExternalLink className="w-3.5 h-3.5 ml-1" />
                    </a>
                  </Button>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    {h.mode === "online" ? (
                      <Globe2 className="w-3 h-3" />
                    ) : (
                      <MapPin className="w-3 h-3" />
                    )}
                    {h.location}
                  </span>
                  {h.dates && (
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" />
                      {h.dates}
                    </span>
                  )}
                  {h.registrations > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {h.registrations}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-[10px] h-5 font-normal capitalize",
                      h.region === "india"
                        ? "bg-orange-50 text-orange-800"
                        : "bg-sky-50 text-sky-800"
                    )}
                  >
                    {h.region === "india" ? "India" : "Global"}
                  </Badge>
                  <Badge
                    variant="secondary"
                    className={cn(
                      "text-[10px] h-5 font-normal capitalize",
                      h.status === "open" && "bg-emerald-50 text-emerald-700"
                    )}
                  >
                    {h.status}
                  </Badge>
                  {h.time_left && (
                    <Badge variant="outline" className="text-[10px] h-5 font-normal">
                      {h.time_left}
                    </Badge>
                  )}
                  {h.invite_only && (
                    <Badge variant="outline" className="text-[10px] h-5 font-normal">
                      Invite only
                    </Badge>
                  )}
                  {h.prize_label && h.prize_label !== "See listing" && (
                    <Badge variant="outline" className="text-[10px] h-5 font-normal">
                      {h.prize_label}
                    </Badge>
                  )}
                  {h.themes.slice(0, 3).map((t) => (
                    <Badge key={t} variant="secondary" className="text-[10px] h-5 font-normal">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-[11px] text-muted-foreground text-center pb-2">
        Listings sourced from Devpost. Always verify dates, eligibility, and prizes on the event page.
      </p>
    </div>
  );
};

export default Hackathons;
