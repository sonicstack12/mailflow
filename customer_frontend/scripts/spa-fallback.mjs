import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, "..", "dist");
const indexFile = path.join(distDir, "index.html");

if (!fs.existsSync(indexFile)) {
  console.error("[spa-fallback] dist/index.html not found. Run vite build first.");
  process.exit(1);
}

const html = fs.readFileSync(indexFile, "utf8");

// Render resolves extensionless URLs to `.html` then `…/index.html` (no rewrite needed).
const routes = [
  "login",
  "signup",
  "check-email",
  "terms",
  "privacy",
  "dashboard",
  "dashboard/smtp",
  "dashboard/templates",
  "dashboard/scheduled",
  "dashboard/logs",
  "dashboard/ai-jobs",
  "dashboard/hackathons",
  "dashboard/cold-email",
  "dashboard/lead-cleaner",
  "dashboard/settings",
];

for (const route of routes) {
  const htmlFile = path.join(distDir, `${route}.html`);
  fs.mkdirSync(path.dirname(htmlFile), { recursive: true });
  fs.writeFileSync(htmlFile, html);
  console.log(`[spa-fallback] wrote ${route}.html`);

  const dir = path.join(distDir, route);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "index.html"), html);
  console.log(`[spa-fallback] wrote ${route}/index.html`);
}

fs.writeFileSync(path.join(distDir, "404.html"), html);
console.log("[spa-fallback] wrote 404.html");
