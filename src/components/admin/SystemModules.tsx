import { useState } from 'react';
import { Download, Eye, Plus, RotateCcw, Shield, Trash2 } from 'lucide-react';
import type {
  AnalyticsSummary,
  AuditLogEntry,
  SiteSettings,
  ThemeConfig,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import { applyThemeToDocument } from '../../lib/theme.ts';
import {
  btnDangerCls,
  btnPrimaryCls,
  btnSecondaryCls,
  cardCls,
  Field,
  inputCls,
  MediaUploader,
  textareaCls,
  ToggleRow,
} from './ui.tsx';

export function DesignCustomizationModule({
  settings,
  onRefresh,
  notify,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [theme, setTheme] = useState<ThemeConfig>(settings.theme);
  const [previewing, setPreviewing] = useState(false);

  const updateTheme = (patch: Partial<ThemeConfig>) => {
    const next = { ...theme, ...patch };
    setTheme(next);
    if (previewing) applyThemeToDocument(next);
  };

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Visual Design Customization</h3>
            <p className="text-xs text-[#9C9890]">Customize colors, typography, radius, spacing, and card layouts. Preview before publishing.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                const next = !previewing;
                setPreviewing(next);
                applyThemeToDocument(next ? theme : settings.theme);
              }}
              className={btnSecondaryCls}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewing ? 'Exit Live Preview' : 'Preview Live'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTheme(settings.theme);
                applyThemeToDocument(settings.theme);
                setPreviewing(false);
              }}
              className={btnSecondaryCls}
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={async () => {
                await api.saveSettings({ theme });
                applyThemeToDocument(theme);
                setPreviewing(false);
                await onRefresh();
                notify('Design theme published to storefront.');
              }}
              className={btnPrimaryCls}
            >
              Publish Design
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {([
            ['bgColor', 'Background'],
            ['surfaceColor', 'Surface'],
            ['elevatedColor', 'Elevated Card'],
            ['accentColor', 'Primary Accent'],
            ['accentHoverColor', 'Accent Hover'],
            ['textColor', 'Heading / Text'],
            ['mutedTextColor', 'Muted Text'],
          ] as const).map(([key, label]) => (
            <Field key={key} label={label}>
              <div className="flex items-center gap-2 rounded-md border border-white/[0.12] bg-[#0B0D0B] px-2 py-1">
                <input
                  type="color"
                  value={theme[key]}
                  onChange={(e) => updateTheme({ [key]: e.target.value })}
                  className="h-7 w-9 cursor-pointer bg-transparent"
                />
                <input
                  value={theme[key]}
                  onChange={(e) => updateTheme({ [key]: e.target.value })}
                  className="w-full bg-transparent font-mono text-xs text-[#F6F2E9] focus:outline-none"
                />
              </div>
            </Field>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Display Font">
            <select value={theme.displayFont} onChange={(e) => updateTheme({ displayFont: e.target.value as ThemeConfig['displayFont'] })} className={inputCls}>
              <option value="Cormorant Garamond">Cormorant Garamond</option>
              <option value="Playfair Display">Playfair Display</option>
              <option value="Libre Baskerville">Libre Baskerville</option>
              <option value="Barlow Condensed">Barlow Condensed</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="Space Grotesk">Space Grotesk</option>
              <option value="Oswald">Oswald</option>
            </select>
          </Field>
          <Field label="Body Font">
            <select value={theme.bodyFont} onChange={(e) => updateTheme({ bodyFont: e.target.value as ThemeConfig['bodyFont'] })} className={inputCls}>
              <option value="Montserrat">Montserrat</option>
              <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
              <option value="Inter">Inter</option>
              <option value="DM Sans">DM Sans</option>
              <option value="System">System</option>
            </select>
          </Field>
          <Field label="Heading Scale">
            <select value={theme.headingScale} onChange={(e) => updateTheme({ headingScale: e.target.value as ThemeConfig['headingScale'] })} className={inputCls}>
              <option value="compact">Compact</option>
              <option value="normal">Normal</option>
              <option value="bold">Bold Editorial</option>
            </select>
          </Field>
          <Field label="Border Radius">
            <select value={theme.borderRadius} onChange={(e) => updateTheme({ borderRadius: e.target.value as ThemeConfig['borderRadius'] })} className={inputCls}>
              <option value="sharp">Sharp</option>
              <option value="rounded">Rounded</option>
              <option value="soft">Soft</option>
            </select>
          </Field>
          <Field label="Section Spacing">
            <select value={theme.sectionSpacing} onChange={(e) => updateTheme({ sectionSpacing: e.target.value as ThemeConfig['sectionSpacing'] })} className={inputCls}>
              <option value="compact">Compact</option>
              <option value="normal">Normal</option>
              <option value="spacious">Spacious</option>
            </select>
          </Field>
          <Field label="Product Card Layout">
            <select value={theme.cardLayout} onChange={(e) => updateTheme({ cardLayout: e.target.value as ThemeConfig['cardLayout'] })} className={inputCls}>
              <option value="bordered">Bordered</option>
              <option value="standard">Standard Elevated</option>
              <option value="minimal">Minimal</option>
            </select>
          </Field>
        </div>

        {/* Instant Visual Preview Swatch */}
        <div
          className="mt-6 border border-white/[0.1] p-6"
          style={{
            backgroundColor: theme.bgColor,
            color: theme.textColor,
            borderRadius: theme.borderRadius === 'sharp' ? 2 : theme.borderRadius === 'soft' ? 16 : 8,
          }}
        >
          <p className="text-[11px] uppercase tracking-[0.18em]" style={{ color: theme.accentColor }}>
            Live Design Preview
          </p>
          <h4 className="mt-1 text-3xl font-medium uppercase tracking-[0.14em]" style={{ fontFamily: theme.displayFont }}>
            {settings.brandName}
          </h4>
          <p className="mt-1 text-sm" style={{ color: theme.mutedTextColor }}>
            {settings.slogan}
          </p>
          <div
            className="mt-4 inline-flex h-10 items-center px-5 text-xs font-semibold text-[#0A0B0A]"
            style={{
              backgroundColor: theme.accentColor,
              borderRadius: theme.borderRadius === 'sharp' ? 2 : theme.borderRadius === 'soft' ? 12 : 6,
            }}
          >
            Sample Action Button
          </div>
        </div>
      </div>
    </div>
  );
}

export function SeoSettingsModule({
  settings,
  onRefresh,
  notify,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [seo, setSeo] = useState(settings.seoConfig);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">SEO Settings</h3>
          <p className="text-xs text-[#9C9890]">Defaults applied globally; individual products can override title & meta description.</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await api.saveSettings({ seoConfig: seo });
            await onRefresh();
            notify('SEO settings updated.');
          }}
          className={btnPrimaryCls}
        >
          Save SEO
        </button>
      </div>
      <div className="space-y-3">
        <Field label="Default Site Title">
          <input value={seo.siteTitle} onChange={(e) => setSeo({ ...seo, siteTitle: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Default Meta Description">
          <textarea rows={2} value={seo.metaDescription} onChange={(e) => setSeo({ ...seo, metaDescription: e.target.value })} className={textareaCls} />
        </Field>
        <Field label="OpenGraph Share Image URL">
          <div className="flex gap-2">
            <input value={seo.ogImageUrl} onChange={(e) => setSeo({ ...seo, ogImageUrl: e.target.value })} className={inputCls} />
            <MediaUploader label="Upload" onUploaded={(url) => setSeo({ ...seo, ogImageUrl: url })} onError={(m) => notify(m, true)} />
          </div>
        </Field>
        <Field label="Keywords">
          <input value={seo.keywords} onChange={(e) => setSeo({ ...seo, keywords: e.target.value })} className={inputCls} />
        </Field>
        <div className="flex flex-wrap gap-3 pt-2 text-xs">
          <a
            href="/robots.txt"
            target="_blank"
            rel="noreferrer"
            className={btnSecondaryCls}
          >
            View /robots.txt
          </a>
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className={btnSecondaryCls}
          >
            View /sitemap.xml
          </a>
        </div>
      </div>
    </div>
  );
}

export function AnalyticsModule({
  analytics,
  settings,
  onRefresh,
  notify,
}: {
  analytics: AnalyticsSummary;
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [tracking, setTracking] = useState(settings.trackingConfig);

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Genuine Storefront Analytics</h3>
        <p className="text-xs text-[#9C9890]">Live counters recorded directly from real customer actions on this storefront.</p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ['Product Views', analytics.productViews],
            ['Add to Cart', analytics.addToCart],
            ['Begin Checkout', analytics.beginCheckout],
            ['Purchases', analytics.purchases],
            ['Campaign Views', analytics.campaignViews],
            ['Conv. Rate', `${analytics.conversionRatePercent}%`],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5">
              <p className="text-[11px] text-[#9C9890]">{label}</p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#A8E6C1]">{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Pixel, GA4, GTM & Server CAPI</h3>
            <p className="text-xs text-[#9C9890]">
              META_CAPI_ACCESS_TOKEN stays strictly in server environment secrets ({analytics.metaCapiConfigured ? 'Configured ✓' : 'Not configured'}).
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await api.saveSettings({ trackingConfig: tracking });
              await onRefresh();
              notify('Tracking IDs saved.');
            }}
            className={btnPrimaryCls}
          >
            Save Tracking
          </button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Meta Pixel ID (numeric)">
            <input value={tracking.metaPixelId} onChange={(e) => setTracking({ ...tracking, metaPixelId: e.target.value })} placeholder="123456789012345" className={inputCls} />
          </Field>
          <Field label="GA4 Measurement ID">
            <input value={tracking.ga4MeasurementId} onChange={(e) => setTracking({ ...tracking, ga4MeasurementId: e.target.value })} placeholder="G-XXXXXXXXXX" className={inputCls} />
          </Field>
          <Field label="GTM Container ID">
            <input value={tracking.gtmContainerId} onChange={(e) => setTracking({ ...tracking, gtmContainerId: e.target.value })} placeholder="GTM-XXXXXXX" className={inputCls} />
          </Field>
        </div>
        <div className="mt-3">
          <ToggleRow
            label="Forward events to Meta Conversions API (server-side)"
            description={analytics.metaCapiConfigured ? 'Ready — META_CAPI_ACCESS_TOKEN detected.' : 'Disabled until META_CAPI_ACCESS_TOKEN is added to server environment variables.'}
            checked={tracking.enableServerCapi}
            onChange={(v) => setTracking({ ...tracking, enableServerCapi: v })}
          />
        </div>
      </div>

      {analytics.topViewedProducts.length > 0 && (
        <div className={cardCls}>
          <h4 className="text-sm font-semibold text-[#F6F2E9]">Top Viewed Jerseys</h4>
          <div className="mt-3 space-y-2 text-xs">
            {analytics.topViewedProducts.map((p) => (
              <div key={p.productId} className="flex justify-between rounded bg-[#0D0F0D] px-3 py-2">
                <span className="text-[#D8DDD9]">{p.name}</span>
                <span className="font-mono text-[#A8E6C1]">{p.views} views</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function WhatsAppSettingsModule({
  settings,
  onRefresh,
  notify,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [wa, setWa] = useState(settings.whatsappConfig);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">WhatsApp & Floating Contact Settings</h3>
          <p className="text-xs text-[#9C9890]">Fixed bottom-right WhatsApp Business and optional Phone Call buttons on desktop & mobile.</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await api.saveSettings({ whatsappConfig: wa });
            await onRefresh();
            notify('WhatsApp & contact buttons updated.');
          }}
          className={btnPrimaryCls}
        >
          Save Contact Settings
        </button>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ToggleRow label="Enable Floating WhatsApp Button" checked={wa.enabled} onChange={(v) => setWa({ ...wa, enabled: v })} />
        <ToggleRow label="Enable Floating Phone Call Button" checked={wa.phoneEnabled} onChange={(v) => setWa({ ...wa, phoneEnabled: v })} />
        <Field label="WhatsApp Number (digits with country code)">
          <input value={wa.number} onChange={(e) => setWa({ ...wa, number: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Phone Call Number">
          <input value={wa.phoneNumber} onChange={(e) => setWa({ ...wa, phoneNumber: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Button Label">
          <input value={wa.buttonLabel} onChange={(e) => setWa({ ...wa, buttonLabel: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Button Color">
          <input type="color" value={wa.buttonColor} onChange={(e) => setWa({ ...wa, buttonColor: e.target.value })} className="h-10 w-24 rounded border border-white/[0.12] bg-[#0B0D0B] p-1" />
        </Field>
      </div>
      <div className="mt-3 space-y-3">
        <Field label="Welcome Message">
          <textarea rows={2} value={wa.welcomeMessage} onChange={(e) => setWa({ ...wa, welcomeMessage: e.target.value })} className={textareaCls} />
        </Field>
        <Field label="Product Inquiry Template" hint="Placeholders: {product}, {variant}, {price}, {url}">
          <textarea rows={2} value={wa.productMessageTemplate} onChange={(e) => setWa({ ...wa, productMessageTemplate: e.target.value })} className={textareaCls} />
        </Field>
      </div>
    </div>
  );
}

export function PaymentDeliveryModule({
  settings,
  onRefresh,
  notify,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [pd, setPd] = useState(settings.paymentDeliveryConfig);
  const [fees, setFees] = useState({
    insideDhakaDeliveryBDT: settings.insideDhakaDeliveryBDT,
    outsideDhakaDeliveryBDT: settings.outsideDhakaDeliveryBDT,
    wholesaleInsideDhakaFeeBDT: settings.wholesaleInsideDhakaFeeBDT,
    wholesaleOutsideDhakaFeeBDT: settings.wholesaleOutsideDhakaFeeBDT,
    giftBoxFeeBDT: settings.giftBoxFeeBDT,
  });

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Payment & Delivery Settings</h3>
          <p className="text-xs text-[#9C9890]">
            Cash on Delivery is live. Online payment gateway status:{' '}
            {pd.onlineGatewayConfigured ? 'API Key Detected ✓' : 'Not Configured (requires server env keys)'}.
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await api.saveSettings({ paymentDeliveryConfig: pd, ...fees });
            await onRefresh();
            notify('Payment & delivery settings saved.');
          }}
          className={btnPrimaryCls}
        >
          Save Rates & Methods
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field label="Inside Dhaka Retail (৳)">
          <input type="number" value={fees.insideDhakaDeliveryBDT} onChange={(e) => setFees({ ...fees, insideDhakaDeliveryBDT: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Outside Dhaka Retail (৳)">
          <input type="number" value={fees.outsideDhakaDeliveryBDT} onChange={(e) => setFees({ ...fees, outsideDhakaDeliveryBDT: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Gift Box Fee (৳)">
          <input type="number" value={fees.giftBoxFeeBDT} onChange={(e) => setFees({ ...fees, giftBoxFeeBDT: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Wholesale Inside Dhaka (৳)">
          <input type="number" value={fees.wholesaleInsideDhakaFeeBDT} onChange={(e) => setFees({ ...fees, wholesaleInsideDhakaFeeBDT: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Wholesale Outside Dhaka (৳)">
          <input type="number" value={fees.wholesaleOutsideDhakaFeeBDT} onChange={(e) => setFees({ ...fees, wholesaleOutsideDhakaFeeBDT: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Free Delivery Over (৳, 0 = off)">
          <input type="number" value={pd.freeDeliveryThresholdBDT} onChange={(e) => setPd({ ...pd, freeDeliveryThresholdBDT: Number(e.target.value) })} className={inputCls} />
        </Field>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <ToggleRow label="Enable Cash on Delivery" checked={pd.codEnabled} onChange={(v) => setPd({ ...pd, codEnabled: v })} />
        <ToggleRow
          label="Show Online Payment Notice / Option"
          description="Only accepts live charges once PAYMENT_GATEWAY_KEY is configured on server."
          checked={pd.onlinePaymentEnabled}
          onChange={(v) => setPd({ ...pd, onlinePaymentEnabled: v })}
        />
        <Field label="COD Note">
          <input value={pd.codNote} onChange={(e) => setPd({ ...pd, codNote: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Online Payment Label">
          <input value={pd.onlinePaymentLabel} onChange={(e) => setPd({ ...pd, onlinePaymentLabel: e.target.value })} className={inputCls} />
        </Field>
      </div>
    </div>
  );
}

export function SecuritySettingsModule({
  auditLogs,
  envManaged,
  notify,
}: {
  auditLogs: AuditLogEntry[];
  envManaged: boolean;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [backingUp, setBackingUp] = useState(false);

  const loginHistory = auditLogs.filter(
    (l) =>
      l.action.includes('LOGIN') ||
      l.action.includes('AUTH') ||
      l.action.includes('PASSCODE'),
  );

  const handleDownloadBackup = async () => {
    setBackingUp(true);
    try {
      const payload = await api.downloadBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tursa-sports-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Sanitized JSON backup downloaded.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backup failed.', true);
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[#A8E6C1]">
              <Shield className="h-4 w-4" />
              <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Seller Access &amp; Passcode</h3>
            </div>
            <p className="mt-1 text-xs text-[#9C9890]">
              All admin API routes verify HMAC-SHA256 bearer sessions stored in memory only (never localStorage).
            </p>
          </div>
          <button
            type="button"
            disabled={backingUp}
            onClick={handleDownloadBackup}
            className={btnSecondaryCls}
          >
            <Download className="h-3.5 w-3.5" />
            <span>{backingUp ? 'Preparing...' : 'Download JSON Backup'}</span>
          </button>
        </div>

        {envManaged ? (
          <p className="mt-4 rounded-md border border-white/[0.1] bg-[#0D0F0D] p-3 text-xs text-[#D8DDD9]">
            Passcode is managed externally via the <span className="font-mono text-[#A8E6C1]">ADMIN_PASSCODE</span> environment variable.
          </p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.changeAdminPasscode(curPass, newPass);
                setCurPass('');
                setNewPass('');
                notify('Seller passcode rotated successfully.');
              } catch (err) {
                notify(err instanceof Error ? err.message : 'Rotation failed.', true);
              }
            }}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"
          >
            <input
              required
              type="password"
              value={curPass}
              onChange={(e) => setCurPass(e.target.value)}
              placeholder="Current passcode"
              className={inputCls}
            />
            <input
              required
              type="password"
              minLength={6}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="New passcode (min 6 chars)"
              className={inputCls}
            />
            <button type="submit" className={btnPrimaryCls}>Rotate Passcode</button>
          </form>
        )}
      </div>

      <div className={cardCls}>
        <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
          Login &amp; Auth History ({loginHistory.length})
        </h3>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-[#8E9590]">
              <tr>
                <th className="py-2 pr-3">Event</th>
                <th className="py-2 pr-3">Actor</th>
                <th className="py-2 pr-3">Summary</th>
                <th className="py-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {loginHistory.slice(0, 25).map((l) => (
                <tr key={l.id}>
                  <td
                    className={`py-2 pr-3 font-mono text-[11px] font-semibold ${
                      l.action.includes('FAIL') ? 'text-red-400' : 'text-[#A8E6C1]'
                    }`}
                  >
                    {l.action}
                  </td>
                  <td className="py-2 pr-3 text-[#D8DDD9]">{l.actor}</td>
                  <td className="py-2 pr-3 text-[#9C9890]">{l.summary}</td>
                  <td className="py-2 font-mono text-[10px] text-[#747B76]">
                    {new Date(l.at).toLocaleString()}
                  </td>
                </tr>
              ))}
              {loginHistory.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-[#747B76]">
                    No login events logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={cardCls}>
        <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Audit Log ({auditLogs.length})</h3>
        <div className="mt-3 max-h-96 space-y-1.5 overflow-y-auto pr-1 text-xs">
          {auditLogs.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-[#0D0F0D] px-3 py-2">
              <div>
                <span className="font-mono text-[11px] font-semibold text-[#A8E6C1]">{l.action}</span>{' '}
                <span className="text-[#D8DDD9]">{l.summary}</span>
              </div>
              <span className="font-mono text-[10px] text-[#747B76]">
                {new Date(l.at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function WebsiteSettingsModule({
  settings,
  onRefresh,
  notify,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [form, setForm] = useState(settings);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Website Settings & Navigation</h3>
          <p className="text-xs text-[#9C9890]">Brand identity, announcement bar, header navigation links, brand story, and Google Form backup URL.</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await api.saveSettings(form);
            await onRefresh();
            notify('Website settings saved.');
          }}
          className={btnPrimaryCls}
        >
          Save Website Settings
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Brand Name">
          <input value={form.brandName} onChange={(e) => setForm({ ...form, brandName: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Slogan">
          <input value={form.slogan} onChange={(e) => setForm({ ...form, slogan: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Support Email">
          <input value={form.supportEmail || ''} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Google Form Backup URL">
          <input value={form.googleFormBaseUrl} onChange={(e) => setForm({ ...form, googleFormBaseUrl: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Min Custom Order Qty">
          <input type="number" min={1} value={form.minCustomOrderQty} onChange={(e) => setForm({ ...form, minCustomOrderQty: Number(e.target.value) })} className={inputCls} />
        </Field>
        <Field label="Min Wholesale Order Qty">
          <input type="number" min={1} value={form.minWholesaleOrderQty} onChange={(e) => setForm({ ...form, minWholesaleOrderQty: Number(e.target.value) })} className={inputCls} />
        </Field>
      </div>

      <div className="mt-4 space-y-3">
        <ToggleRow
          label="Show Top Announcement Bar"
          checked={form.announcementActive}
          onChange={(v) => setForm({ ...form, announcementActive: v })}
        />
        <Field label="Announcement Bar Text">
          <input value={form.announcementText} onChange={(e) => setForm({ ...form, announcementText: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Brand Story Headline">
          <input value={form.storyHeadline} onChange={(e) => setForm({ ...form, storyHeadline: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Brand Story Body">
          <textarea rows={3} value={form.storyBody} onChange={(e) => setForm({ ...form, storyBody: e.target.value })} className={textareaCls} />
        </Field>
        <Field label="Footer Tagline">
          <textarea rows={2} value={form.footerTagline || ''} onChange={(e) => setForm({ ...form, footerTagline: e.target.value })} className={textareaCls} />
        </Field>
        <Field label="Footer Bottom Note">
          <input value={form.footerBottomNote || ''} onChange={(e) => setForm({ ...form, footerBottomNote: e.target.value })} className={inputCls} />
        </Field>
      </div>

      {/* Header Navigation Editor */}
      <div className="mt-6 space-y-2.5 border-t border-white/[0.08] pt-5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A8AEA9]">Header Navigation Links</h4>
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                headerNav: [
                  ...(form.headerNav || []),
                  { id: `nav-${Date.now()}`, label: 'New Link', destination: '#/shop', enabled: true },
                ],
              })
            }
            className={btnSecondaryCls}
          >
            <Plus className="h-3.5 w-3.5" /> Add Link
          </button>
        </div>
        {(form.headerNav || []).map((n, idx) => (
          <div key={n.id} className="grid grid-cols-1 gap-2 rounded bg-[#0D0F0D] p-2.5 sm:grid-cols-12">
            <input
              value={n.label}
              onChange={(e) =>
                setForm({
                  ...form,
                  headerNav: form.headerNav.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)),
                })
              }
              className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2 text-xs text-[#F6F2E9] sm:col-span-4"
            />
            <input
              value={n.destination}
              onChange={(e) =>
                setForm({
                  ...form,
                  headerNav: form.headerNav.map((x, i) => (i === idx ? { ...x, destination: e.target.value } : x)),
                })
              }
              className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2 font-mono text-xs text-[#D8DDD9] sm:col-span-5"
            />
            <label className="flex items-center justify-center gap-1.5 text-xs text-[#C8CFCB] sm:col-span-2">
              <input
                type="checkbox"
                checked={n.enabled}
                onChange={(e) =>
                  setForm({
                    ...form,
                    headerNav: form.headerNav.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x)),
                  })
                }
                className="accent-[#A8E6C1]"
              />
              Show
            </label>
            <button
              type="button"
              onClick={() => setForm({ ...form, headerNav: form.headerNav.filter((_, i) => i !== idx) })}
              className={`${btnDangerCls} sm:col-span-1`}
              aria-label="Delete nav link"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
