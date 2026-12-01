import { Link, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { FlaskConical, Mail, Menu, X } from "lucide-react";
import { useState } from "react";

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isAuthPage = location.pathname === "/login" || location.pathname === "/signup";
  const isHomePage = location.pathname === "/";

  const scrollToSection = (sectionId: string) => {
    if (!isHomePage) {
      navigate(`/#${sectionId}`);
    } else {
      const element = document.getElementById(sectionId);
      if (element) {
        element.scrollIntoView({ behavior: "smooth" });
      }
    }
    setIsOpen(false);
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      {/* Beta testing notice */}
      <div className="bg-navy-900 text-white">
        <div className="container mx-auto px-4 py-2 flex flex-col sm:flex-row sm:items-center sm:justify-center gap-1 sm:gap-3 text-center text-xs sm:text-sm">
          <span className="inline-flex items-center justify-center gap-1.5 font-semibold">
            <FlaskConical className="w-3.5 h-3.5 text-yellow-400" />
            Beta testing in 2026
          </span>
          <span className="text-slate-300">
            MailFlow is in beta to collect platform insights. Like it?{" "}
            <button
              type="button"
              onClick={() => scrollToSection("pricing")}
              className="underline decoration-yellow-400 underline-offset-2 text-yellow-300 hover:text-yellow-200 font-medium"
            >
              Join Early Bird & share feedback
            </button>
          </span>
        </div>
      </div>

      <nav className="bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center">
                <Mail className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-xl font-bold text-foreground">MailFlow</span>
              <span className="hidden sm:inline-flex text-[10px] font-bold uppercase tracking-wide bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded-full">
                Beta
              </span>
            </Link>

            <div className="hidden md:flex items-center gap-8">
              <button
                onClick={() => scrollToSection("features")}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Features
              </button>
              <button
                onClick={() => scrollToSection("pricing")}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                Pricing
              </button>
              <button
                onClick={() => scrollToSection("how-it-works")}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                How It Works
              </button>
            </div>

            {!isAuthPage && (
              <div className="hidden md:flex items-center gap-4">
                <Button variant="ghost" asChild>
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild>
                  <Link to="/signup">Get Started Free</Link>
                </Button>
              </div>
            )}

            <button
              className="md:hidden p-2"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle menu"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

          {isOpen && (
            <div className="md:hidden py-4 border-t border-border">
              <div className="flex flex-col gap-4">
                <button
                  onClick={() => scrollToSection("features")}
                  className="text-muted-foreground hover:text-foreground transition-colors text-left"
                >
                  Features
                </button>
                <button
                  onClick={() => scrollToSection("pricing")}
                  className="text-muted-foreground hover:text-foreground transition-colors text-left"
                >
                  Pricing
                </button>
                <button
                  onClick={() => scrollToSection("how-it-works")}
                  className="text-muted-foreground hover:text-foreground transition-colors text-left"
                >
                  How It Works
                </button>
                {!isAuthPage && (
                  <div className="flex flex-col gap-2 pt-4 border-t border-border">
                    <Button variant="ghost" asChild>
                      <Link to="/login" onClick={() => setIsOpen(false)}>
                        Log in
                      </Link>
                    </Button>
                    <Button asChild>
                      <Link to="/signup" onClick={() => setIsOpen(false)}>
                        Get Started Free
                      </Link>
                    </Button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </nav>
    </div>
  );
};

export default Navbar;
