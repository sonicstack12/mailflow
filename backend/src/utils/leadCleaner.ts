const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

export type LeadRow = {
  email?: string;
  [key: string]: unknown;
};

export type LeadCleanReport = {
  total_rows: number;
  valid_emails: number;
  invalid_emails: number;
  duplicates: number;
  missing_name: number;
  empty_rows: number;
  columns: string[];
  issues: Array<{
    type: "invalid_email" | "duplicate" | "missing_name" | "empty_row";
    row: number;
    email?: string;
    message: string;
  }>;
  cleaned_preview: LeadRow[];
  cleaned_count: number;
};

export function analyzeLeads(rows: LeadRow[], templateVars: string[] = []): LeadCleanReport {
  const columns = rows.length ? Object.keys(rows[0] || {}) : [];
  const issues: LeadCleanReport["issues"] = [];
  const seen = new Map<string, number>();
  const cleaned: LeadRow[] = [];

  const nameKeys = ["name", "full_name", "fullname", "first_name"];
  const needsName =
    templateVars.some((v) => nameKeys.includes(v.toLowerCase())) ||
    columns.some((c) => nameKeys.includes(c.toLowerCase()));

  rows.forEach((row, idx) => {
    const rowNum = idx + 1;
    const email = String(row.email || "").trim();
    const values = Object.values(row).map((v) => String(v ?? "").trim());
    if (!email && values.every((v) => !v)) {
      issues.push({ type: "empty_row", row: rowNum, message: "Empty row" });
      return;
    }

    if (!email || !EMAIL_RE.test(email)) {
      issues.push({
        type: "invalid_email",
        row: rowNum,
        email,
        message: email ? `Invalid email: ${email}` : "Missing email",
      });
      return;
    }

    const key = email.toLowerCase();
    if (seen.has(key)) {
      issues.push({
        type: "duplicate",
        row: rowNum,
        email,
        message: `Duplicate of row ${seen.get(key)}`,
      });
      return;
    }
    seen.set(key, rowNum);

    if (needsName) {
      const nameVal =
        row.name || row.full_name || row.fullname || row.first_name || row["Full Name"] || row["Name"];
      if (!String(nameVal || "").trim()) {
        issues.push({
          type: "missing_name",
          row: rowNum,
          email,
          message: "Missing name value used by template variables",
        });
      }
    }

    cleaned.push({ ...row, email });
  });

  const invalid = issues.filter((i) => i.type === "invalid_email").length;
  const duplicates = issues.filter((i) => i.type === "duplicate").length;
  const missing_name = issues.filter((i) => i.type === "missing_name").length;
  const empty_rows = issues.filter((i) => i.type === "empty_row").length;

  return {
    total_rows: rows.length,
    valid_emails: cleaned.length,
    invalid_emails: invalid,
    duplicates,
    missing_name,
    empty_rows,
    columns,
    issues: issues.slice(0, 200),
    cleaned_preview: cleaned.slice(0, 20),
    cleaned_count: cleaned.length,
  };
}

/** Full cleaned list (premium). */
export function cleanLeads(rows: LeadRow[]): LeadRow[] {
  const seen = new Set<string>();
  const out: LeadRow[] = [];
  for (const row of rows) {
    const email = String(row.email || "").trim();
    if (!email || !EMAIL_RE.test(email)) continue;
    const key = email.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ ...row, email });
  }
  return out;
}
