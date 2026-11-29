import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  CheckCircle,
  Crown,
  FileSpreadsheet,
  Loader2,
  Sparkles,
  Upload,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { parseExcelFile, type RecipientData } from "@/lib/excelParser";
import { usePlatformFeatures } from "@/hooks/usePlatformFeatures";

type LeadReport = {
  total_rows: number;
  valid_emails: number;
  invalid_emails: number;
  duplicates: number;
  missing_name: number;
  empty_rows: number;
  columns: string[];
  issues: Array<{ type: string; row: number; email?: string; message: string }>;
  cleaned_preview: RecipientData[];
  cleaned_count: number;
};

const LeadCleaner = () => {
  const { toast } = useToast();
  const { features, isPremium } = usePlatformFeatures();
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<RecipientData[]>([]);
  const [fileName, setFileName] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  const [report, setReport] = useState<LeadReport | null>(null);
  const [cleaned, setCleaned] = useState<RecipientData[] | null>(null);

  if (!features.enable_lead_cleaner) {
    return (
      <div className="p-6">
        <Card className="border-0 shadow-card rounded-2xl">
          <CardContent className="py-12 text-center text-muted-foreground">
            Lead List Cleaner is currently disabled by the administrator.
          </CardContent>
        </Card>
      </div>
    );
  }

  const onFile = async (file: File) => {
    const parsed = await parseExcelFile(file);
    if (!parsed.success) {
      toast({ title: "Upload failed", description: parsed.error, variant: "destructive" });
      return;
    }
    setRows(parsed.data);
    setFileName(file.name);
    setReport(null);
    setCleaned(null);
    toast({ title: "File loaded", description: `${parsed.data.length} rows ready to analyze.` });
  };

  const analyze = async () => {
    if (!rows.length) return;
    setAnalyzing(true);
    try {
      const res = await apiFetch<{ report: LeadReport }>("/api/customer/growth/lead-cleaner/analyze", {
        method: "POST",
        body: JSON.stringify({ rows, templateVars: ["name"] }),
      });
      setReport(res.report);
    } catch (e: any) {
      toast({ title: "Analyze failed", description: e.message, variant: "destructive" });
    } finally {
      setAnalyzing(false);
    }
  };

  const autoClean = async () => {
    if (!isPremium) {
      toast({
        title: "Premium feature",
        description: "Auto-clean is available on Premium. Free users get the report only.",
        variant: "destructive",
      });
      return;
    }
    setCleaning(true);
    try {
      const res = await apiFetch<{ cleaned: RecipientData[]; count: number }>(
        "/api/customer/growth/lead-cleaner/clean",
        { method: "POST", body: JSON.stringify({ rows }) }
      );
      setCleaned(res.cleaned);
      toast({ title: "List cleaned", description: `${res.count} valid unique emails ready.` });
    } catch (e: any) {
      toast({ title: "Clean failed", description: e.message, variant: "destructive" });
    } finally {
      setCleaning(false);
    }
  };

  const downloadCleaned = () => {
    if (!cleaned?.length) return;
    const headers = Object.keys(cleaned[0]);
    const csv = [
      headers.join(","),
      ...cleaned.map((r) =>
        headers.map((h) => `"${String((r as any)[h] ?? "").replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cleaned-${fileName.replace(/\.\w+$/, "") || "leads"}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold text-navy-900 flex items-center gap-2">
          <FileSpreadsheet className="w-7 h-7 text-yellow-500" />
          Lead List Cleaner
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Upload Excel → catch duplicates, invalid emails, missing name columns. Free: report. Premium: auto-clean.
        </p>
      </div>

      <Card className="border-0 shadow-card rounded-2xl">
        <CardContent className="p-6 space-y-4">
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void onFile(f);
            }}
          />
          <Button
            variant="outline"
            onClick={() => fileRef.current?.click()}
            className="rounded-xl border-dashed border-2 h-24 w-full flex-col gap-2"
          >
            <Upload className="w-6 h-6 text-yellow-600" />
            <span>{fileName || "Upload Excel / CSV with an email column"}</span>
          </Button>
          {rows.length > 0 && (
            <div className="flex flex-wrap gap-2 items-center">
              <Badge variant="secondary">{rows.length} rows</Badge>
              <Button onClick={analyze} disabled={analyzing} className="bg-yellow-500 hover:bg-yellow-600 text-navy-950">
                {analyzing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
                Analyze (free)
              </Button>
              <Button variant="outline" onClick={autoClean} disabled={cleaning}>
                {cleaning ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Crown className="w-4 h-4 mr-2 text-yellow-600" />}
                Auto-clean {isPremium ? "" : "· Premium"}
              </Button>
              {cleaned && (
                <Button variant="secondary" onClick={downloadCleaned}>
                  Download cleaned CSV
                </Button>
              )}
            </div>
          )}
          {!isPremium && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-yellow-600" />
              Upgrade for auto-clean + send.{" "}
              <Link to="/dashboard/settings" className="underline text-navy-900">
                Go Premium
              </Link>
            </p>
          )}
        </CardContent>
      </Card>

      {report && (
        <Card className="border-0 shadow-card rounded-2xl">
          <CardHeader>
            <CardTitle className="text-navy-900">Cleanliness report</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                ["Total", report.total_rows],
                ["Valid", report.valid_emails],
                ["Invalid", report.invalid_emails],
                ["Duplicates", report.duplicates],
                ["Missing name", report.missing_name],
                ["Would keep", report.cleaned_count],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="text-xl font-semibold text-navy-900">{val}</p>
                </div>
              ))}
            </div>
            {report.issues.length === 0 ? (
              <div className="flex items-center gap-2 text-green-700 text-sm">
                <CheckCircle className="w-4 h-4" />
                No issues found — list looks clean.
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto space-y-2">
                {report.issues.slice(0, 50).map((issue, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <AlertCircle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                    <span>
                      Row {issue.row}: {issue.message}
                    </span>
                  </div>
                ))}
                {report.issues.length > 50 && (
                  <p className="text-xs text-muted-foreground">+{report.issues.length - 50} more issues</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default LeadCleaner;
