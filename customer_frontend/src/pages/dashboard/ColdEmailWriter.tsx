import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Copy, Crown, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import { usePlatformFeatures } from "@/hooks/usePlatformFeatures";

type GeneratedEmail = { subject: string; body: string; tone?: string };

const ColdEmailWriter = () => {
  const { toast } = useToast();
  const { usage, features, isPremium, refresh } = usePlatformFeatures();
  const [goal, setGoal] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [company, setCompany] = useState("");
  const [roleOrLead, setRoleOrLead] = useState("");
  const [tone, setTone] = useState("professional");
  const [variants, setVariants] = useState(1);
  const [loading, setLoading] = useState(false);
  const [emails, setEmails] = useState<GeneratedEmail[]>([]);

  if (!features.enable_ai_writer) {
    return (
      <div className="p-6">
        <Card className="border-0 shadow-card rounded-2xl">
          <CardContent className="py-12 text-center text-muted-foreground">
            AI Cold Email Writer is currently disabled by the administrator.
          </CardContent>
        </Card>
      </div>
    );
  }

  const remaining = usage?.cold_email.remaining;
  const limit = usage?.cold_email.limit;

  const handleGenerate = async () => {
    if (goal.trim().length < 5) {
      toast({ title: "Add more detail", description: "Describe your outreach goal (at least 5 characters).", variant: "destructive" });
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{
        emails: GeneratedEmail[];
        usage: typeof usage;
      }>("/api/customer/growth/ai-writer", {
        method: "POST",
        body: JSON.stringify({
          goal,
          recipientName: recipientName || undefined,
          company: company || undefined,
          roleOrLead: roleOrLead || undefined,
          tone,
          variants: isPremium ? variants : 1,
        }),
      });
      setEmails(res.emails || []);
      await refresh();
      toast({ title: "Drafts ready", description: `${res.emails?.length || 0} email(s) generated.` });
    } catch (e: any) {
      toast({ title: "Could not generate", description: e.message || "Try again", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: "Copied" });
  };

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-navy-900 flex items-center gap-2">
            <Sparkles className="w-7 h-7 text-yellow-500" />
            AI Cold Email Writer
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Generate personalized outreach from a job, company, or lead.
          </p>
        </div>
        <Badge variant="secondary" className="w-fit">
          {isPremium
            ? "Premium · unlimited"
            : `${remaining ?? "—"} / ${limit ?? 5} free drafts left today`}
        </Badge>
      </div>

      <Card className="border-0 shadow-card rounded-2xl">
        <CardHeader>
          <CardTitle className="text-navy-900">Lead context</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Goal / pitch *</Label>
            <Textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Reach out to a hiring manager at Stripe about a backend role, highlight my Node experience…"
              rows={4}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Recipient name</Label>
              <Input value={recipientName} onChange={(e) => setRecipientName(e.target.value)} placeholder="Alex" />
            </div>
            <div className="space-y-2">
              <Label>Company</Label>
              <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Acme Inc" />
            </div>
            <div className="space-y-2">
              <Label>Role / lead</Label>
              <Input value={roleOrLead} onChange={(e) => setRoleOrLead(e.target.value)} placeholder="Senior Engineer" />
            </div>
            <div className="space-y-2">
              <Label>Tone {isPremium ? "" : "(Premium unlocks bold/casual packs)"}</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="friendly">Friendly</SelectItem>
                  <SelectItem value="casual" disabled={!isPremium}>
                    Casual {isPremium ? "" : "· Premium"}
                  </SelectItem>
                  <SelectItem value="bold" disabled={!isPremium}>
                    Bold {isPremium ? "" : "· Premium"}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          {isPremium && (
            <div className="space-y-2 max-w-xs">
              <Label>A/B variants (1–5)</Label>
              <Input
                type="number"
                min={1}
                max={5}
                value={variants}
                onChange={(e) => setVariants(Math.min(5, Math.max(1, Number(e.target.value) || 1)))}
              />
            </div>
          )}
          {!isPremium && (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Crown className="w-3.5 h-3.5 text-yellow-600" />
              Premium unlocks unlimited generations, A/B variants, tone packs &amp; follow-up sequences.{" "}
              <Link to="/dashboard/settings" className="underline text-navy-900">
                Upgrade
              </Link>
            </p>
          )}
          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="bg-yellow-500 hover:bg-yellow-600 text-navy-950"
          >
            {loading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Sparkles className="w-4 h-4 mr-2" />}
            Generate email
          </Button>
        </CardContent>
      </Card>

      {emails.length > 0 && (
        <div className="space-y-4">
          {emails.map((email, i) => (
            <Card key={i} className="border-0 shadow-card rounded-2xl">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-base text-navy-900">
                  Variant {i + 1}
                  {email.tone ? ` · ${email.tone}` : ""}
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => copyText(`Subject: ${email.subject}\n\n${email.body}`)}
                >
                  <Copy className="w-4 h-4 mr-1" />
                  Copy
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Subject</p>
                  <p className="font-medium text-navy-900">{email.subject}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-1">Body</p>
                  <pre className="whitespace-pre-wrap text-sm text-slate-700 font-sans bg-slate-50 rounded-xl p-4">
                    {email.body}
                  </pre>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ColdEmailWriter;
