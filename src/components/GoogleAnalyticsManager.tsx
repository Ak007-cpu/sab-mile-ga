import { useEffect, useRef } from 'react';
import { useApp } from '../contexts/AppContext';

const GA4_ID_REGEX = /^G-[A-Z0-9]{4,20}$/;

export function normalizeGaMeasurementId(raw?: string): string {
  return (raw || '').trim().toUpperCase().replace(/\s+/g, '').slice(0, 32);
}

export function isValidGaMeasurementId(raw?: string): string | null {
  const clean = normalizeGaMeasurementId(raw);
  return GA4_ID_REGEX.test(clean) ? clean : null;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function GoogleAnalyticsManager() {
  const { siteSettings, view, selectedAdId } = useApp();
  const initializedIdRef = useRef<string | null>(null);
  const lastTrackedPathRef = useRef<string>('');

  const isBypass =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/admin') ||
      new URLSearchParams(window.location.search).get('noads') === '1');

  const activeId =
    !isBypass && view !== 'admin' && siteSettings.gaEnabled === true
      ? isValidGaMeasurementId(siteSettings.gaMeasurementId)
      : null;

  useEffect(() => {
    const existingScript = document.querySelector<HTMLScriptElement>('script[data-ga4-script="true"]');

    if (!activeId) {
      if (existingScript) existingScript.remove();
      initializedIdRef.current = null;
      lastTrackedPathRef.current = '';
      return;
    }

    if (!existingScript || existingScript.dataset.ga4Id !== activeId) {
      if (existingScript) existingScript.remove();
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag(...args: unknown[]) {
        window.dataLayer?.push(args);
      };
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(activeId)}`;
      script.setAttribute('data-ga4-script', 'true');
      script.setAttribute('data-ga4-id', activeId);
      document.head.appendChild(script);
    }

    if (initializedIdRef.current !== activeId && typeof window.gtag === 'function') {
      window.gtag('js', new Date());
      window.gtag('config', activeId, { send_page_view: false });
      initializedIdRef.current = activeId;
      lastTrackedPathRef.current = '';
    }
  }, [activeId]);

  useEffect(() => {
    if (!activeId || typeof window.gtag !== 'function') return;
    const pagePath =
      view === 'ad-detail' && selectedAdId
        ? `/ad/${selectedAdId}`
        : window.location.pathname || '/';
    if (lastTrackedPathRef.current === pagePath) return;
    lastTrackedPathRef.current = pagePath;

    window.gtag('event', 'page_view', {
      page_path: pagePath,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [activeId, view, selectedAdId]);

  return null;
}
