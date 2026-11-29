import { useEffect, useMemo, useState } from "react";
import { Loader2, Star } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

type FeedbackSource = "pricing" | "dashboard-timer";

interface PremiumFeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  source: FeedbackSource;
  initialFullName?: string;
  initialEmail?: string;
  submitPath?: string;
  afterSubmitLabel?: string;
  onSubmitted?: () => void;
  onAfterSubmitAction?: () => void;
}

const ratingOptions = [1, 2, 3, 4, 5];

const PremiumFeedbackDialog = ({
  open,
  onOpenChange,
  source,
  initialFullName = "",
  initialEmail = "",
  submitPath = "/api/public/early-bird",
  afterSubmitLabel = "Use free tier",
  onSubmitted,
  onAfterSubmitAction,
}: PremiumFeedbackDialogProps) => {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fullName, setFullName] = useState(initialFullName);
  const [email, setEmail] = useState(initialEmail);
  const [rating, setRating] = useState<number | null>(null);
  const [comments, setComments] = useState("");

  useEffect(() => {
    if (!open) return;
    setSubmitted(false);
    setFullName(initialFullName);
    setEmail(initialEmail);
    setRating(null);
    setComments("");
  }, [open, initialEmail, initialFullName]);

  const title = useMemo(() => {
    return source === "dashboard-timer" ? "Quick feedback" : "Upgrade to Premium";
  }, [source]);

  const description = useMemo(() => {
    return source === "dashboard-timer"
      ? "You've been using MailFlow for a few minutes. Tell us how it feels and what would make premium valuable for you."
      : "Share your details and feedback so our team can review your premium interest faster.";
  }, [source]);

  const submitLabel = source === "dashboard-timer" ? "Send feedback" : "Submit request";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) {
      toast({
        title: "Rating required",
        description: "Please rate your experience out of 5.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ ok: true; message?: string }>(submitPath, {
        method: "POST",
        body: JSON.stringify({
          full_name: fullName,
          email,
          rating,
          comments,
          source,
        }),
      });
      setSubmitted(true);
      onSubmitted?.();
      toast({
        title: "Feedback submitted",
        description: res.message || "Thanks for sharing your feedback.",
      });
    } catch (err) {
      toast({
        title: "Could not submit",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-navy-900">{submitted ? "Thank you" : title}</DialogTitle>
          <DialogDescription className="text-slate-500">
            {submitted ? "Your response has been saved successfully." : description}
          </DialogDescription>
        </DialogHeader>

        {submitted ? (
          <DialogFooter>
            <Button
              className="w-full"
              onClick={() => {
                onOpenChange(false);
                onAfterSubmitAction?.();
              }}
            >
              {afterSubmitLabel}
            </Button>
          </DialogFooter>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="feedback-name">Full name</Label>
              <Input
                id="feedback-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                placeholder="Your name"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="feedback-email">Email</Label>
              <Input
                id="feedback-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@company.com"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-2">
              <Label>Rating</Label>
              <div className="flex items-center gap-2">
                {ratingOptions.map((value) => {
                  const active = rating !== null && value <= rating;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      className="rounded-lg p-2 transition hover:bg-yellow-50"
                      aria-label={`Rate ${value} out of 5`}
                    >
                      <Star
                        className={`h-6 w-6 ${active ? "fill-yellow-400 text-yellow-500" : "text-slate-300"}`}
                      />
                    </button>
                  );
                })}
                <span className="text-sm text-slate-500">{rating ? `${rating}/5` : "Rate out of 5"}</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="feedback-comments">Comments</Label>
              <Textarea
                id="feedback-comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="What are you liking, missing, or expecting from premium?"
                className="min-h-[110px] rounded-xl"
              />
            </div>

            <DialogFooter>
              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  submitLabel
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default PremiumFeedbackDialog;
