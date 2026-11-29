const SPAM_WORDS = [
  "free",
  "guarantee",
  "act now",
  "limited time",
  "click here",
  "buy now",
  "winner",
  "congratulations",
  "urgent",
  "$$$",
  "100% free",
  "no obligation",
  "risk free",
  "make money",
  "double your",
];

export type DeliverabilityIssue = {
  code: string;
  severity: "low" | "medium" | "high";
  message: string;
  tip: string;
  auto_fix?: string;
};

export type DeliverabilityReport = {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  issues: DeliverabilityIssue[];
  tips: string[];
  fixed?: { subject: string; body: string };
};

function gradeFromScore(score: number): DeliverabilityReport["grade"] {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
}

export function scoreDeliverability(input: {
  subject: string;
  body: string;
  recipientCount?: number;
}): DeliverabilityReport {
  const subject = input.subject || "";
  const body = input.body || "";
  const text = `${subject}\n${body}`.toLowerCase();
  const issues: DeliverabilityIssue[] = [];
  let score = 100;

  if (!subject.trim()) {
    score -= 25;
    issues.push({
      code: "missing_subject",
      severity: "high",
      message: "Subject line is empty",
      tip: "Add a clear, specific subject under 60 characters.",
      auto_fix: "Quick question",
    });
  } else if (subject.length > 70) {
    score -= 10;
    issues.push({
      code: "long_subject",
      severity: "medium",
      message: "Subject is quite long",
      tip: "Keep subjects under ~60 characters for better inbox preview.",
      auto_fix: subject.slice(0, 57).trimEnd() + "…",
    });
  }

  if (/^[A-Z0-9\s!?]{12,}$/.test(subject.trim())) {
    score -= 12;
    issues.push({
      code: "all_caps_subject",
      severity: "medium",
      message: "Subject looks shouty (all caps)",
      tip: "Use sentence case instead of ALL CAPS.",
      auto_fix: subject
        .toLowerCase()
        .replace(/^\w/, (c) => c.toUpperCase()),
    });
  }

  const spamHits = SPAM_WORDS.filter((w) => text.includes(w));
  if (spamHits.length) {
    const penalty = Math.min(30, spamHits.length * 6);
    score -= penalty;
    issues.push({
      code: "spam_words",
      severity: spamHits.length >= 3 ? "high" : "medium",
      message: `Possible spammy phrases: ${spamHits.slice(0, 5).join(", ")}`,
      tip: "Rewrite marketing hype into a specific, human sentence.",
    });
  }

  if (!/unsubscribe|opt[- ]?out|manage preferences/i.test(body) && (input.recipientCount || 0) > 1) {
    score -= 8;
    issues.push({
      code: "missing_unsubscribe",
      severity: "medium",
      message: "No unsubscribe / preference language found",
      tip: "For bulk mail, include a short opt-out line in the footer.",
      auto_fix: `${body.trim()}\n\nIf you'd prefer not to hear from me, just reply “unsubscribe”.`,
    });
  }

  if (body.length < 40) {
    score -= 10;
    issues.push({
      code: "short_body",
      severity: "medium",
      message: "Email body is very short",
      tip: "Add context and a clear ask in 2–4 short paragraphs.",
    });
  }

  if ((body.match(/https?:\/\//gi) || []).length >= 5) {
    score -= 10;
    issues.push({
      code: "too_many_links",
      severity: "medium",
      message: "Many links detected",
      tip: "Use 1–2 relevant links max for cold outreach.",
    });
  }

  if (/\$\$\$|!!!|click here/i.test(text)) {
    score -= 8;
    issues.push({
      code: "aggressive_cta",
      severity: "low",
      message: "Aggressive CTA punctuation/phrasing",
      tip: "Prefer calm CTAs like “Would you be open to a quick chat?”",
    });
  }

  score = Math.max(0, Math.min(100, score));

  let fixedSubject = subject;
  let fixedBody = body;
  for (const issue of issues) {
    if (issue.code === "missing_subject" || issue.code === "long_subject" || issue.code === "all_caps_subject") {
      if (issue.auto_fix) fixedSubject = issue.auto_fix;
    }
    if (issue.code === "missing_unsubscribe" && issue.auto_fix) {
      fixedBody = issue.auto_fix;
    }
  }

  return {
    score,
    grade: gradeFromScore(score),
    issues,
    tips: issues.map((i) => i.tip),
    fixed: { subject: fixedSubject, body: fixedBody },
  };
}
