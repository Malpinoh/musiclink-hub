import { useState, useEffect, lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AuthProvider } from "@/contexts/AuthContext";
import { Analytics } from "@vercel/analytics/react";
import LoadingScreen from "@/components/LoadingScreen";
import Index from "./pages/Index";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import OfflineBanner from "./components/OfflineBanner";
import AdminRoute from "@/components/admin/AdminRoute";
import GlobalErrorNotice, { RouteErrorBoundary } from "@/components/GlobalErrorNotice";
import { TikTokBusinessPixel } from "@/components/RetargetingPixels";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import LegalPages from "./pages/LegalPages";
import { useConsent } from "@/lib/consent";

// Lazy-loaded routes for code splitting
const PlatformGuide = lazy(() => import("./pages/PlatformGuide"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Activity = lazy(() => import("./pages/Activity"));
const CreateFanlink = lazy(() => import("./pages/CreateFanlink"));
const CreatePreSave = lazy(() => import("./pages/CreatePreSave"));
const EditFanlink = lazy(() => import("./pages/EditFanlink"));
const EditPreSave = lazy(() => import("./pages/EditPreSave"));
const FanlinkAnalytics = lazy(() => import("./pages/FanlinkAnalytics"));
const PreSaveAnalytics = lazy(() => import("./pages/PreSaveAnalytics"));
const FanlinkPage = lazy(() => import("./pages/FanlinkPage"));
const PreSavePage = lazy(() => import("./pages/PreSavePage"));
const PreSaveCampaignRoute = lazy(() => import("./pages/PreSaveCampaignRoute"));
const SpotifyCallback = lazy(() => import("./pages/SpotifyCallback"));
const DemoPage = lazy(() => import("./pages/DemoPage"));
const ArtistBioPage = lazy(() => import("./pages/ArtistBioPage"));
const EditArtistBio = lazy(() => import("./pages/EditArtistBio"));
const ListenPage = lazy(() => import("./pages/ListenPage"));
const CampaignDashboard = lazy(() => import("./pages/CampaignDashboard"));
const CreateCampaign = lazy(() => import("./pages/CreateCampaign"));
const CampaignList = lazy(() => import("./pages/CampaignList"));
const CampaignPage = lazy(() => import("./pages/CampaignPage"));
const RevenueDashboard = lazy(() => import("./pages/RevenueDashboard"));
const AdminApiLogs = lazy(() => import("./pages/AdminApiLogs"));
const AdminMonetizationOverview = lazy(() => import("./pages/admin/AdminMonetizationOverview"));
const AdminApplications = lazy(() => import("./pages/admin/AdminApplications"));
const AdminZones = lazy(() => import("./pages/admin/AdminZones"));
const AdminImports = lazy(() => import("./pages/admin/AdminImports"));
const AdminImportDetail = lazy(() => import("./pages/admin/AdminImportDetail"));
const AdminNotifications = lazy(() => import("./pages/admin/AdminNotifications"));
const NotificationSettings = lazy(() => import("./pages/NotificationSettings"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ConsentAwareAnalytics() {
  const consent = useConsent();
  return consent?.analytics ? <Analytics /> : null;
}

const RouteFallback = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
  </div>
);

const App = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [publicRedirectReady,setPublicRedirectReady] = useState(false);
  useEffect(()=>{const ready=()=>setPublicRedirectReady(true);window.addEventListener("mdistro:public-redirect-ready",ready);return ()=>window.removeEventListener("mdistro:public-redirect-ready",ready);},[]);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          {!publicRedirectReady && <AnimatePresence mode="wait">
            {isLoading && <LoadingScreen key="loading" />}
          </AnimatePresence>}
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <TikTokBusinessPixel />
            <CookieConsentBanner />
            <OfflineBanner />
            <GlobalErrorNotice />
            <RouteErrorBoundary>
              <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/guide" element={<PlatformGuide />} />
                <Route path="/privacy" element={<LegalPages />} />
                <Route path="/terms" element={<LegalPages />} />
                <Route path="/cookies" element={<LegalPages />} />
                <Route path="/about" element={<LegalPages />} />
                <Route path="/contact" element={<LegalPages />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/activity" element={<Activity />} />
                <Route path="/create" element={<CreateFanlink />} />
                <Route path="/edit/fanlink/:id" element={<EditFanlink />} />
                <Route path="/edit/presave/:id" element={<EditPreSave />} />
                <Route path="/analytics/fanlink/:id" element={<FanlinkAnalytics />} />
                <Route path="/analytics/presave/:id" element={<PreSaveAnalytics />} />
                <Route path="/presave/create" element={<CreatePreSave />} />
                <Route path="/login" element={<Login />} />
                <Route path="/demo" element={<DemoPage />} />
                <Route path="/presave/:artist/:slug" element={<PreSavePage />} />
                <Route path="/pre/:slug" element={<PreSaveCampaignRoute />} />
                <Route path="/listen/:slug" element={<ListenPage />} />
                <Route path="/artist/campaigns" element={<CampaignDashboard />} />
                <Route path="/artist/campaigns/create" element={<CreateCampaign />} />
                <Route path="/artist/campaigns/list" element={<CampaignList />} />
                <Route path="/artist/campaigns/view/:id" element={<CampaignPage />} />
                <Route path="/artist/revenue" element={<RevenueDashboard />} />
                <Route path="/settings/notifications" element={<NotificationSettings />} />
                <Route path="/admin/api-logs" element={<AdminRoute><AdminApiLogs /></AdminRoute>} />
                <Route path="/admin/monetization" element={<AdminRoute><AdminMonetizationOverview /></AdminRoute>} />
                <Route path="/admin/monetization/applications" element={<AdminRoute><AdminApplications /></AdminRoute>} />
                <Route path="/admin/monetization/zones" element={<AdminRoute><AdminZones /></AdminRoute>} />
                <Route path="/admin/monetization/imports" element={<AdminRoute><AdminImports /></AdminRoute>} />
                <Route path="/admin/monetization/notifications" element={<AdminRoute><AdminNotifications /></AdminRoute>} />
                <Route path="/admin/monetization/imports/:id" element={<AdminRoute><AdminImportDetail /></AdminRoute>} />
                <Route path="/callback/spotify" element={<SpotifyCallback />} />
                <Route path="/artist/:username" element={<ArtistBioPage />} />
                <Route path="/artist-bio/edit" element={<EditArtistBio />} />
                <Route path="/release/:key" element={<FanlinkPage />} />
                <Route path="/track/:key" element={<FanlinkPage />} />
                <Route path="/:artist/:song" element={<FanlinkPage />} />
                <Route path="/link/:id" element={<FanlinkPage />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              </Suspense>
            </RouteErrorBoundary>
          </BrowserRouter>
          <ConsentAwareAnalytics />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
