import { useEffect } from "react";
import {
  PRIMARY_DESCRIPTION,
  PRIMARY_KEYWORDS,
  PRIMARY_TITLE,
  SITE_URL,
} from "@/lib/seo";

interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  ogType?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
}

const SEOHead = ({
  title = PRIMARY_TITLE,
  description = PRIMARY_DESCRIPTION,
  keywords = PRIMARY_KEYWORDS,
  ogImage = `${SITE_URL}/og-image.png`,
  ogType = "website",
  canonicalUrl = SITE_URL,
  noIndex = false,
}: SEOHeadProps) => {
  useEffect(() => {
    document.title = title;

    const updateMetaTag = (name: string, content: string, isProperty = false) => {
      const attribute = isProperty ? "property" : "name";
      let meta = document.querySelector(`meta[${attribute}="${name}"]`);

      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute(attribute, name);
        document.head.appendChild(meta);
      }

      meta.setAttribute("content", content);
    };

    updateMetaTag("description", description);
    updateMetaTag("keywords", keywords);
    updateMetaTag("author", "MailFlow");
    updateMetaTag("application-name", "MailFlow");
    updateMetaTag("google-site-verification", "S72Ua_jWaOHvmFdtLkZpzcVIanC-SJm5Qf_lBKvLLgU");
    updateMetaTag(
      "robots",
      noIndex
        ? "noindex, nofollow"
        : "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1"
    );

    updateMetaTag("og:title", title, true);
    updateMetaTag("og:description", description, true);
    updateMetaTag("og:type", ogType, true);
    updateMetaTag("og:image", ogImage.startsWith("http") ? ogImage : `${SITE_URL}${ogImage}`, true);
    updateMetaTag("og:url", canonicalUrl, true);
    updateMetaTag("og:site_name", "MailFlow", true);
    updateMetaTag("og:locale", "en_IN", true);

    updateMetaTag("twitter:card", "summary_large_image");
    updateMetaTag("twitter:title", title);
    updateMetaTag("twitter:description", description);
    updateMetaTag("twitter:image", ogImage.startsWith("http") ? ogImage : `${SITE_URL}${ogImage}`);

    let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = canonicalUrl;
  }, [title, description, keywords, ogImage, ogType, canonicalUrl, noIndex]);

  return null;
};

export default SEOHead;
