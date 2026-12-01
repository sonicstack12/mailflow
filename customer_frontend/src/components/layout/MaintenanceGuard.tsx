import { useState, useEffect } from "react";
import { apiFetch } from "@/lib/api";
import { Wrench } from "lucide-react";

/**
 * Checks maintenance in the background so the landing page can paint immediately.
 * Only swaps to the maintenance screen if the API confirms it.
 */
export const MaintenanceGuard = ({ children }: { children: React.ReactNode }) => {
  const [isMaintenance, setIsMaintenance] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkStatus = async () => {
      try {
        const data = await apiFetch<{ maintenance_mode: boolean }>("/api/public/status");
        if (!cancelled) setIsMaintenance(data.maintenance_mode);
      } catch (err) {
        // Fail open: keep the site usable if status API is slow/down
        console.error("Failed to check status", err);
      }
    };

    void checkStatus();
    const interval = setInterval(checkStatus, 60_000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  if (isMaintenance) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 text-center">
        <div className="bg-primary/10 p-4 rounded-full mb-6">
          <Wrench className="w-12 h-12 text-primary" />
        </div>
        <h1 className="text-3xl font-bold mb-4">Under Maintenance</h1>
        <p className="text-muted-foreground max-w-md">
          MailFlow is currently down for scheduled maintenance to improve our systems. We expect to be
          back up shortly. Thank you for your patience!
        </p>
      </div>
    );
  }

  return <>{children}</>;
};
