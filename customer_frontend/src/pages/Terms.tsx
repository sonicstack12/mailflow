import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail } from "lucide-react";
import SEOHead from "@/components/seo/SEOHead";

const Terms = () => {
  return (
    <>
      <SEOHead
        title="MailFlow Terms of Service | Beta Bulk Email Platform Rules (2026)"
        description="Read MailFlow terms for the 2026 beta bulk email automation platform, including disclaimers, user responsibilities, and Early Bird feedback guidelines."
        canonicalUrl="https://mailflow.website/terms"
      />
      <div className="min-h-screen bg-background">
        <header className="border-b border-border bg-background/95 backdrop-blur-sm sticky top-0 z-50">
          <div className="container mx-auto px-4 h-16 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <Mail className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold text-foreground">MailFlow</span>
            </Link>
            <Button variant="ghost" asChild>
              <Link to="/">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Home
              </Link>
            </Button>
          </div>
        </header>

        <main className="container mx-auto px-4 py-12 max-w-4xl">
          <div className="mb-6 rounded-2xl border border-yellow-200 bg-yellow-50 px-4 py-3 text-sm text-navy-900">
            <strong>Beta notice (2026):</strong> MailFlow is currently in beta testing for collecting
            platform insights and user feedback. It is not a production guarantee of uptime, delivery,
            or results.
          </div>

          <h1 className="text-4xl font-bold text-foreground mb-4">Terms of Service</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 2026</p>

          <div className="prose prose-lg max-w-none space-y-8">
            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">1. Acceptance of Terms</h2>
              <p className="text-muted-foreground leading-relaxed">
                By accessing or using MailFlow (“the Service”, “we”, “us”), you agree to these Terms of
                Service and our Privacy Policy. If you do not agree, do not use the Service. Continued use
                during beta means you accept all risks described below.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">2. Beta Testing & Purpose</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                MailFlow is offered in <strong>beta testing during 2026</strong> primarily to{" "}
                <strong>collect insights about this platform</strong>, improve features, and gather user
                feedback. The Service may change, break, pause, or be discontinued at any time without
                notice or liability.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                If you like the product, please join the <strong>Early Bird offer</strong> on the pricing
                page and submit honest feedback (including ratings and comments). Early Bird participation
                does not create any entitlement to permanent service, pricing, or premium access beyond
                what we explicitly approve.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">3. No Warranty — Strict Disclaimer</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                THE SERVICE IS PROVIDED <strong>“AS IS”</strong> AND <strong>“AS AVAILABLE”</strong> WITHOUT
                ANY WARRANTIES OF ANY KIND, WHETHER EXPRESS, IMPLIED, OR STATUTORY, INCLUDING MERCHANTABILITY,
                FITNESS FOR A PARTICULAR PURPOSE, TITLE, NON-INFRINGEMENT, ACCURACY, RELIABILITY, OR
                UNINTERRUPTED AVAILABILITY.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                We do <strong>not</strong> guarantee email deliverability, inbox placement, SMTP success,
                AI output quality, uptime, data integrity, or business outcomes of any kind.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">4. Limitation of Liability — Full Protection</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                TO THE MAXIMUM EXTENT PERMITTED BY LAW, MAILFLOW, ITS OWNERS, OPERATORS, AFFILIATES,
                CONTRIBUTORS, AND SERVICE PROVIDERS SHALL <strong>NOT BE RESPONSIBLE OR LIABLE</strong> for
                any claim, loss, damage, cost, or expense arising from or related to your use of the Service,
                including but not limited to:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>Failed, delayed, bounced, blocked, or spam-filtered emails</li>
                <li>Account suspension or penalties by Gmail, Outlook, ISP, or any SMTP provider</li>
                <li>Loss of data, templates, logs, campaigns, or credentials</li>
                <li>Business interruption, lost profits, lost leads, reputational harm</li>
                <li>Incorrect AI-generated content, wrong personalization, or misuse by you or third parties</li>
                <li>Security incidents outside our reasonable control, third-party outages, or beta defects</li>
                <li>Any decision you make based on insights, analytics, or feedback collected via the platform</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-4">
                You use MailFlow entirely at your own risk. If liability cannot be fully excluded in your
                jurisdiction, our total liability for all claims shall not exceed the amount you paid us in
                the 30 days before the claim (or ₹0 if you used the free/beta tier).
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">5. Your Responsibilities</h2>
              <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>You are solely responsible for your account, SMTP credentials, content, and recipient lists</li>
                <li>You must comply with all applicable laws (including anti-spam, privacy, and marketing laws)</li>
                <li>You must have lawful consent or a valid legal basis to email recipients</li>
                <li>You must not use MailFlow for phishing, fraud, harassment, malware, or illegal activity</li>
                <li>You must keep backups of important templates and data; beta environments may wipe data</li>
                <li>You acknowledge that we may collect usage insights and feedback to improve the platform</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">6. Indemnification</h2>
              <p className="text-muted-foreground leading-relaxed">
                You agree to defend, indemnify, and hold harmless MailFlow and its operators from any claims,
                damages, losses, liabilities, and expenses (including legal fees) arising from your content,
                campaigns, SMTP use, recipient complaints, legal violations, or misuse of the Service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">7. Plans, Early Bird & Feedback</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                Free/beta limits, Early Bird pricing, and premium features may change without notice during
                testing. Early Bird requests are reviewed manually and may be approved or rejected at our
                sole discretion. Feedback, ratings, and comments you submit may be used to improve MailFlow
                and evaluate demand.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Payments, if any, are generally non-refundable except where required by law. Beta access does
                not create a binding SLA.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">8. SMTP & Third-Party Services</h2>
              <p className="text-muted-foreground leading-relaxed">
                You send email through your own SMTP providers. MailFlow is only a tool/interface. We are not
                responsible for third-party APIs, AI providers, hosting providers, DNS, or email provider
                policies. Any third-party terms remain solely between you and that provider.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">9. Termination</h2>
              <p className="text-muted-foreground leading-relaxed">
                We may suspend or terminate access at any time for any reason, including abuse, legal risk, or
                end of beta. You may stop using the Service at any time. Upon termination, data may be deleted
                without recovery obligation.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">10. Governing Language</h2>
              <p className="text-muted-foreground leading-relaxed">
                These terms are intended to maximally protect MailFlow during beta. If any clause is held
                unenforceable, the remaining clauses continue in full force.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">11. Contact</h2>
              <p className="text-muted-foreground leading-relaxed">
                Questions about these Terms:{" "}
                <a className="text-foreground underline" href="mailto:sonicstack12@gmail.com">
                  sonicstack12@gmail.com
                </a>
              </p>
            </section>
          </div>
        </main>

        <footer className="border-t border-border py-8 mt-12">
          <div className="container mx-auto px-4 text-center text-muted-foreground text-sm">
            © 2026 MailFlow. All rights reserved. Beta testing platform.
          </div>
        </footer>
      </div>
    </>
  );
};

export default Terms;
