import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Menu, X, LogOut, BarChart3, User, Wallet, Shield, Bell, Activity as ActivityIcon } from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { toast } from "sonner";
import logo from "@/assets/logo.png";
import NotificationBell from "@/components/notifications/NotificationBell";

const Header = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border/50" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      <nav className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <img src={logo} alt="MDistro Link" className="w-8 h-8 rounded-lg" />
          <span className="font-display font-bold text-xl">
            MDistro<span className="text-primary">Link</span>
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors">
            Home
          </Link>
          <Link to="/guide" className="text-muted-foreground hover:text-foreground transition-colors">
            Guide
          </Link>
          {user && (
            <>
              <Link to="/dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
                Dashboard
              </Link>
              <Link to="/activity" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                <ActivityIcon className="w-4 h-4" />
                Activity
              </Link>
              <Link to="/artist/campaigns" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                <BarChart3 className="w-4 h-4" />
                Campaigns
              </Link>
              <Link to="/artist-bio/edit" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                <User className="w-4 h-4" />
                Artist Bio
              </Link>
              <Link to="/artist/revenue" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                <Wallet className="w-4 h-4" />
                Earnings
              </Link>
              {isAdmin && (
                <Link to="/admin/monetization" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1">
                  <Shield className="w-4 h-4" />
                  Admin
                </Link>
              )}


            </>
          )}
        </div>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <>
              <NotificationBell />
              <Button variant="hero" asChild>
                <Link to="/create">Create Fanlink</Link>
              </Button>
              <Button variant="ghost" size="icon" onClick={handleSignOut}>
                <LogOut className="w-5 h-5" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild>
                <Link to="/login">Sign In</Link>
              </Button>
              <Button variant="hero" asChild>
                <Link to="/login">Get Started</Link>
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          className="md:hidden p-2 hover:bg-secondary rounded-lg transition-colors"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </nav>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden bg-background/95 backdrop-blur-xl border-b border-border"
          >
            <div className="container mx-auto px-4 py-4 flex flex-col gap-4">
              <Link 
                to="/" 
                className="py-2 text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Home
              </Link>
              <Link
                to="/guide"
                className="py-2 text-muted-foreground hover:text-foreground transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                Platform Guide
              </Link>
              {user && (
                <>
                  <Link 
                    to="/dashboard" 
                    className="py-2 text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Dashboard
                  </Link>
                  <Link
                    to="/activity"
                    className="py-2 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <ActivityIcon className="w-4 h-4" />
                    Activity
                  </Link>
                  <Link 
                    to="/artist/campaigns" 
                    className="py-2 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <BarChart3 className="w-4 h-4" />
                    Campaigns
                  </Link>
                  <Link 
                    to="/artist-bio/edit" 
                    className="py-2 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <User className="w-4 h-4" />
                    Artist Bio
                  </Link>
                  <Link
                    to="/settings/notifications"
                    className="py-2 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Bell className="w-4 h-4" />
                    Notifications
                  </Link>
                  <Link
                    to="/artist/revenue"
                    className="py-2 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Wallet className="w-4 h-4" />
                    Earnings
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin/monetization"
                      className="py-2 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Shield className="w-4 h-4" />
                      Admin
                    </Link>
                  )}
                </>
              )}
              <div className="flex flex-col gap-2 pt-4 border-t border-border">
                {user ? (
                  <>
                    <Button variant="hero" asChild onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/create">Create Fanlink</Link>
                    </Button>
                    <Button variant="ghost" onClick={() => { handleSignOut(); setMobileMenuOpen(false); }}>
                      <LogOut className="w-5 h-5 mr-2" />
                      Sign Out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="ghost" asChild onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/login">Sign In</Link>
                    </Button>
                    <Button variant="hero" asChild onClick={() => setMobileMenuOpen(false)}>
                      <Link to="/login">Get Started</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;
