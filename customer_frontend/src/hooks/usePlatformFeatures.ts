import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export type GrowthFeatures = {
  enable_ai_writer: boolean;
  enable_apply_with_email: boolean;
  enable_deliverability_score: boolean;
  enable_shareable_reports: boolean;
  enable_lead_cleaner: boolean;
};

export type FeatureUsageSummary = {
  isPremium: boolean;
  cold_email: { used: number; limit: number | null; remaining: number | null };
  apply_draft: { used: number; limit: number | null; remaining: number | null };
  features: GrowthFeatures;
};

const DEFAULT_FEATURES: GrowthFeatures = {
  enable_ai_writer: true,
  enable_apply_with_email: true,
  enable_deliverability_score: true,
  enable_shareable_reports: true,
  enable_lead_cleaner: true,
};

export function usePlatformFeatures() {
  const [usage, setUsage] = useState<FeatureUsageSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await apiFetch<{ usage: FeatureUsageSummary }>("/api/customer/growth/usage");
      setUsage(res.usage);
    } catch {
      setUsage({
        isPremium: false,
        cold_email: { used: 0, limit: 5, remaining: 5 },
        apply_draft: { used: 0, limit: 5, remaining: 5 },
        features: DEFAULT_FEATURES,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    loading,
    usage,
    features: usage?.features || DEFAULT_FEATURES,
    isPremium: usage?.isPremium || false,
    refresh,
  };
}
