import { MessageCircle, Phone } from 'lucide-react';
import type { SiteSettings } from '../types.ts';
import { buildWhatsappUrl } from '../lib/pricing.ts';

interface FloatingContactButtonsProps {
  settings: SiteSettings;
  elevatedMode?: 'default' | 'product';
}

export function FloatingContactButtons({
  settings,
  elevatedMode = 'default',
}: FloatingContactButtonsProps) {
  const cfg = settings.whatsappConfig;
  if (!cfg?.enabled && !cfg?.phoneEnabled) return null;

  const waHref = buildWhatsappUrl(
    cfg.number || settings.whatsappNumber,
    cfg.welcomeMessage || 'Hello TURSA SPORTS! I need assistance with my order.',
  );
  const telDigits = (cfg.phoneNumber || settings.shopPhone || '').replace(/[^\d+]/g, '');

  const mobileBottomClass =
    elevatedMode === 'product'
      ? 'bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))]'
      : 'bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))]';

  return (
    <div
      className={`pointer-events-none fixed right-3 z-30 flex flex-col items-end gap-2 md:bottom-6 md:right-6 ${mobileBottomClass}`}
    >
      {cfg.phoneEnabled && telDigits && (
        <a
          href={`tel:${telDigits}`}
          aria-label="Call TURSA SPORTS. Feel free to call us anytime if you need assistance."
          title={`Call ${cfg.phoneNumber || settings.shopPhone} — Feel free to call us anytime if you need assistance.`}
          className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-white/[0.16] bg-[#131614]/95 text-[#F6F2E9] shadow-xl backdrop-blur-md transition-transform hover:scale-105 hover:border-[#A8E6C1]"
        >
          <Phone className="h-4 w-4 text-[#A8E6C1]" />
        </a>
      )}

      {cfg.enabled && (
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer"
          aria-label={cfg.buttonLabel || 'Chat on WhatsApp'}
          style={{ backgroundColor: cfg.buttonColor || '#25D366' }}
          className="pointer-events-auto inline-flex h-11 w-11 items-center justify-center gap-2 rounded-full text-sm font-semibold text-[#06120B] shadow-2xl transition-transform hover:scale-105 md:h-12 md:w-auto md:px-4"
        >
          <MessageCircle className="h-5 w-5 shrink-0" strokeWidth={2.2} />
          <span className="hidden md:inline">{cfg.buttonLabel || 'WhatsApp'}</span>
        </a>
      )}
    </div>
  );
}
