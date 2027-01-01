import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { AppProvider, useApp } from './contexts/AppContext';
import { AdDetailView } from './components/AdDetailView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { AdsterraManager, GlobalOneTimeSponsorPopup } from './components/AdsterraManager';
import { GoogleAnalyticsManager } from './components/GoogleAnalyticsManager';
import { AuthModal } from './components/AuthModal';
import { BrowseView } from './components/BrowseView';
import { DownloadsHubView } from './components/DownloadsHubView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer, StaticInfoView } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { MessagesView } from './components/MessagesView';
import { NewsAlertsView } from './components/NewsAlertsView';
import { PostAdView } from './components/PostAdView';
import { PropertyRateChatbot } from './components/PropertyRateChatbot';
import { UserDashboardView } from './components/UserDashboardView';

function ToastShelf() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-28 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-xs font-medium shadow-lg ${
            toast.tone === 'success'
              ? 'bg-emerald-900 border-emerald-800 text-white'
              : toast.tone === 'error'
              ? 'bg-rose-900 border-rose-800 text-white'
              : 'bg-slate-900 border-slate-800 text-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {toast.tone === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />}
            {toast.tone === 'error' && <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />}
            {toast.tone === 'info' && <Info className="w-4 h-4 shrink-0 text-slate-300" />}
            <span className="truncate">{toast.message}</span>
          </div>
          <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss notification">
            <X className="w-4 h-4 opacity-75 hover:opacity-100" />
          </button>
        </div>
      ))}
    </div>
  );
}

function MarketplaceShell() {
  const { view } = useApp();

  if (view === 'property-bot') {
    return (
      <div className="min-h-[100dvh] bg-slate-50 text-slate-900">
        <AdsterraManager />
        <GoogleAnalyticsManager />
        <PropertyRateChatbot mode="fullscreen" />
        <ToastShelf />
      </div>
    );
  }

  if (view === 'alerts') {
    return (
      <div className="min-h-[100dvh] bg-slate-50 text-slate-900">
        <GoogleAnalyticsManager />
        <NewsAlertsView />
        <ToastShelf />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <AdsterraManager />
      <GlobalOneTimeSponsorPopup />
      <GoogleAnalyticsManager />
      <Header />
      <main className="flex-1">
        {view === 'home' && <HomeView />}
        {view === 'browse' && <BrowseView />}
        {view === 'ad-detail' && <AdDetailView />}
        {view === 'post-ad' && <PostAdView isEditing={false} />}
        {view === 'edit-ad' && <PostAdView isEditing={true} />}
        {view === 'dashboard' && <UserDashboardView />}
        {view === 'messages' && <MessagesView />}
        {view === 'admin' && <AdminDashboardView />}
        {view === 'games' && <DownloadsHubView type="game" />}
        {view === 'software' && <DownloadsHubView type="software" />}
        {view === 'movies' && <DownloadsHubView type="movie" />}
        {(view === 'about' || view === 'contact' || view === 'privacy' || view === 'terms') && (
          <StaticInfoView page={view} />
        )}
      </main>
      <Footer />
      <AuthModal />
      <PropertyRateChatbot />
      <ToastShelf />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <MarketplaceShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
