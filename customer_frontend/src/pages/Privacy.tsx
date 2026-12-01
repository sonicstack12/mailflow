import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Mail } from "lucide-react";
import SEOHead from "@/components/seo/SEOHead";

const Privacy = () => {
  return (
    <>
      <SEOHead
        title="MailFlow Privacy Policy | Beta Insights & Data Practices (2026)"
        description="MailFlow privacy policy for the 2026 beta. How we collect platform insights, feedback, Early Bird details, and account data."
        canonicalUrl="https://mailflow.website/privacy"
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
            <strong>Beta privacy notice (2026):</strong> MailFlow is in beta testing. A core purpose of
            this platform right now is collecting insights and feedback to improve the product. By using
            MailFlow, you acknowledge this purpose.
          </div>

          <h1 className="text-4xl font-bold text-foreground mb-4">Privacy Policy</h1>
          <p className="text-muted-foreground mb-8">Last updated: December 2026</p>

          <div className="prose prose-lg max-w-none space-y-8">
            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">1. Introduction</h2>
              <p className="text-muted-foreground leading-relaxed">
                This Privacy Policy explains how MailFlow (“we”, “our”, “us”) handles information while the
                Service is in <strong>beta testing in 2026</strong>. The Service is provided mainly to
                gather platform insights, usage signals, and user feedback. Use is at your own risk and
                subject to our Terms of Service.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">2. Information We Collect</h2>
              <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>
                  <strong>Account data:</strong> name, email, password hash, subscription/trial status
                </li>
                <li>
                  <strong>SMTP settings:</strong> host/user/from fields and encrypted SMTP secrets you save
                </li>
                <li>
                  <strong>Campaign/content data:</strong> templates, schedules, recipient rows you upload,
                  logs/status
                </li>
                <li>
                  <strong>Feedback & Early Bird data:</strong> ratings, comments, interest requests, and
                  related form fields
                </li>
                <li>
                  <strong>Product insights:</strong> feature usage, page activity, errors, and analytics
                  events used to understand how the beta platform performs
                </li>
                <li>
                  <strong>Technical data:</strong> IP address, user agent, device/browser metadata
                </li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">3. Why We Collect It (Beta Insights)</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                During beta, we collect and process information to:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>Operate and improve MailFlow based on real usage insights</li>
                <li>Evaluate demand for premium / Early Bird plans</li>
                <li>Review feedback, ratings, and feature-access requests</li>
                <li>Debug beta defects, abuse, and deliverability tooling issues</li>
                <li>Communicate about verification, access approvals, and service notices</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-4">
                If you like MailFlow, please join Early Bird and share feedback so we can prioritize the
                roadmap. Feedback submissions may be emailed to our operators for review.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">4. No Guarantee of Confidentiality Outcomes</h2>
              <p className="text-muted-foreground leading-relaxed">
                While we apply reasonable technical safeguards (encryption in transit, hashed passwords,
                encrypted SMTP secrets where implemented), <strong>we do not guarantee absolute security</strong>
                or that data will never be lost, delayed, accessed without authorization, or deleted during
                beta. You should not upload highly sensitive personal data you are not prepared to risk.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">5. Data Retention</h2>
              <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>Free/beta log retention may be short (for example ~24 hours) and can change</li>
                <li>Premium retention windows, if offered, may also change during testing</li>
                <li>Uploaded lead files may be processed temporarily and then discarded</li>
                <li>Feedback / Early Bird records may be kept to evaluate the beta</li>
                <li>We may delete or reset beta data without advance notice</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">6. Sharing</h2>
              <p className="text-muted-foreground leading-relaxed mb-4">
                We do not sell your personal data. We may share information with:
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>Infrastructure/email/AI vendors needed to run the Service</li>
                <li>Operators reviewing Early Bird or feature-access requests</li>
                <li>Authorities when legally required</li>
                <li>Successors in a transfer of the project/assets</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">7. Cookies & Analytics</h2>
              <p className="text-muted-foreground leading-relaxed">
                We may use essential cookies/session storage and analytics tools (including Google Analytics
                / Search Console related tags when configured) to measure traffic and beta product insights.
                You can control cookies via browser settings, understanding that some features may stop
                working.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">8. Your Choices</h2>
              <ul className="list-disc list-inside text-muted-foreground space-y-2">
                <li>Update profile/settings in-app where available</li>
                <li>Delete your account from Settings (where available)</li>
                <li>Stop using the beta Service at any time</li>
                <li>Email privacy requests to the contact below</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-4">
                Because this is a beta insights platform, some requests may take longer or may be limited by
                technical constraints.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">9. Children’s Privacy</h2>
              <p className="text-muted-foreground leading-relaxed">
                MailFlow is not intended for anyone under 16. Do not use the Service if you are under 16.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">10. Disclaimer Alignment</h2>
              <p className="text-muted-foreground leading-relaxed">
                Nothing in this Privacy Policy creates a warranty or makes MailFlow responsible for your
                campaigns, SMTP outcomes, third-party actions, or business losses. See the Terms of Service
                for the full liability waiver.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-semibold text-foreground mb-4">11. Contact</h2>
              <p className="text-muted-foreground leading-relaxed">
                Privacy questions:{" "}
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

export default Privacy;
