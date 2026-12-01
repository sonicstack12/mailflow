import { useState } from "react";
import { Link } from "react-router-dom";
import { Crown, Loader2, Lock, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import type { CustomerFeatureGate } from "@/hooks/useFeatureGates";

type Props = {
  feature: CustomerFeatureGate;
  onRequested?: () => void;
};

const FeatureLockPanel = ({ feature, onRequested }: Props) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [email, setEmail] = useState(user?.email || "");
  const [comments, setComments] = useState("");

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiFetch<{ ok: true; message?: string }>("/api/customer/feature-access-requests", {
        method: "POST",
        body: JSON.stringify({
          feature_key: feature.key,
          full_name: fullName,
          email,
          comments,
        }),
      });
      toast({
        title: "Request submitted",
        description: res.message || "An admin will review your request.",
      });
      onRequested?.();
    } catch (error) {
      toast({
        title: "Could not submit",
        description: error instanceof Error ? error.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-10">
      <Card className="border-0 shadow-card rounded-2xl">
        <CardHeader>
          <div className="w-12 h-12 rounded-xl bg-yellow-100 flex items-center justify-center mb-2">
            <Lock className="w-6 h-6 text-yellow-700" />
          </div>
          <CardTitle className="text-navy-900">{feature.name} is locked</CardTitle>
          <CardDescription className="text-slate-600">
            {feature.lock_message || "Upgrade to Premium or request access to unlock this feature."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {feature.unlock_via_premium && (
            <Button asChild className="w-full rounded-xl bg-yellow-400 hover:bg-yellow-500 text-navy-900 font-semibold">
              <Link to="/#pricing">
                <Crown className="w-4 h-4 mr-2" />
                Upgrade to Premium
              </Link>
            </Button>
          )}

          {feature.unlock_via_details && (
            <form onSubmit={submitRequest} className="space-y-4 border-t border-slate-100 pt-4">
              <p className="text-sm font-semibold text-navy-900">Request access</p>
              {feature.access_request_pending ? (
                <p className="text-sm text-slate-500">
                  Your access request is pending review. We’ll unlock this once an admin approves it.
                </p>
              ) : (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="feat-name">Full name</Label>
                    <Input
                      id="feat-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="feat-email">Email</Label>
                    <Input
                      id="feat-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="feat-comments">Why do you need this?</Label>
                    <Textarea
                      id="feat-comments"
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      className="rounded-xl min-h-[90px]"
                      placeholder="Tell us how you’ll use this feature"
                    />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full rounded-xl">
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Submit access request
                      </>
                    )}
                  </Button>
                </>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default FeatureLockPanel;
