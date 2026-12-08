import React, { useState } from 'react';
import { Menu, Moon, ShieldAlert, Sun, X } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { SOCIAL_CHANNELS } from '../../lib/seo';
import { BrandLogo } from '../common/BrandLogo';

interface SiteLayoutProps {
  children: React.ReactNode;
}

export function SiteLayout({ children }: SiteLayoutProps) {
  const { user, isAdmin, isConfigured, authBusy, authError, clearAuthError, signInWithGoogle } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handlePrimaryAction = async () => {
    if (user || !isConfigured) {
      navigate('/dashboard');
      return;
    }
    const signedUser = await signInWithGoogle();
    if (signedUser) {
      navigate('/dashboard');
    }
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm transition-colors duration-150 ${
      isActive
        ? 'font-medium text-ink underline underline-offset-8 decoration-2 decoration-ember'
        : 'text-muted hover:text-ink'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink transition-colors duration-200">
      <header className="sticky top-0 z-40 border-b border-muted/15 bg-canvas/95 backdrop-blur-md">
        <div className="flex h-16 w-full items-center justify-between gap-8 px-4 sm:px-8 lg:px-12 xl:px-16">
          <Link
            to="/"
            aria-label="Supercars.ng Home"
            className="shrink-0 whitespace-nowrap transition-opacity hover:opacity-90"
          >
            <BrandLogo variant="lockup" size="sm" />
          </Link>

          <nav className="hidden items-center gap-7 md:flex" aria-label="Primary navigation">
            <NavLink to="/cars" className={navLinkClass}>
              Marketplace
            </NavLink>
            <NavLink to="/dealers" className={navLinkClass}>
              Dealers
            </NavLink>
            <NavLink to="/discover" className={navLinkClass}>
              Discover
            </NavLink>
            <NavLink to="/journal" className={navLinkClass}>
              Journal
            </NavLink>
            <NavLink to="/sell" className={navLinkClass}>
              Sell
            </NavLink>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-sm border border-muted/25 bg-surface px-3 text-xs font-medium text-ink transition-colors hover:border-ember hover:text-ember whitespace-nowrap"
            >
              {isDark ? <Sun className="h-3.5 w-3.5 text-ember" /> : <Moon className="h-3.5 w-3.5 text-ember" />}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              disabled={authBusy}
              onClick={handlePrimaryAction}
              className="hidden h-10 shrink-0 items-center justify-center rounded-sm bg-cta-bg px-4 text-xs font-semibold tracking-wide text-cta-ink transition-colors hover:bg-ember hover:text-white disabled:opacity-60 md:inline-flex whitespace-nowrap"
            >
              {user ? 'Account' : authBusy ? 'Signing in...' : 'Sign in'}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-11 w-11 items-center justify-center rounded-sm border border-muted/25 text-ink md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-muted/15 bg-canvas px-4 py-5 md:hidden">
            <nav className="flex flex-col gap-3">
              <Link
                to="/cars"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm text-ink"
              >
                Marketplace
              </Link>
              <Link
                to="/dealers"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm text-ink"
              >
                Dealers
              </Link>
              <Link
                to="/discover"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm text-ink"
              >
                Discover
              </Link>
              <Link
                to="/journal"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm text-ink"
              >
                Journal
              </Link>
              <Link
                to="/sell"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm text-ink"
              >
                Sell
              </Link>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => {
                  setMobileMenuOpen(false);
                  void handlePrimaryAction();
                }}
                className="mt-2 h-11 w-full rounded-sm bg-cta-bg px-4 text-sm font-semibold text-cta-ink hover:bg-ember hover:text-white disabled:opacity-60"
              >
                {user ? 'Account' : authBusy ? 'Signing in...' : 'Sign in'}
              </button>
            </nav>
          </div>
        )}
      </header>

      {authError && (
        <div
          role="alert"
          className="border-b border-red-500/35 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-200"
        >
          <div className="flex w-full items-center justify-between gap-4 px-0 sm:px-4 lg:px-8 xl:px-12">
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
              {authError}
            </span>
            <button
              type="button"
              onClick={clearAuthError}
              className="shrink-0 font-medium underline underline-offset-4 hover:text-ink"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">{children}</main>

      <footer className="border-t border-muted/15 bg-canvas text-muted">
        <div className="w-full px-4 py-14 sm:px-8 lg:px-12 xl:px-16">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <Link to="/" aria-label="Supercars.ng Home" className="inline-flex">
                <BrandLogo variant="lockup" size="md" />
              </Link>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
                The art of exceptional automobiles. Nigeria’s curated automotive marketplace,
                marque discovery catalogue, and editorial journal open to verified dealers and collectors nationwide.
              </p>
              <p className="mt-4 text-xs text-muted/80">
                Direct buyer-to-seller connections. Verification records reflect completed checks only.
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                {SOCIAL_CHANNELS.map((social) => (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="me noopener noreferrer"
                    className="font-medium text-ink transition-colors hover:text-ember"
                  >
                    {social.name}
                  </a>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-mono text-xs font-medium text-ink">
                Marketplace
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/cars" className="hover:text-ember">
                    All Vehicles
                  </Link>
                </li>
                <li>
                  <Link to="/cars?category=Exotic" className="hover:text-ember">
                    Exotic
                  </Link>
                </li>
                <li>
                  <Link to="/cars?category=Luxury+SUVs" className="hover:text-ember">
                    Luxury SUVs
                  </Link>
                </li>
                <li>
                  <Link to="/cars?category=Performance" className="hover:text-ember">
                    Performance
                  </Link>
                </li>
                <li>
                  <Link to="/cars?category=Executive" className="hover:text-ember">
                    Executive
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-xs font-medium text-ink">
                Discovery &amp; Journal
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/discover" className="hover:text-ember">
                    Manufacturer Directory
                  </Link>
                </li>
                <li>
                  <Link to="/journal" className="hover:text-ember">
                    Automotive Journal
                  </Link>
                </li>
                <li>
                  <Link to="/dealers" className="hover:text-ember">
                    Verified Dealerships
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="hover:text-ember">
                    About Supercars.ng
                  </Link>
                </li>
                <li>
                  <Link to="/about#brand-kit" className="hover:text-ember">
                    Official Logo &amp; Brand Kit
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-ember">
                    Contact &amp; Concierge
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h4 className="font-mono text-xs font-medium text-ink">
                Portals
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link to="/sell" className="hover:text-ember">
                    Submit a Vehicle
                  </Link>
                </li>
                <li>
                  <Link to="/dashboard" className="hover:text-ember">
                    Customer Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/dealer/dashboard" className="hover:text-ember">
                    Dealer Portal
                  </Link>
                </li>
                {isAdmin && (
                  <li>
                    <Link to="/admin" className="text-ember hover:underline">
                      Administration
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-muted/15 pt-6 text-xs text-muted/80 sm:flex-row sm:items-center">
            <p>© 2026 Supercars.ng. All rights reserved.</p>
            <p>Nationwide Nigeria · All 36 States &amp; FCT</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
