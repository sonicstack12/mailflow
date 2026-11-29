import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Mail, BarChart3 } from "lucide-react";
import { API_URL } from "@/lib/api";

type PublicReport = {
  campaign: {
    name: string;
    status: string;
    scheduled_time: string;
    recipient_count: number;
    emails_sent: number;
    emails_failed: number;
  };
  stats: { sent: number; failed: number; pending: number; total_logged: number };
  recent: Array<{ recipient_email: string; status: string; sent_at: string | null }>;
  generated_at: string;
};

const PublicCampaignReport = () => {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<PublicReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/public/reports/${token}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Not found");
        setData(json);
      } catch (e: any) {
        setError(e.message || "Report not found");
      } finally {
        setLoading(false);
      }
    })();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50 p-6">
        <p className="text-navy-900 font-semibold">{error || "Report not found"}</p>
        <Link to="/" className="text-sm underline text-muted-foreground">
          Back to MailFlow
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <header className="border-b bg-white/80 backdrop-blur">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-yellow-400 flex items-center justify-center">
            <Mail className="w-4 h-4 text-navy-900" />
          </div>
          <span className="font-bold text-navy-900">MailFlow</span>
          <Badge variant="secondary" className="ml-auto">
            Shared report
          </Badge>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-navy-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-yellow-500" />
            {data.campaign.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Status: {data.campaign.status} · Scheduled{" "}
            {new Date(data.campaign.scheduled_time).toLocaleString()}
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ["Recipients", data.campaign.recipient_count],
            ["Sent", data.stats.sent],
            ["Failed", data.stats.failed],
            ["Pending", data.stats.pending],
          ].map(([label, val]) => (
            <Card key={String(label)} className="border-0 shadow-sm rounded-xl">
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-2xl font-semibold text-navy-900">{val}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-0 shadow-sm rounded-xl">
          <CardHeader>
            <CardTitle className="text-base">Recent activity</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">No log entries yet.</p>
            ) : (
              data.recent.map((row, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between text-sm border-b border-slate-100 py-2 last:border-0"
                >
                  <span className="font-mono text-slate-700">{row.recipient_email}</span>
                  <Badge
                    variant="secondary"
                    className={
                      row.status === "sent"
                        ? "bg-green-50 text-green-700"
                        : row.status === "failed" || row.status === "bounced"
                          ? "bg-red-50 text-red-700"
                          : ""
                    }
                  >
                    {row.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <p className="text-xs text-center text-muted-foreground">
          Generated {new Date(data.generated_at).toLocaleString()} · Powered by{" "}
          <Link to="/" className="underline">
            MailFlow
          </Link>
        </p>
      </main>
    </div>
  );
};

export default PublicCampaignReport;
