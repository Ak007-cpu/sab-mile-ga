import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  X,
  Send,
  RotateCcw,
  MapPin,
  ArrowUpRight,
  AlertCircle,
  Sparkles,
  Home,
  Lock,
  ExternalLink,
  Download,
  Smartphone,
  ArrowLeft,
  Globe,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  AdsterraBanner320x50,
  PropertyBotOneTimeSponsorPopup,
  isValidAdsterraHttpsUrl,
} from './AdsterraManager';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const BOT_AD_UNLOCKED_KEY = 'smg_property_bot_ad_unlocked';

function readInitialAdUnlocked(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(BOT_AD_UNLOCKED_KEY) === '1';
  } catch {
    return false;
  }
}

function isNoAdsQuery(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('noads') === '1';
}

interface RelatedPropertyListing {
  id: string;
  title: string;
  price: number;
  city: string;
  area: string;
  categoryId: 'property-sale' | 'property-rent';
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  relatedListings?: RelatedPropertyListing[];
}

const QUICK_PROMPTS_EN = [
  'Scheme 33 120 sq yd plot rate',
  'Gulshan-e-Iqbal 2-bed flat price',
  'DHA Lahore 5 marla house rate',
  '1200 sq ft kitne gaz aur marla?',
];

const QUICK_PROMPTS_UR = [
  'اسکیم 33 میں 120 گز پلاٹ کا ریٹ؟',
  'گلشن اقبال میں 2 بیڈ فلیٹ کی قیمت',
  'ڈی ایچ اے لاہور 5 مرلہ گھر کا ریٹ',
  '1200 اسکوائر فٹ کتنے گز ہیں؟',
];

function RobotMascot({ className = 'w-10 h-10', animateEyes = false }: { className?: string; animateEyes?: boolean }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Antenna */}
      <line x1="40" y1="9" x2="40" y2="21" stroke="#A7F3D0" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="40" cy="8" r="5" fill="#FBBF24" />
      <circle cx="40" cy="8" r="2.2" fill="#FEF3C7" />

      {/* Ears */}
      <rect x="7" y="34" width="9" height="18" rx="4.5" fill="#059669" stroke="#D1FAE5" strokeWidth="2" />
      <rect x="64" y="34" width="9" height="18" rx="4.5" fill="#059669" stroke="#D1FAE5" strokeWidth="2" />

      {/* Head */}
      <rect
        x="14"
        y="21"
        width="52"
        height="43"
        rx="16"
        fill="#FFFFFF"
        stroke="#A7F3D0"
        strokeWidth="3"
      />

      {/* Forehead roof emblem */}
      <path
        d="M33 29.5L40 24.5L47 29.5"
        stroke="#047857"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Visor screen */}
      <rect x="21" y="33" width="38" height="22" rx="9" fill="#064E3B" />

      {/* Gloss highlight on visor */}
      <path
        d="M27 37.5H39"
        stroke="#34D399"
        strokeOpacity="0.4"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Eyes */}
      <circle
        cx="32"
        cy="43.5"
        r="4.2"
        fill="#5EEAD4"
        className={animateEyes ? 'animate-pulse' : ''}
      />
      <circle
        cx="48"
        cy="43.5"
        r="4.2"
        fill="#5EEAD4"
        className={animateEyes ? 'animate-pulse' : ''}
      />
      <circle cx="33.4" cy="42.1" r="1.4" fill="#FFFFFF" />
      <circle cx="49.4" cy="42.1" r="1.4" fill="#FFFFFF" />

      {/* Friendly smile */}
      <path
        d="M34.5 49.5C36.4 51.7 43.6 51.7 45.5 49.5"
        stroke="#FCD34D"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Shoulders / collar */}
      <path
        d="M24 68C26.5 64 32 63 40 63C48 63 53.5 64 56 68"
        stroke="#10B981"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="40" cy="68" r="2.5" fill="#FBBF24" />
    </svg>
  );
}

function formatPkrShort(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return 'Price on request';
  if (price >= 10_000_000) {
    return `PKR ${(price / 10_000_000).toFixed(2).replace(/\.00$/, '')} Crore`;
  }
  if (price >= 100_000) {
    return `PKR ${(price / 100_000).toFixed(2).replace(/\.00$/, '')} Lakh`;
  }
  return `PKR ${Math.round(price).toLocaleString('en-US')}`;
}

