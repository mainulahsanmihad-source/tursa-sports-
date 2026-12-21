import type { TrackingConfig } from '../types.ts';
import { api } from './api.ts';

declare global {
  interface Window {
    dataLayer?: unknown[];
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
    __tursaTrackingInitialized?: boolean;
  }
}

export function initTrackingScripts(cfg: TrackingConfig) {
  if (typeof window === 'undefined' || window.__tursaTrackingInitialized) return;
  window.__tursaTrackingInitialized = true;

  // Only inject real scripts if seller configured valid IDs
  const pixelId = (cfg.metaPixelId || '').trim();
  if (/^\d{6,24}$/.test(pixelId)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
    const q: { (...args: unknown[]): void; queue: unknown[]; loaded: boolean; version: string } = Object.assign(
      (...args: unknown[]) => {
        q.queue.push(args);
      },
      { queue: [] as unknown[], loaded: true, version: '2.0' },
    );
    window.fbq = q;
    q('init', pixelId);
    q('track', 'PageView');
  }

  const ga4Id = (cfg.ga4MeasurementId || '').trim().toUpperCase();
  if (/^G-[A-Z0-9]{6,16}$/.test(ga4Id)) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
    document.head.appendChild(script);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer!.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', ga4Id);
  }

  const gtmId = (cfg.gtmContainerId || '').trim().toUpperCase();
  if (/^GTM-[A-Z0-9]{5,12}$/.test(gtmId)) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(script);
  }
}

export function generateTrackingEventId(prefix = 'evt'): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

export function trackEvent(payload: {
  type: 'product_view' | 'add_to_cart' | 'begin_checkout' | 'campaign_view' | 'campaign_click' | 'search';
  label: string;
  productId?: string;
  campaignId?: string;
  valueBDT?: number;
}) {
  const eventId = generateTrackingEventId(payload.type);

  // Forward genuine storefront event + shared eventId to server analytics & CAPI
  api.trackAnalyticsEvent({ ...payload, eventId });

  if (typeof window === 'undefined') return;
  const fbEventMap: Record<typeof payload.type, string> = {
    product_view: 'ViewContent',
    add_to_cart: 'AddToCart',
    begin_checkout: 'InitiateCheckout',
    campaign_view: 'ViewContent',
    campaign_click: 'Lead',
    search: 'Search',
  };
  if (typeof window.fbq === 'function') {
    const customData: Record<string, unknown> = {
      content_name: payload.label,
      currency: 'BDT',
      value: payload.valueBDT || 0,
    };
    if (payload.productId) {
      customData.content_ids = [payload.productId];
      customData.content_type = 'product';
    }
    if (payload.type === 'search') {
      customData.search_string = payload.label;
    }
    window.fbq('track', fbEventMap[payload.type], customData, { eventID: eventId });
  }
  if (typeof window.gtag === 'function') {
    window.gtag('event', payload.type, {
      event_label: payload.label,
      currency: 'BDT',
      value: payload.valueBDT || 0,
    });
  }
}

export function trackPurchase(payload: {
  orderNumber: string;
  valueBDT: number;
  productIds?: string[];
  numItems?: number;
  eventId?: string;
}) {
  if (typeof window === 'undefined') return;
  const eventId = payload.eventId || `purchase_${payload.orderNumber}`;
  if (typeof window.fbq === 'function') {
    window.fbq(
      'track',
      'Purchase',
      {
        currency: 'BDT',
        value: payload.valueBDT,
        order_id: payload.orderNumber,
        content_ids: payload.productIds || [],
        content_type: 'product',
        num_items: payload.numItems || 1,
      },
      { eventID: eventId },
    );
  }
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'purchase', {
      transaction_id: payload.orderNumber,
      currency: 'BDT',
      value: payload.valueBDT,
    });
  }
}
