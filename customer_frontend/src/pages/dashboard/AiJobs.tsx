import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Briefcase,
  Building2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  RefreshCw,
  Sparkles,
  Search,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { cn } from "@/lib/utils";
import { usePlatformFeatures } from "@/hooks/usePlatformFeatures";
import { Link } from "react-router-dom";

interface JobDomain {
  id: string;
  label: string;
  category: string;
}

interface JobInterest {
  domains: string[];
  experience_level: string;
  preferred_locations: string[];
  remote_ok: boolean;
  last_refreshed_at: string | null;
  search_configured: boolean;
}

interface JobListing {
  id: string;
  domain_id: string;
  title: string;
  company: string;
  location: string;
  employment_type: string;
  description: string;
  apply_url: string;
  source: string;
  salary_range: string;
  posted_label: string;
  fetched_at: string;
}

const EXPERIENCE_OPTIONS = [
  { value: "any", label: "Any level" },
  { value: "fresher", label: "Fresher" },
  { value: "junior", label: "Junior" },
  { value: "mid", label: "Mid" },
  { value: "senior", label: "Senior" },
];

const CATEGORY_LABELS: Record<string, string> = {
  fullstack: "Fullstack",
  backend: "Backend",
  frontend: "Frontend",
  mobile: "Mobile",
  data: "Data",
  devops: "DevOps",
  cloud: "Cloud",
  qa: "QA",
  security: "Security",
  other: "Other",
};