function renderBoldSegments(line: string, keyPrefix: string): ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

function SafeMessageBody({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed break-words">
      {lines.map((rawLine, idx) => {
        const trimmed = rawLine.trim();
        if (!trimmed) return <div key={`sp-${idx}`} className="h-1" />;
        const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={`li-${idx}`} className="flex items-start gap-2 pl-0.5">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
              <span className="flex-1">{renderBoldSegments(bulletMatch[1], `li-${idx}`)}</span>
            </div>
          );
        }
        return <p key={`p-${idx}`}>{renderBoldSegments(trimmed, `p-${idx}`)}</p>;
      })}
    </div>
  );
}

function createWelcomeMessage(language: 'en' | 'ur'): ChatMessage {
  return {
    id: 'welcome',
    role: 'assistant',
    text:
      language === 'ur'
        ? 'السلام علیکم! میں SAB MILE GA کا پراپرٹی ایجنٹ ہوں۔ آپ پاکستان کے کسی بھی علاقے (مثلاً اسکیم 33، گلشن، جوہر، ڈی ایچ اے، بحریہ ٹاؤن، لاہور یا اسلام آباد) کے پلاٹ، گھر، فلیٹ، کرایہ یا اسکوائر فٹ / گز / مرلہ کے بارے میں پوچھ سکتے ہیں۔'
        : 'Assalam-o-Alaikum! Main SAB MILE GA ka Property Agent hoon. Scheme 33, Gulshan, Johar, DHA, Bahria Town, Lahore ya Islamabad mein kisi bhi plot, ghar, flat, kiraye ya sq ft / gaz / marla ka rate poochhein!',
  };
}

