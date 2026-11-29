import { useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Loader2, Mail } from "lucide-react";
import AuthLayout from "@/components/auth/AuthLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiFetch, setAccessToken } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";

const CheckEmail = () => {
  const [params] = useSearchParams();
  const email = useMemo(() => params.get("email") || "", [params]);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [sending, setSending] = useState(false);
  const { toast } = useToast();
  const { refreshProfile } = useAuth();
  const navigate = useNavigate();

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      toast({
        title: "Email missing",
        description: "Go back to signup and try again.",
        variant: "destructive",
      });
      return;
    }
    if (!/^\d{6}$/.test(code.trim())) {
      toast({
        title: "Invalid code",
        description: "Enter the 6-digit code from your email.",
        variant: "destructive",
      });
      return;
    }

    setVerifying(true);
    try {
      const data = await apiFetch<{ ok: true; token?: string }>("/api/auth/verify-email", {
        method: "POST",
        body: JSON.stringify({ email, code: code.trim() }),
      });
      if (data.token) setAccessToken(data.token);
      await refreshProfile();
      toast({
        title: "Email verified",
        description: "Welcome to MailFlow.",
      });
      navigate("/dashboard");
    } catch (err: unknown) {
      toast({
        title: "Verification failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setVerifying(false);
    }
  };

  const resend = async () => {
    if (!email) {
      toast({
        title: "Email missing",
        description: "Go back to signup and try again.",
        variant: "destructive",
      });
      return;
    }
    setSending(true);
    try {
      const res = await apiFetch<{ ok: true; message?: string }>("/api/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      toast({
        title: "Code sent",
        description: res.message || "A new 6-digit code was sent. It expires in 5 minutes.",
      });
    } catch (err: unknown) {
      toast({
        title: "Could not resend",
        description: err instanceof Error ? err.message : "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <AuthLayout
      title="Enter verification code"
      subtitle="We sent a 6-digit code to your email"
      seoTitle="Verify Email | MailFlow"
      seoDescription="Enter your MailFlow one-time verification code."
    >
      <div className="space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-yellow-100 flex items-center justify-center">
          <Mail className="w-7 h-7 text-yellow-600" />
        </div>
        <p className="text-center text-slate-600 leading-relaxed">
          Enter the code sent to{" "}
          {email ? <span className="font-semibold text-navy-900">{email}</span> : "your email"}. It expires in 5
          minutes.
        </p>

        <form onSubmit={verify} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="code" className="text-sm font-semibold text-navy-800">
              6-digit code
            </Label>
            <Input
              id="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
              className="h-12 text-center text-2xl tracking-[0.4em] font-semibold rounded-xl"
            />
          </div>

          <Button type="submit" className="w-full h-11" disabled={verifying || code.length !== 6}>
            {verifying ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                Verify and continue
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </form>

        <Button
          type="button"
          variant="outline"
          onClick={resend}
          disabled={sending || !email}
          className="w-full h-11"
        >
          {sending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Sending...
            </>
          ) : (
            "Resend code"
          )}
        </Button>

        <div className="text-center">
          <Link
            to="/login"
            className="inline-flex items-center text-sm text-yellow-600 hover:text-yellow-700 font-semibold"
          >
            Back to sign in
            <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
};

export default CheckEmail;
