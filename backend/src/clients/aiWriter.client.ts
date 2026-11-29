import { env } from "../config/env.js";

export type GeneratedEmail = {
  subject: string;
  body: string;
  tone: string;
  variant?: string;
};

function templateColdEmail(input: {
  goal: string;
  recipientName?: string;
  company?: string;
  roleOrLead?: string;
  tone: string;
  senderName?: string;
}): GeneratedEmail {
  const name = input.recipientName || "there";
  const company = input.company || "your team";
  const role = input.roleOrLead || "this opportunity";
  const sender = input.senderName || "me";
  const tone = input.tone || "professional";

  const subject =
    tone === "casual"
      ? `Quick idea for ${company}`
      : tone === "bold"
        ? `${company} + ${sender}: a short pitch`
        : `Following up about ${role} at ${company}`;

  const body = `Hi ${name},

I came across ${company} and wanted to reach out about ${role}.

${input.goal.trim() || "I'd love to explore how I can add value and support your goals."}

Would you be open to a short conversation this week?

Best regards,
${sender}`;

  return { subject, body, tone };
}

function templateApplyEmail(input: {
  jobTitle: string;
  company: string;
  jobDescription?: string;
  applicantName?: string;
  highlights?: string;
  tone: string;
}): GeneratedEmail {
  const name = input.applicantName || "Applicant";
  const subject = `Application for ${input.jobTitle} at ${input.company}`;
  const body = `Dear Hiring Team,

I am writing to apply for the ${input.jobTitle} role at ${input.company}.

${input.highlights?.trim() || "I bring relevant hands-on experience and a strong interest in contributing quickly."}

${input.jobDescription ? `I was particularly interested in: ${input.jobDescription.slice(0, 220)}` : ""}

I would welcome the chance to discuss how I can contribute. Thank you for your time.

Sincerely,
${name}`;

  return { subject, body: body.replace(/\n{3,}/g, "\n\n"), tone: input.tone || "professional" };
}

async function callGemini(prompt: string): Promise<string> {
  const model = env.GEMINI_MODEL || "gemini-3.8-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
    }),
  });
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string };
  };
  if (!res.ok) throw new Error(data.error?.message || `Gemini error (${res.status})`);
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
  if (!text.trim()) throw new Error("Empty Gemini response");
  return text;
}

function parseJsonObject(text: string): any {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new Error("AI returned non-JSON content");
  }
}

export class AiWriterClient {
  static isConfigured() {
    return Boolean(env.GEMINI_API_KEY?.trim());
  }

  static async generateColdEmail(input: {
    goal: string;
    recipientName?: string;
    company?: string;
    roleOrLead?: string;
    tone: string;
    senderName?: string;
    variants?: number;
  }): Promise<GeneratedEmail[]> {
    const count = Math.min(5, Math.max(1, input.variants || 1));
    const fallback = templateColdEmail(input);

    if (!this.isConfigured()) {
      if (count === 1) return [fallback];
      return Array.from({ length: count }, (_, i) => ({
        ...fallback,
        variant: `v${i + 1}`,
        subject: `${fallback.subject}${i === 0 ? "" : ` (${i + 1})`}`,
      }));
    }

    try {
      const prompt = `Write ${count} cold outreach email variant(s) as JSON only:
{"emails":[{"subject":"...","body":"...","tone":"${input.tone}","variant":"v1"}]}
Context:
- Goal: ${input.goal}
- Recipient: ${input.recipientName || "unknown"}
- Company: ${input.company || "unknown"}
- Role/lead: ${input.roleOrLead || "unknown"}
- Sender: ${input.senderName || "unknown"}
- Tone: ${input.tone}
Rules: concise, personalized, no spammy claims, plain text body, no markdown.`;

      const raw = await callGemini(prompt);
      const parsed = parseJsonObject(raw);
      const emails = Array.isArray(parsed.emails) ? parsed.emails : [parsed];
      const out: GeneratedEmail[] = [];
      for (const e of emails) {
        if (!e?.subject || !e?.body) continue;
        out.push({
          subject: String(e.subject).trim(),
          body: String(e.body).trim(),
          tone: String(e.tone || input.tone),
          variant: String(e.variant || `v${out.length + 1}`),
        });
      }
      return out.length ? out.slice(0, count) : [fallback];
    } catch {
      return [fallback];
    }
  }

  static async generateApplyEmail(input: {
    jobTitle: string;
    company: string;
    jobDescription?: string;
    applyUrl?: string;
    applicantName?: string;
    highlights?: string;
    tone: string;
  }): Promise<GeneratedEmail> {
    const fallback = templateApplyEmail(input);
    if (!this.isConfigured()) return fallback;

    try {
      const prompt = `Write one job application email as JSON only:
{"subject":"...","body":"...","tone":"${input.tone}"}
Job: ${input.jobTitle} at ${input.company}
Description: ${(input.jobDescription || "").slice(0, 500)}
Applicant: ${input.applicantName || "Applicant"}
Highlights: ${input.highlights || "relevant experience"}
Tone: ${input.tone}
Rules: professional, specific, plain text, no markdown.`;
      const raw = await callGemini(prompt);
      const parsed = parseJsonObject(raw);
      if (!parsed.subject || !parsed.body) return fallback;
      return {
        subject: String(parsed.subject).trim(),
        body: String(parsed.body).trim(),
        tone: String(parsed.tone || input.tone),
      };
    } catch {
      return fallback;
    }
  }
}
