import { useLayoutEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { SiteLayout } from './components/layout/SiteLayout';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AboutPage, ContactPage } from './pages/AboutContactPages';
import { AdminPage } from './pages/AdminPage';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage';
import { DealerDetailPage } from './pages/DealerDetailPage';
import { DealerPortalPage } from './pages/DealerPortalPage';
import { DealersPage } from './pages/DealersPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { HomePage } from './pages/HomePage';
import { JournalPage } from './pages/JournalPage';
import { MarketplacePage } from './pages/MarketplacePage';
import { SellPage } from './pages/SellPage';
import { VehicleDetailPage } from './pages/VehicleDetailPage';

function ScrollManager() {
  const { pathname, search, hash } = useLocation();

  useLayoutEffect(() => {
    if (hash) {
      const targetId = hash.slice(1);
      const timer = window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
      return () => window.clearTimeout(timer);
    }

    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search, hash]);

  return null;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <ScrollManager />
            <SiteLayout>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/cars" element={<MarketplacePage />} />
                <Route path="/cars/:slug" element={<VehicleDetailPage />} />
                <Route path="/dealers" element={<DealersPage />} />
                <Route path="/dealers/:slug" element={<DealerDetailPage />} />
                <Route path="/discover" element={<DiscoverPage />} />
                <Route path="/discover/:make" element={<DiscoverPage />} />
                <Route path="/discover/:make/:model" element={<DiscoverPage />} />
                <Route path="/journal" element={<JournalPage />} />
                <Route path="/journal/:slug" element={<JournalPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/sell" element={<SellPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/dashboard" element={<CustomerDashboardPage />} />
                <Route path="/dealer/dashboard" element={<DealerPortalPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="*" element={<HomePage />} />
              </Routes>
            </SiteLayout>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