const AiJobs = () => {
  const { toast } = useToast();
  const { features, usage, isPremium, refresh: refreshUsage } = usePlatformFeatures();
  const [loading, setLoading] = useState(true);
  const [applyJob, setApplyJob] = useState<JobListing | null>(null);
  const [applyLoading, setApplyLoading] = useState(false);
  const [applyHighlights, setApplyHighlights] = useState("");
  const [applyDraft, setApplyDraft] = useState<{ subject: string; body: string } | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [domains, setDomains] = useState<JobDomain[]>([]);
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  const [experienceLevel, setExperienceLevel] = useState("any");
  const [locationsText, setLocationsText] = useState("");
  const [remoteOk, setRemoteOk] = useState(true);
  const [searchConfigured, setSearchConfigured] = useState(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string | null>(null);
  const [jobs, setJobs] = useState<JobListing[]>([]);
  const [filterDomain, setFilterDomain] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [domainSearch, setDomainSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const domainLabel = useMemo(() => {
    const map = new Map(domains.map((d) => [d.id, d.label]));
    return (id: string) => map.get(id) || id;
  }, [domains]);

  const categories = useMemo(() => {
    const set = new Set(domains.map((d) => d.category));
    return ["all", ...set];
  }, [domains]);

  const visibleDomains = useMemo(() => {
    const q = domainSearch.trim().toLowerCase();
    return domains.filter((d) => {
      if (activeCategory !== "all" && d.category !== activeCategory) return false;
      if (!q) return true;
      return d.label.toLowerCase().includes(q) || d.category.toLowerCase().includes(q);
    });
  }, [domains, activeCategory, domainSearch]);

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((j) => {
      if (filterDomain !== "all" && j.domain_id !== filterDomain) return false;
      if (!q) return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q)
      );
    });
  }, [jobs, filterDomain, searchQuery]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [domainsRes, interestRes, jobsRes] = await Promise.all([
        apiFetch<{ domains: JobDomain[] }>("/api/customer/ai-jobs/domains"),
        apiFetch<{ interest: JobInterest }>("/api/customer/ai-jobs/interest"),
        apiFetch<{ jobs: JobListing[] }>("/api/customer/ai-jobs/listings"),
      ]);

      setDomains(domainsRes.domains || []);
      const interest = interestRes.interest;
      setSelectedDomains(interest.domains || []);
      setExperienceLevel(interest.experience_level || "any");
      setLocationsText((interest.preferred_locations || []).join(", "));
      setRemoteOk(interest.remote_ok !== false);
      setSearchConfigured(interest.search_configured);
      setLastRefreshedAt(interest.last_refreshed_at);
      setJobs(jobsRes.jobs || []);
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to load AI Jobs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const toggleDomain = (id: string) => {
    setSelectedDomains((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : prev.length >= 12 ? prev : [...prev, id]
    );
  };

  const persistInterest = async () => {
    const preferred_locations = locationsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    return apiFetch<{ ok: true; interest: JobInterest }>("/api/customer/ai-jobs/interest", {
      method: "PUT",
      body: JSON.stringify({
        domains: selectedDomains,
        experience_level: experienceLevel,
        preferred_locations,
        remote_ok: remoteOk,
      }),
    });
  };

  const handleRefresh = async (force = false) => {
    if (selectedDomains.length === 0) {
      toast({
        title: "Pick a domain",
        description: "Select at least one role, then search.",
        variant: "destructive",
      });
      return;
    }
    setRefreshing(true);
    try {
      await persistInterest();
      const res = await apiFetch<{
        jobs: JobListing[];
        cached: boolean;
        refreshed_at: string;
        message: string;
      }>("/api/customer/ai-jobs/refresh", {
        method: "POST",
        body: JSON.stringify({ force }),
      });
      setJobs(res.jobs || []);
      setLastRefreshedAt(res.refreshed_at);
      setSearchConfigured(true);
      toast({
        title: res.cached ? "Cached results" : "Jobs updated",
        description: res.message,
      });
    } catch (error) {
      toast({
        title: "Search failed",
        description: error instanceof Error ? error.message : "Failed to refresh jobs",
        variant: "destructive",
      });
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-6xl">
      {/* Compact header + primary actions */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold text-navy-900 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-yellow-500 shrink-0" />
            AI Jobs
          </h1>
          <p className="text-sm text-muted-foreground">
            Pick roles → Find jobs. {selectedDomains.length}/12 selected
            {lastRefreshedAt ? ` · Last search ${new Date(lastRefreshedAt).toLocaleString()}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!searchConfigured && (
            <Badge variant="outline" className="border-amber-300 text-amber-700 bg-amber-50">
              SERPER_API_KEY missing
            </Badge>
          )}
          <Button
            onClick={() => handleRefresh(false)}
            disabled={refreshing || selectedDomains.length === 0}
            className="bg-yellow-500 hover:bg-yellow-600 text-navy-950"
          >
            {refreshing ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Search className="w-4 h-4 mr-2" />
            )}
            Find jobs
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => handleRefresh(true)}
            disabled={refreshing || selectedDomains.length === 0}
            title="Force refresh"
          >
            <RefreshCw className={cn("w-4 h-4", refreshing && "animate-spin")} />
          </Button>
        </div>
      </div>

      {/* Interests — polished compact panel */}
      <Card className="border-border/50 shadow-sm overflow-hidden bg-gradient-to-b from-white to-slate-50/80">
        <CardContent className="p-4 sm:p-5 space-y-3.5">
          {/* Filters row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9 h-10 rounded-xl bg-white/90 border-border/80 focus-visible:ring-yellow-400/40"
                placeholder="Search roles (e.g. MERN, Java)…"
                value={domainSearch}
                onChange={(e) => setDomainSearch(e.target.value)}
              />
            </div>
            <Select value={experienceLevel} onValueChange={setExperienceLevel}>
              <SelectTrigger className="h-10 rounded-xl bg-white/90">
                <SelectValue placeholder="Experience" />
              </SelectTrigger>
              <SelectContent>
                {EXPERIENCE_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              className="h-10 rounded-xl bg-white/90"
              placeholder="Locations (optional)"
              value={locationsText}
              onChange={(e) => setLocationsText(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            {/* Category tabs */}
            <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100/90">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200",
                    activeCategory === cat
                      ? "bg-navy-900 text-white shadow-sm scale-[1.02]"
                      : "text-slate-600 hover:bg-white/80 hover:text-navy-900"
                  )}
                >
                  {cat === "all" ? "All" : CATEGORY_LABELS[cat] || cat}
                </button>
              ))}
            </div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none rounded-full bg-white border border-border/70 px-3 py-1.5 hover:border-yellow-300 transition-colors">
              <Checkbox
                checked={remoteOk}
                onCheckedChange={(v) => setRemoteOk(v === true)}
              />
              Remote OK
            </label>
          </div>

          {/* Selected chips */}
          {selectedDomains.length > 0 && (
            <div className="flex flex-wrap gap-1.5 animate-in fade-in duration-200">
              {selectedDomains.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => toggleDomain(id)}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-yellow-400/80 bg-yellow-50 text-navy-900 pl-2.5 pr-1.5 py-1 text-xs font-medium shadow-sm hover:bg-yellow-100 transition-colors"
                  title="Remove"
                >
                  {domainLabel(id)}
                  <span className="rounded-full p-0.5 bg-yellow-200/60 group-hover:bg-yellow-300/80 transition-colors">
                    <X className="w-3 h-3" />
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Domain grid with animated scrollbar + edge fade */}
          <div className="relative rounded-2xl border border-slate-200/80 bg-white shadow-inner overflow-hidden">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-4 z-10 bg-gradient-to-b from-white to-transparent" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 z-10 bg-gradient-to-t from-white to-transparent" />
            <div className="ai-jobs-scroll max-h-[11rem] overflow-y-auto overscroll-contain px-2.5 py-3">
              {visibleDomains.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No roles match your search.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2">
                  {visibleDomains.map((d) => {
                    const active = selectedDomains.includes(d.id);
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => toggleDomain(d.id)}
                        className={cn(
                          "group relative text-left rounded-xl border px-3 py-2.5 text-sm transition-all duration-200 ease-out",
                          "hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-yellow-400/50",
                          active
                            ? "border-yellow-400 bg-gradient-to-br from-yellow-50 to-amber-50/80 text-navy-900 font-semibold shadow-sm ring-1 ring-yellow-300/40"
                            : "border-slate-100 bg-slate-50/60 text-slate-600 hover:border-yellow-300/70 hover:bg-white hover:text-navy-900"
                        )}
                        title={d.label}
                      >
                        <span className="block truncate pr-4">{d.label}</span>
                        <span
                          className={cn(
                            "absolute right-2 top-1/2 -translate-y-1/2 h-2 w-2 rounded-full transition-all duration-200",
                            active
                              ? "bg-yellow-500 scale-100"
                              : "bg-slate-300 scale-75 opacity-0 group-hover:opacity-60"
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Results */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-navy-900" />
            <h2 className="font-semibold text-navy-900">Openings</h2>
            <span className="text-sm text-muted-foreground">{filteredJobs.length}</span>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1 sm:w-48">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-8 h-8 text-sm"
                placeholder="Filter results…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <Select value={filterDomain} onValueChange={setFilterDomain}>
              <SelectTrigger className="h-8 w-[140px] text-sm">
                <SelectValue placeholder="Domain" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All domains</SelectItem>
                {selectedDomains.map((id) => (
                  <SelectItem key={id} value={id}>
                    {domainLabel(id)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border py-10 text-center text-muted-foreground">
            <Briefcase className="w-8 h-8 mx-auto mb-2 opacity-40" />
            <p className="text-sm font-medium text-navy-900">No openings yet</p>
            <p className="text-xs mt-1">Select roles above, then click Find jobs.</p>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {filteredJobs.map((job) => (
              <div
                key={job.id}
                className="rounded-lg border border-border/80 bg-card p-3 flex flex-col gap-2"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-semibold text-navy-900 text-sm leading-snug line-clamp-2">
                      {job.title}
                    </h3>
                    <div className="flex shrink-0 gap-1">
                      {features.enable_apply_with_email && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8"
                          onClick={() => {
                            setApplyJob(job);
                            setApplyDraft(null);
                            setApplyHighlights("");
                          }}
                        >
                          <Mail className="w-3.5 h-3.5 mr-1" />
                          Email
                        </Button>
                      )}
                      <Button
                        asChild
                        size="sm"
                        className="h-8 bg-yellow-500 hover:bg-yellow-600 text-navy-950"
                      >
                        <a href={job.apply_url} target="_blank" rel="noopener noreferrer">
                          Apply
                          <ExternalLink className="w-3.5 h-3.5 ml-1" />
                        </a>
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3 h-3" />
                      {job.company}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {job.location || "—"}
                    </span>
                    {job.source && <span>{job.source}</span>}
                  </div>
                  {job.description && (
                    <p className="text-xs text-muted-foreground line-clamp-2">{job.description}</p>
                  )}
                  <Badge variant="secondary" className="font-normal text-[10px] h-5">
                    {domainLabel(job.domain_id)}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!applyJob} onOpenChange={(open) => !open && setApplyJob(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Apply with email</DialogTitle>
            <DialogDescription>
              Draft a personalized application for{" "}
              <span className="font-medium text-navy-900">{applyJob?.title}</span> at{" "}
              {applyJob?.company}.{" "}
              {isPremium
                ? "Premium: unlimited drafts + auto-send / follow-ups."
                : `${usage?.apply_draft.remaining ?? "—"} free drafts left today.`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Highlights (optional)</Label>
              <Textarea
                rows={3}
                value={applyHighlights}
                onChange={(e) => setApplyHighlights(e.target.value)}
                placeholder="3 years Node, shipped X, open to relocate…"
              />
            </div>
            <Button
              disabled={applyLoading || !applyJob}
              className="bg-yellow-500 hover:bg-yellow-600 text-navy-950"
              onClick={async () => {
                if (!applyJob) return;
                setApplyLoading(true);
                try {
                  const res = await apiFetch<{
                    email: { subject: string; body: string };
                  }>("/api/customer/growth/apply-draft", {
                    method: "POST",
                    body: JSON.stringify({
                      jobTitle: applyJob.title,
                      company: applyJob.company,
                      jobDescription: applyJob.description?.slice(0, 2000),
                      applyUrl: applyJob.apply_url || undefined,
                      highlights: applyHighlights || undefined,
                    }),
                  });
                  setApplyDraft(res.email);
                  await refreshUsage();
                } catch (e: any) {
                  toast({
                    title: "Draft failed",
                    description: e.message,
                    variant: "destructive",
                  });
                } finally {
                  setApplyLoading(false);
                }
              }}
            >
              {applyLoading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              Generate draft
            </Button>
            {applyDraft && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-3">
                <div className="flex justify-between items-start gap-2">
                  <p className="text-sm font-semibold text-navy-900">{applyDraft.subject}</p>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      void navigator.clipboard.writeText(
                        `Subject: ${applyDraft.subject}\n\n${applyDraft.body}`
                      );
                      toast({ title: "Copied" });
                    }}
                  >
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
                <pre className="whitespace-pre-wrap text-sm font-sans text-slate-700">
                  {applyDraft.body}
                </pre>
                {!isPremium && (
                  <p className="text-xs text-muted-foreground">
                    Auto-send + scheduled follow-ups require{" "}
                    <Link to="/dashboard/settings" className="underline">
                      Premium
                    </Link>
                    .
                  </p>
                )}
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AiJobs;
