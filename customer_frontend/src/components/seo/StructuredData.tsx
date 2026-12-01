import { useEffect } from "react";
import { HOME_FAQ, SITE_NAME, SITE_URL } from "@/lib/seo";

interface OrganizationData {
  name: string;
  url: string;
  logo?: string;
  description?: string;
}

interface SoftwareApplicationData {
  name: string;
  description: string;
  applicationCategory: string;
  operatingSystem: string;
  offers?: {
    price: string;
    priceCurrency: string;
  };
}

interface StructuredDataProps {
  organization?: OrganizationData;
  softwareApplication?: SoftwareApplicationData;
  includeFaq?: boolean;
}

const StructuredData = ({
  organization,
  softwareApplication,
  includeFaq = false,
}: StructuredDataProps) => {
  useEffect(() => {
    const scripts: HTMLScriptElement[] = [];

    const append = (data: Record<string, unknown>) => {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(data);
      document.head.appendChild(script);
      scripts.push(script);
    };

    append({
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: SITE_NAME,
      alternateName: ["Mail Flow", "MailFlow Email Automation"],
      url: SITE_URL,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE_URL}/signup`,
        "query-input": "required name=search_term_string",
      },
    });

    if (organization) {
      append({
        "@context": "https://schema.org",
        "@type": "Organization",
        name: organization.name,
        url: organization.url,
        logo: organization.logo || `${SITE_URL}/favicon.png`,
        description: organization.description,
        email: "sonicstack12@gmail.com",
        foundingDate: "2026",
        sameAs: [SITE_URL],
      });
    }

    if (softwareApplication) {
      append({
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: softwareApplication.name,
        url: SITE_URL,
        description: softwareApplication.description,
        applicationCategory: softwareApplication.applicationCategory,
        operatingSystem: softwareApplication.operatingSystem,
        offers: softwareApplication.offers
          ? {
              "@type": "Offer",
              price: softwareApplication.offers.price,
              priceCurrency: softwareApplication.offers.priceCurrency,
            }
          : undefined,
        featureList: [
          "Bulk email sending with own SMTP",
          "Dynamic email templates",
          "Excel recipient sync",
          "Campaign scheduling",
          "Delivery logs and reports",
          "AI cold email writer",
        ],
      });
    }

    if (includeFaq) {
      append({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: HOME_FAQ.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      });
    }

    return () => {
      scripts.forEach((script) => script.remove());
    };
  }, [organization, softwareApplication, includeFaq]);

  return null;
};

export default StructuredData;