export function PropertyRateChatbot({ mode = 'widget' }: { mode?: 'widget' | 'fullscreen' }) {
  const isFullScreen = mode === 'fullscreen';
  const { view, lang, setLang, navigate, siteSettings } = useApp();
  const [isOpen, setIsOpen] = useState(isFullScreen);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [createWelcomeMessage(lang)]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [adUnlocked, setAdUnlocked] = useState<boolean>(() => readInitialAdUnlocked());
  const [pendingQuestion, setPendingQuestion] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastFailedText, setLastFailedText] = useState<string | null>(null);
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandaloneInstalled, setIsStandaloneInstalled] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const unlockTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].id === 'welcome') {
        return [createWelcomeMessage(lang)];
      }
      return prev;
    });
  }, [lang]);

  useEffect(() => {
    if (!isFullScreen && !isOpen) return;
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isUnlocking, pendingQuestion, isOpen, isFullScreen]);

  useEffect(() => {
    if (!isFullScreen && !isOpen) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);
    return () => window.clearTimeout(timer);
  }, [isOpen, isFullScreen]);

  useEffect(() => {
    if (!isFullScreen || typeof window === 'undefined') return;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);
    setIsStandaloneInstalled(standalone);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/property-bot-sw.js', { scope: '/property-bot' })
        .catch(() => {});
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setIsStandaloneInstalled(true);
      setDeferredInstallPrompt(null);
      setShowInstallHelp(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, [isFullScreen]);

  useEffect(() => {
    return () => {
      if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    };
  }, []);

  if (!isFullScreen && (view === 'admin' || view === 'property-bot')) return null;

  async function handleInstallClick() {
    if (deferredInstallPrompt) {
      try {
        await deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice.outcome === 'accepted') {
          setIsStandaloneInstalled(true);
        }
        setDeferredInstallPrompt(null);
        return;
      } catch {
        // fall through to manual install help sheet
      }
    }
    setShowInstallHelp(true);
  }

  const isUrdu = lang === 'ur';
  const quickPrompts = isUrdu ? QUICK_PROMPTS_UR : QUICK_PROMPTS_EN;
  const smartlinkUrl =
    !isNoAdsQuery() &&
    siteSettings.adsterraEnabled !== false &&
    siteSettings.adsterraSmartlinkEnabled !== false
      ? isValidAdsterraHttpsUrl(siteSettings.adsterraSmartlinkUrl)
      : null;
  const requiresAdUnlock = Boolean(smartlinkUrl && !adUnlocked);

  function markAdUnlocked() {
    setAdUnlocked(true);
    try {
      window.sessionStorage.setItem(BOT_AD_UNLOCKED_KEY, '1');
    } catch {
      // ignore storage restrictions
    }
  }

  async function fetchReplyForHistory(historyMessages: ChatMessage[], latestText: string) {
    setIsLoading(true);
    try {
      const resp = await fetch('/api/property-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyMessages.slice(-10).map((m) => ({
            role: m.role,
            text: m.role === 'assistant' ? m.text.slice(0, 1500) : m.text.slice(0, 1000),
          })),
        }),
      });

      const payload = (await resp.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        relatedListings?: RelatedPropertyListing[];
      };

      if (!resp.ok || !payload.reply) {
        setErrorMsg(
          payload.error ||
            (isUrdu
              ? 'اس وقت جواب موصول نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔'
              : 'Abhi jawab nahi mil saka. Please dobara koshish karein.')
        );
        setLastFailedText(latestText);
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: payload.reply,
        relatedListings: Array.isArray(payload.relatedListings) ? payload.relatedListings : [],
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setErrorMsg(
        isUrdu
          ? 'انٹرنیٹ یا سرور سے رابطہ نہیں ہو سکا۔ براہ کرم دوبارہ کوشش کریں۔'
          : 'Server se rabta nahi ho saka. Internet check kar ke dobara try karein.'
      );
      setLastFailedText(latestText);
    } finally {
      setIsLoading(false);
    }
  }

  async function sendQuestion(rawQuestion: string, skipAppend = false) {
    const trimmed = rawQuestion.trim();
    if (!trimmed || isLoading || isUnlocking) return;

    setErrorMsg(null);
    setLastFailedText(null);
    if (!skipAppend) setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const baseHistory = messages.filter((m) => m.id !== 'welcome');
    const nextHistory = skipAppend ? baseHistory : [...baseHistory, userMsg];

    if (!skipAppend) {
      setMessages((prev) => [...prev, userMsg]);
    }

    if (requiresAdUnlock) {
      setPendingQuestion(trimmed);
      return;
    }

    await fetchReplyForHistory(nextHistory, trimmed);
  }

  function handleAdUnlockClick() {
    const lockedQuestion = pendingQuestion;
    markAdUnlocked();
    if (!lockedQuestion) return;
    setPendingQuestion(null);
    setIsUnlocking(true);
    if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    unlockTimerRef.current = window.setTimeout(() => {
      setIsUnlocking(false);
      const historyForPending = messages.filter((m) => m.id !== 'welcome');
      const hasLatest =
        historyForPending.length > 0 &&
        historyForPending[historyForPending.length - 1].role === 'user' &&
        historyForPending[historyForPending.length - 1].text === lockedQuestion;
      const finalHistory = hasLatest
        ? historyForPending
        : [...historyForPending, { id: `u-${Date.now()}`, role: 'user' as const, text: lockedQuestion }];
      void fetchReplyForHistory(finalHistory, lockedQuestion);
    }, 1500);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void sendQuestion(input);
  }

  function handleReset() {
    if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    setMessages([createWelcomeMessage(lang)]);
    setPendingQuestion(null);
    setIsUnlocking(false);
    setErrorMsg(null);
    setLastFailedText(null);
    setInput('');
  }

  function handleOpenListing(adId: string) {
    navigate('ad-detail', { adId });
    if (window.innerWidth < 640) {
      setIsOpen(false);
    }
  }

  return (
    <>
      <PropertyBotOneTimeSponsorPopup
        active={isFullScreen || isOpen}
        onOfferClick={handleAdUnlockClick}
      />

      {showInstallHelp && isFullScreen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Install Property Rate Bot App"
          onClick={() => setShowInstallHelp(false)}
        >
          <div
            className="w-full max-w-sm rounded-3xl bg-white border border-slate-200 p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/property-bot-192.png"
                  alt="Property Agent"
                  className="h-12 w-12 rounded-2xl border border-emerald-100 shadow-sm bg-white object-contain p-0.5"
                />
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Install Property Agent</h3>
                  <p className="text-xs text-slate-500">Add to your phone home screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowInstallHelp(false)}
                aria-label="Close install instructions"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-700">
              <p>
                <strong>Android (Chrome):</strong> Tap the <strong>3 dots menu (⋮)</strong> in the top
                right corner → select <strong>&ldquo;Install app&rdquo;</strong> or{' '}
                <strong>&ldquo;Add to Home screen&rdquo;</strong>.
              </p>
              <p>
                <strong>iPhone (Safari):</strong> Tap the <strong>Share</strong> icon → select{' '}
                <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInstallHelp(false)}
              className="mt-4 w-full rounded-xl bg-emerald-800 hover:bg-emerald-900 py-2.5 text-xs font-bold text-white transition"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      <div
        className={
          isFullScreen
            ? 'h-[100dvh] w-full flex flex-col bg-slate-50 overflow-hidden'
            : 'fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end'
        }
      >
      {(isFullScreen || isOpen) && (
        <section
          aria-label="Property Rate Robot"
          className={
            isFullScreen
              ? 'flex-1 w-full max-w-2xl mx-auto flex flex-col overflow-hidden bg-white sm:my-0 sm:border-x sm:border-slate-200 sm:shadow-xl'
              : 'mb-3 flex h-[610px] max-h-[calc(100vh-6rem)] w-[calc(100vw-2rem)] sm:w-[440px] flex-col overflow-hidden rounded-3xl border border-emerald-700/25 bg-white shadow-[0_24px_60px_-15px_rgba(6,78,59,0.45)]'
          }
        >
          {/* Robot Header */}
          <header className="relative flex items-center justify-between gap-2 bg-gradient-to-br from-emerald-950 via-emerald-900 to-teal-800 px-3.5 sm:px-4 py-3.5 text-white overflow-hidden shrink-0">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-400/15 blur-xl" />
            <div className="relative flex items-center gap-2.5 sm:gap-3 min-w-0">
              {isFullScreen && (
                <button
                  type="button"
                  onClick={() => navigate('home')}
                  title="Back to SAB MILE GA"
                  aria-label="Back to marketplace"
                  className="rounded-xl p-1.5 text-emerald-100 hover:bg-white/15 hover:text-white transition shrink-0"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
              )}
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-800/80 border border-emerald-300/30 shadow-inner">
                <RobotMascot className="h-10 w-10" animateEyes={isLoading} />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 border-2 border-emerald-950" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-[15px] font-bold tracking-tight">
                    {isUrdu ? 'پراپرٹی ایجنٹ' : 'Property Agent'}
                  </h2>
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                </div>
                <p className="truncate text-[11px] text-emerald-100/90 mt-0.5">
                  {isUrdu ? 'پلاٹ • گھر • فلیٹ • کرایہ گائیڈ' : 'Plots • Houses • Flats • Rent Guide'}
                </p>
              </div>
            </div>
            <div className="relative flex items-center gap-1 shrink-0">
              {isFullScreen && !isStandaloneInstalled && (
                <button
                  type="button"
                  onClick={() => void handleInstallClick()}
                  className="inline-flex items-center gap-1 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1.5 text-[11px] font-extrabold transition shadow-sm"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span className="hidden xs:inline">Install</span>
                </button>
              )}
              {isFullScreen && (
                <button
                  type="button"
                  onClick={() => setLang(isUrdu ? 'en' : 'ur')}
                  title="Switch language"
                  aria-label="Switch language"
                  className="inline-flex items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-white/15 hover:text-white transition"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>{isUrdu ? 'EN' : 'اردو'}</span>
                </button>
              )}
              {!isFullScreen && (
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    navigate('property-bot');
                  }}
                  title="Open full-screen app"
                  aria-label="Open Property Bot as full-screen app"
                  className="rounded-xl p-2 text-emerald-100 hover:bg-white/15 hover:text-white transition"
                >
                  <Smartphone className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                title={isUrdu ? 'نئی چیٹ شروع کریں' : 'New chat'}
                aria-label="Start new conversation"
                className="rounded-xl p-2 text-emerald-100 hover:bg-white/15 hover:text-white transition"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              {!isFullScreen && (
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close property rate robot"
                  className="rounded-xl p-2 text-emerald-100 hover:bg-white/15 hover:text-white transition"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </header>

          {/* Messages */}
          <div
            className="flex-1 overflow-y-auto bg-gradient-to-b from-slate-50 to-emerald-50/30 px-4 py-4 space-y-3.5"
            dir={isUrdu ? 'rtl' : 'ltr'}
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`flex items-end gap-2 max-w-[92%] ${
                    msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  {msg.role === 'assistant' && (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-900 border border-emerald-200 shadow-sm mb-0.5">
                      <RobotMascot className="h-7 w-7" />
                    </div>
                  )}
                  <div
                    className={`rounded-2xl px-4 py-3 shadow-sm ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-emerald-700 to-emerald-800 text-white rounded-br-sm'
                        : 'bg-white text-slate-800 border border-emerald-100 rounded-bl-sm'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                        {msg.text}
                      </p>
                    ) : (
                      <SafeMessageBody text={msg.text} />
                    )}
                  </div>
                </div>

                {msg.role === 'assistant' && msg.relatedListings && msg.relatedListings.length > 0 && (
                  <div className="mt-2.5 ml-10 w-[calc(100%-2.5rem)] space-y-1.5" dir="ltr">
                    <div className="flex items-center gap-1.5 px-1 text-[10.5px] font-bold uppercase tracking-wider text-emerald-800">
                      <Home className="h-3 w-3" />
                      <span>Live on SAB MILE GA</span>
                    </div>
                    {msg.relatedListings.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleOpenListing(item.id)}
                        className="w-full flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 px-3.5 py-2.5 text-left shadow-sm transition"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">{item.title}</p>
                          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-600 truncate">
                            <MapPin className="h-3 w-3 shrink-0 text-emerald-700" />
                            <span className="truncate">
                              {[item.area, item.city].filter(Boolean).join(', ') || 'Pakistan'}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="font-bold text-emerald-800 shrink-0">
                              {formatPkrShort(item.price)}
                            </span>
                          </div>
                        </div>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-700" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {messages.length === 1 && !isLoading && (
              <div className="pt-1 pl-10">
                <p className="mb-2 text-[11.5px] font-semibold text-slate-500">
                  {isUrdu ? 'یہ سوال پوچھ کر دیکھیں:' : 'Try asking:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickPrompts.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void sendQuestion(prompt)}
                      className="rounded-xl border border-emerald-200 bg-white px-3 py-2 text-[12px] font-medium text-emerald-950 shadow-sm hover:bg-emerald-700 hover:text-white hover:border-emerald-700 transition text-left"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {pendingQuestion && smartlinkUrl && !adUnlocked && (
              <div className="flex items-end gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-900 border border-emerald-200 shadow-sm mb-0.5">
                  <RobotMascot className="h-7 w-7" />
                </div>
                <div className="w-full max-w-[90%] rounded-2xl rounded-bl-sm border border-amber-300 bg-gradient-to-br from-amber-50 via-white to-orange-50 p-4 shadow-md">
                  <div className="flex items-center gap-2 text-amber-800">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 border border-amber-300">
                      <Lock className="h-3.5 w-3.5" />
                    </div>
                    <p className="text-xs font-extrabold">
                      {isUrdu ? 'جواب دیکھنے کے لیے اسپانسرڈ آفر کھولیں' : 'View Sponsored Offer to Unlock Answer'}
                    </p>
                  </div>
                  <p className="mt-2 text-[12px] leading-relaxed text-slate-600">
                    {isUrdu
                      ? 'آپ کا سوال تیار ہے! نیچے دیے گئے بٹن سے ایک بار اسپانسرڈ لنک دیکھیں — جواب فوراً یہاں آ جائے گا۔'
                      : 'Aapka sawal ready hai! Neeche button se 1 dafa Sponsored Offer dekhein — is ke foran baad aapka jawab yahan aa jayega.'}
                  </p>
                  <a
                    href={smartlinkUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    onClick={handleAdUnlockClick}
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm transition"
                  >
                    <span>{isUrdu ? 'آفر دیکھیں اور جواب کھولیں' : 'Watch / View Ad & Unlock Answer'}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}

            {(isLoading || isUnlocking) && (
              <div className="flex items-end gap-2">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-900 border border-emerald-200 shadow-sm">
                  <RobotMascot className="h-7 w-7" animateEyes />
                </div>
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-emerald-100 bg-white px-4 py-3 shadow-sm">
                  <div className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:-0.2s]" />
                    <span className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:-0.1s]" />
                    <span className="h-2 w-2 rounded-full bg-emerald-600 animate-bounce" />
                  </div>
                  <span className="text-[11.5px] font-medium text-slate-500">
                    {isUnlocking
                      ? isUrdu
                        ? 'جواب کھل رہا ہے...'
                        : 'Unlocking your answer...'
                      : isUrdu
                      ? 'ریٹ چیک کر رہا ہوں...'
                      : 'Checking rates...'}
                  </span>
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 shadow-sm">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <div className="flex-1 min-w-0">
                  <p className="break-words">{errorMsg}</p>
                  {lastFailedText && (
                    <button
                      type="button"
                      onClick={() => void sendQuestion(lastFailedText, true)}
                      className="mt-1 font-semibold underline hover:text-rose-950"
                    >
                      {isUrdu ? 'دوبارہ کوشش کریں' : 'Retry'}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Optional compact Adsterra 320x50 banner inside standalone app */}
          {isFullScreen && (
            <div className="border-t border-slate-100 bg-slate-50 px-2 py-1.5 flex justify-center shrink-0">
              <AdsterraBanner320x50 compact />
            </div>
          )}

          {/* Input Area */}
          <div className="border-t border-slate-200 bg-white px-3.5 py-3 shrink-0">
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={1000}
                disabled={isLoading || isUnlocking}
                dir={isUrdu ? 'rtl' : 'ltr'}
                placeholder={
                  isUrdu
                    ? 'مثلاً: اسکیم 33 میں 120 گز پلاٹ کتنے کا ہے؟'
                    : 'e.g. Scheme 33 120 gaz plot kitne ka hai?'
                }
                className="flex-1 min-w-0 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600/20 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isLoading || isUnlocking || !input.trim()}
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-700 to-teal-700 text-white shadow-md hover:from-emerald-800 hover:to-teal-800 disabled:from-slate-300 disabled:to-slate-300 disabled:shadow-none disabled:cursor-not-allowed transition"
              >
                <Send className="h-4.5 w-4.5" />
              </button>
            </form>
            <div className="mt-2 flex items-center justify-between px-1 text-[10.5px] text-slate-400">
              <span>Approx. estimates — verify with local dealer</span>
              <button
                type="button"
                onClick={() => {
                  navigate('browse', { categoryId: 'property-sale' });
                  if (!isFullScreen && window.innerWidth < 640) setIsOpen(false);
                }}
                className="font-semibold text-emerald-700 hover:underline"
              >
                Browse Property
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Stylish Robot Floating Launcher (widget mode only) */}
      {!isFullScreen && (
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close property rate robot' : 'Open property rate robot'}
          className="group relative flex items-center gap-2.5 focus:outline-none"
        >
          {!isOpen && (
            <div className="hidden sm:flex flex-col items-end rounded-2xl bg-slate-900/95 text-white px-3.5 py-2 shadow-xl border border-emerald-400/30 transition group-hover:bg-emerald-950">
              <span className="flex items-center gap-1 text-xs font-bold whitespace-nowrap">
                <Sparkles className="h-3 w-3 text-amber-300" />
                {isUrdu ? 'پراپرٹی ایجنٹ' : 'Property Agent'}
              </span>
              <span className="text-[10.5px] text-emerald-200 whitespace-nowrap">
                {isUrdu ? 'پلاٹ • گھر • فلیٹ' : 'Ask plot, flat & rent rates'}
              </span>
            </div>
          )}

          <div className="relative flex items-center justify-center">
            {!isOpen && (
              <span className="pointer-events-none absolute -inset-1.5 rounded-full bg-emerald-500/30 animate-ping" />
            )}
            <div
              className={`relative flex items-center justify-center rounded-full border-2 shadow-[0_12px_32px_rgba(6,78,59,0.5)] transition-transform duration-200 group-hover:scale-105 active:scale-95 ${
                isOpen
                  ? 'h-14 w-14 bg-slate-900 border-slate-700 text-white'
                  : 'h-16 w-16 sm:h-[72px] sm:w-[72px] bg-gradient-to-br from-emerald-900 via-emerald-700 to-teal-600 border-amber-300/80'
              }`}
            >
              {isOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <>
                  <RobotMascot className="h-12 w-12 sm:h-14 sm:w-14" animateEyes />
                  <span className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 border-2 border-white shadow-sm" />
                </>
              )}
            </div>
          </div>
        </button>
      )}
      </div>
    </>
  );
}
