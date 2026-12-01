import { useEffect } from "react";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * Ensures Google Analytics gtag.js is present in <head>.
 * Prefer VITE_GA_MEASUREMENT_ID at build time (also injected from index.html).
 */
const GoogleAnalytics = () => {
  useEffect(() => {
    const measurementId = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim();
    if (!measurementId || !measurementId.startsWith("G-")) return;
    if (document.getElementById("mailflow-gtag-js") || typeof window.gtag === "function") return;

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag("js", new Date());
    window.gtag("config", measurementId);

    const script = document.createElement("script");
    script.id = "mailflow-gtag-js";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`;
    document.head.appendChild(script);
  }, []);

  return null;
};

export default GoogleAnalytics;
