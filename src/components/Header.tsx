import { useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BrandLogo } from './BrandLogo';

export function Header() {
  const { lang, t, view, firebaseUser, isAdmin, navigate, openAuthModal } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (
    target: 'browse' | 'games' | 'software' | 'dashboard' | 'messages' | 'admin' | 'home',
    categoryId?: string
  ) => {
    setMobileMenuOpen(false);
    if ((target === 'dashboard' || target === 'messages') && !firebaseUser) {
      openAuthModal(target);
      return;
    }
    navigate(target, categoryId ? { categoryId } : undefined);
  };

  const handlePostClick = () => {
    setMobileMenuOpen(false);
    if (!firebaseUser) {
      openAuthModal('post-ad');
      return;
    }
    navigate('post-ad');
  };

  const linkClass = (active: boolean) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
      active
        ? 'text-emerald-800 border-emerald-700'
        : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-xs">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-600 via-teal-500 to-amber-500" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[70px] sm:h-[74px] flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigate('home')}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded-xl py-1 shrink-0"
          aria-label="SAB MILE GA Home"
        >
          <BrandLogo showUrdu={lang === 'ur'} size="header" />
        </button>

        {/* Zone 2: Concise Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-4 lg:gap-6" aria-label="Primary navigation">
          <button type="button" onClick={() => handleNavClick('browse')} className={linkClass(view === 'browse')}>
            {t('navBrowse')}
          </button>
          <button type="button" onClick={() => handleNavClick('games')} className={linkClass(view === 'games')}>
            {t('navGames')}
          </button>
          <button type="button" onClick={() => handleNavClick('software')} className={linkClass(view === 'software')}>
            {t('navSoftware')}
          </button>
          {firebaseUser ? (
            <button type="button" onClick={() => handleNavClick('dashboard')} className={linkClass(view === 'dashboard')}>
              {t('navDashboard')}
            </button>
          ) : (
            <button type="button" onClick={() => openAuthModal()} className={linkClass(false)}>
              {t('navSignIn')}
            </button>
          )}
          <button type="button" onClick={() => handleNavClick('messages')} className={linkClass(view === 'messages')}>
            {t('navMessages')}
          </button>
          {isAdmin && (
            <button
              type="button"
              data-no-ads="true"
              title="Admin Portal (Keyboard Shortcut: Alt + A)"
              onClick={(e) => {
                e.stopPropagation();
                handleNavClick('admin');
              }}
              className={linkClass(view === 'admin')}
            >
              {t('navAdmin')}
            </button>
          )}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePostClick}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-600 hover:from-emerald-800 hover:to-teal-700 text-white text-sm font-semibold shadow-sm shadow-emerald-900/15 transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Plus className="w-4 h-4" />
            <span>{t('postAd')}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2.5 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          <button
            type="button"
            onClick={() => handleNavClick('browse')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t('navBrowse')}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('games')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-800 hover:bg-emerald-50"
          >
            {t('navGames')}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('software')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-sky-800 hover:bg-sky-50"
          >
            {t('navSoftware')}
          </button>
          <button
            type="button"
            onClick={() => handleNavClick('browse', 'cars')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t('navCategories')}
          </button>
          {firebaseUser ? (
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t('navDashboard')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openAuthModal();
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-emerald-800 hover:bg-emerald-50"
            >
              {t('navSignIn')}
            </button>
          )}
          <button
            type="button"
            onClick={() => handleNavClick('messages')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t('navMessages')}
          </button>
          {isAdmin && (
            <button
              type="button"
              data-no-ads="true"
              title="Admin Portal (Keyboard Shortcut: Alt + A)"
              onClick={(e) => {
                e.stopPropagation();
                handleNavClick('admin');
              }}
              className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              {t('navAdmin')}
            </button>
          )}
        </div>
      )}
    </header>
  );
}
