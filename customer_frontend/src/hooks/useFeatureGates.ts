import { useCallback, useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api";

export type CustomerFeatureGate = {
  key: string;
  name: string;
  description: string;
  path: string;
  mode: "hidden" | "open" | "locked";
  visible: boolean;
  locked: boolean;
  can_use: boolean;
  lock_message: string;
  unlock_via_premium: boolean;
  unlock_via_details: boolean;
  access_request_pending: boolean;
  order: number;
};

const PATH_TO_KEY: Record<string, string> = {
  "/dashboard/smtp": "smtp",
  "/dashboard/templates": "templates",
  "/dashboard/cold-email": "cold_email",
  "/dashboard/lead-cleaner": "lead_cleaner",
  "/dashboard/scheduled": "scheduled",
  "/dashboard/logs": "logs",
  "/dashboard/ai-jobs": "ai_jobs",
  "/dashboard/hackathons": "hackathons",
};

export function featureKeyForPath(pathname: string): string | null {
  return PATH_TO_KEY[pathname] || null;
}

export function useFeatureGates() {
  const [features, setFeatures] = useState<CustomerFeatureGate[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await apiFetch<{ features: CustomerFeatureGate[] }>("/api/customer/feature-gates");
      setFeatures(res.features || []);
    } catch {
      setFeatures([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const byKey = useMemo(() => {
    const map = new Map<string, CustomerFeatureGate>();
    features.forEach((f) => map.set(f.key, f));
    return map;
  }, [features]);

  const byPath = useMemo(() => {
    const map = new Map<string, CustomerFeatureGate>();
    features.forEach((f) => {
      if (f.path) map.set(f.path, f);
    });
    return map;
  }, [features]);

  return { features, byKey, byPath, loading, refresh };
}
