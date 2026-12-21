import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Database,
  ExternalLink,
  Eye,
  Globe,
  Link2,
  Megaphone,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Unlink,
  XCircle,
} from 'lucide-react';
import type {
  AdCampaign,
  AdObjective,
  AnalyticsSummary,
  MetaCampaignInsightRow,
  MetaConnectionStatus,
  MetaInsightsMetrics,
  Offer,
  Product,
  SocialPost,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import { formatBDT, formatOfferDiscountLabel } from '../../lib/pricing.ts';
import {
  btnDangerCls,
  btnPrimaryCls,
  btnSecondaryCls,
  cardCls,
  Field,
  inputCls,
  MediaUploader,
  textareaCls,
} from './ui.tsx';

function isOfferExpired(offer: Offer | undefined): boolean {
  if (!offer?.endsAt) return false;
  return new Date(offer.endsAt).getTime() <= Date.now();
}

function buildProductSocialCopy(product: Product, origin: string) {
  const discountPct =
    product.compareAtPriceBDT && product.compareAtPriceBDT > product.basePriceBDT
      ? Math.round(
          ((product.compareAtPriceBDT - product.basePriceBDT) / product.compareAtPriceBDT) * 100,
        )
      : 0;
  const priceLine =
    discountPct > 0
      ? `Price: ${formatBDT(product.basePriceBDT)} (was ${formatBDT(product.compareAtPriceBDT!)}, save ${discountPct}%)`
      : `Price: ${formatBDT(product.basePriceBDT)}`;
  const stockLine =
    product.stock > 0
      ? `Available sizes: ${product.availableSizes.join(', ')} (${product.stock} in stock)`
      : 'Currently out of stock';
  const url = `${origin}/#/product/${encodeURIComponent(product.slug)}`;
  const teamTag = product.clubOrNation.replace(/[^a-zA-Z0-9]/g, '');
  const caption = [
    `${product.clubOrNation} — ${product.name} (${product.season})`,
    priceLine,
    product.fabricNotes ? `Fabric: ${product.fabricNotes}` : '',
    stockLine,
    `Cash on Delivery available across Bangladesh.`,
    `Shop directly: ${url}`,
  ]
    .filter(Boolean)
    .join('\n');
  const hashtags = `#TursaSports #FootballJersey #BangladeshFootball #${teamTag || 'Jersey'} #MatchdayKit`;
  return { caption, hashtags, url, discountPct };
}

function buildOfferSocialCopy(offer: Offer, origin: string) {
  const discount = formatOfferDiscountLabel(offer);
  const url = `${origin}/#/offers`;
  const caption = [
    `${offer.title} — ${discount}`,
    offer.subtitle,
    `Eligibility: ${offer.eligibility}`,
    `Valid until: ${offer.endsAt.slice(0, 10)}`,
    `Automatic discount at checkout — no promo code needed.`,
    `Claim offer: ${url}`,
  ]
    .filter(Boolean)
    .join('\n');
  const hashtags = '#TursaSports #JerseyOffer #FootballBD #SpecialOffer #MatchdayDeals';
  return { caption, hashtags, url };
}

async function copyText(text: string, label: string, notify: (m: string, isErr?: boolean) => void) {
  try {
    await navigator.clipboard.writeText(text);
    notify(`${label} copied.`);
  } catch {
    notify(`Could not copy ${label}. Please select and copy manually.`, true);
  }
}

/* ============================================================================
 * 1. META CONNECTION, ASSET SELECTOR, PERMISSIONS & CAPI TEST
 * ============================================================================ */
export function MetaConnectionModule({
  metaStatus,
  onRefresh,
  notify,
}: {
  metaStatus: MetaConnectionStatus;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [connecting, setConnecting] = useState(false);
  const [validating, setValidating] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [savingAssets, setSavingAssets] = useState(false);
  const [testCode, setTestCode] = useState('');
  const [testingCapi, setTestingCapi] = useState(false);
  const [capiResult, setCapiResult] = useState<string | null>(null);

  const [selectedBusinessId, setSelectedBusinessId] = useState(metaStatus.businessId || '');
  const [selectedPageId, setSelectedPageId] = useState(metaStatus.pageId || '');
  const [selectedIgId, setSelectedIgId] = useState(metaStatus.instagramAccountId || '');
  const [selectedAdAccountId, setSelectedAdAccountId] = useState(metaStatus.adAccountId || '');
  const [selectedCatalogId, setSelectedCatalogId] = useState(metaStatus.catalogId || '');
  const [selectedPixelId, setSelectedPixelId] = useState(metaStatus.pixelId || '');

  const popupRef = useRef<Window | null>(null);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    setSelectedBusinessId(metaStatus.businessId || '');
    setSelectedPageId(metaStatus.pageId || '');
    setSelectedIgId(metaStatus.instagramAccountId || '');
    setSelectedAdAccountId(metaStatus.adAccountId || '');
    setSelectedCatalogId(metaStatus.catalogId || '');
    setSelectedPixelId(metaStatus.pixelId || '');
  }, [
    metaStatus.businessId,
    metaStatus.pageId,
    metaStatus.instagramAccountId,
    metaStatus.adAccountId,
    metaStatus.catalogId,
    metaStatus.pixelId,
  ]);

  useEffect(() => {
    const onMessage = async (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef.current && event.source !== popupRef.current) return;
      const data = event.data as { type?: string; error?: string } | null;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'OAUTH_SUCCESS' || data.type === 'META_OAUTH_SUCCESS') {
        if (pollRef.current) {
          window.clearInterval(pollRef.current);
          pollRef.current = null;
        }
        setConnecting(false);
        await onRefresh();
        notify('Meta account connected and verified.');
      } else if (data.type === 'OAUTH_ERROR' || data.type === 'META_OAUTH_ERROR') {
        if (pollRef.current) {
          window.clearInterval(pollRef.current);
          pollRef.current = null;
        }
        setConnecting(false);
        notify(data.error || 'Meta connection cancelled or denied.', true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      if (pollRef.current) window.clearInterval(pollRef.current);
    };
  }, [notify, onRefresh]);

  const handleConnectOAuth = async () => {
    setConnecting(true);
    try {
      const { authUrl } = await api.getMetaOAuthStartUrl();
      const popup = window.open(authUrl, 'meta_oauth_popup', 'width=600,height=740,scrollbars=yes');
      if (!popup) {
        setConnecting(false);
        notify('Popup was blocked by your browser. Please allow popups and try again.', true);
        return;
      }
      popupRef.current = popup;
      if (pollRef.current) window.clearInterval(pollRef.current);
      pollRef.current = window.setInterval(() => {
        if (popup.closed) {
          if (pollRef.current) {
            window.clearInterval(pollRef.current);
            pollRef.current = null;
          }
          setConnecting(false);
        }
      }, 600);
    } catch (err) {
      setConnecting(false);
      notify(err instanceof Error ? err.message : 'Unable to start Meta OAuth.', true);
    }
  };

  const handleValidate = async () => {
    setValidating(true);
    try {
      const res = await api.validateMetaConnection();
      await onRefresh();
      notify(res.message, !res.valid);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Validation failed.', true);
    } finally {
      setValidating(false);
    }
  };

  const handleDisconnect = async () => {
    if (!window.confirm('Disconnect your Meta account and remove stored tokens from this server?')) {
      return;
    }
    setDisconnecting(true);
    try {
      const res = await api.disconnectMeta();
      await onRefresh();
      notify(
        res.revokedOnMeta
          ? 'Meta account disconnected and revoked on Meta.'
          : 'Meta account disconnected and local tokens wiped.',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Disconnect failed.', true);
    } finally {
      setDisconnecting(false);
    }
  };

  const handleSaveAssets = async () => {
    setSavingAssets(true);
    try {
      await api.selectMetaAssets({
        businessId: selectedBusinessId || null,
        pageId: selectedPageId || null,
        instagramAccountId: selectedIgId || null,
        adAccountId: selectedAdAccountId || null,
        catalogId: selectedCatalogId || null,
        pixelId: selectedPixelId || null,
      });
      await onRefresh();
      notify('Selected Meta business assets saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save asset selection.', true);
    } finally {
      setSavingAssets(false);
    }
  };

  const handleCapiTest = async () => {
    setTestingCapi(true);
    setCapiResult(null);
    try {
      const res = await api.sendMetaCapiTest(testCode.trim() || undefined);
      setCapiResult(res.message);
      notify(res.message, !res.sent);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'CAPI test failed.';
      setCapiResult(msg);
      notify(msg, true);
    } finally {
      setTestingCapi(false);
    }
  };

  const callbackUrl = metaStatus.callbackUrl || `${window.location.origin}/auth/callback`;
  const igOptions = useMemo(
    () =>
      metaStatus.availablePages
        .filter((p) => p.instagramAccountId)
        .map((p) => ({
          id: p.instagramAccountId!,
          label: `@${p.instagramUsername || p.name} (via ${p.name})`,
        })),
    [metaStatus.availablePages],
  );

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Link2 className="h-5 w-5 text-[#A8E6C1]" />
              <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
                Meta Social & Advertising Connections
              </h3>
            </div>
            <p className="max-w-2xl text-xs text-[#9C9890]">
              Connect your official Facebook Business Page, Instagram Professional account, Business
              Portfolio, Ad Account, Product Catalog, and Pixel/Dataset via official Meta OAuth. We
              never ask for or store Facebook or Instagram passwords.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleConnectOAuth}
              disabled={connecting}
              className={`${btnPrimaryCls} min-h-[42px]`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>
                {connecting
                  ? 'Waiting for Meta...'
                  : metaStatus.oauthConnected
                    ? 'Reconnect Meta OAuth'
                    : 'Connect with Meta'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleValidate}
              disabled={validating}
              className={`${btnSecondaryCls} min-h-[42px]`}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${validating ? 'animate-spin' : ''}`} />
              <span>Validate Access</span>
            </button>
            {metaStatus.oauthConnected && (
              <button
                type="button"
                onClick={handleDisconnect}
                disabled={disconnecting}
                className={`${btnDangerCls} min-h-[42px] px-3`}
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>Disconnect & Revoke</span>
              </button>
            )}
          </div>
        </div>

        {/* Security & Token Status Strip */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#747B76]">Connection</p>
            <p className={`mt-1 flex items-center gap-1.5 text-xs font-semibold ${metaStatus.oauthConnected ? 'text-[#A8E6C1]' : 'text-amber-300'}`}>
              {metaStatus.oauthConnected ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <XCircle className="h-3.5 w-3.5" />
              )}
              <span>{metaStatus.oauthConnected ? 'Verified Connected' : 'Not Connected'}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#747B76]">
              Source: {metaStatus.tokenSource === 'oauth' ? 'Official OAuth' : metaStatus.tokenSource === 'env' ? 'Server env token' : 'None'}
            </p>
          </div>
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#747B76]">Token Protection</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#F6F2E9]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#A8E6C1]" />
              <span>{metaStatus.tokenEncryptedAtRest ? 'Encrypted at Rest' : 'Server-only'}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#747B76]">
              {metaStatus.tokenExpiresAt
                ? `Expires ${metaStatus.tokenExpiresAt.slice(0, 10)}`
                : 'No expiry recorded'}
            </p>
          </div>
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#747B76]">Graph API Version</p>
            <p className="mt-1 font-mono text-xs font-semibold text-[#F6F2E9]">{metaStatus.apiVersion}</p>
            <p className="mt-0.5 text-[11px] text-[#747B76]">
              {metaStatus.lastValidatedAt
                ? `Checked ${metaStatus.lastValidatedAt.slice(0, 16).replace('T', ' ')}`
                : 'Not validated yet'}
            </p>
          </div>
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#747B76]">Checkout Destination</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[#F6F2E9]">
              <Globe className="h-3.5 w-3.5 text-[#A8E6C1]" />
              <span>{metaStatus.websiteDestinationOnly ? 'Website Only (BD)' : 'Website Default'}</span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#747B76]">
              Country: {metaStatus.businessCountryCode || 'BD'}
            </p>
          </div>
        </div>

        {/* Bangladesh Notice */}
        {metaStatus.websiteDestinationOnly && (
          <div className="mt-4 flex items-start gap-2.5 rounded-md border border-amber-500/30 bg-amber-950/25 p-3.5 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
            <div>
              <p className="font-semibold">Bangladesh Region Configuration</p>
              <p className="mt-0.5 text-amber-100/80">
                Native Facebook & Instagram Shops checkout is not assumed available for Bangladesh
                businesses. All campaigns default to driving shoppers directly to your TURSA SPORTS
                product or offer web pages with Cash on Delivery checkout.
              </p>
            </div>
          </div>
        )}

        {/* Validation Error or Missing Config */}
        {metaStatus.validationError && (
          <div className="mt-4 rounded-md border border-red-500/30 bg-red-950/30 p-3.5 text-xs text-red-200">
            <strong>Validation Warning:</strong> {metaStatus.validationError}
          </div>
        )}

        {metaStatus.missingEnvKeys?.length > 0 && (
          <div className="mt-4 rounded-md border border-white/[0.1] bg-[#0B0D0B] p-3.5 text-xs text-[#C8CFCB]">
            <p className="font-semibold text-[#F6F2E9]">Required Server Configuration Keys</p>
            <p className="mt-1 text-[#9C9890]">
              Configure these in your server environment secrets to unlock live Meta OAuth and
              publishing:
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {metaStatus.missingEnvKeys.map((k) => (
                <code
                  key={k}
                  className="rounded border border-white/[0.12] bg-[#141714] px-2 py-0.5 font-mono text-[11px] text-[#A8E6C1]"
                >
                  {k}
                </code>
              ))}
            </div>
          </div>
        )}

        {/* Exact OAuth Callback URL */}
        <div className="mt-4 rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A8AEA9]">
            Meta OAuth Valid Redirect URI
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <code className="min-w-0 flex-1 break-all rounded border border-white/[0.1] bg-[#121412] px-2.5 py-1.5 font-mono text-[11px] text-[#F6F2E9]">
              {callbackUrl}
            </code>
            <button
              type="button"
              onClick={() => copyText(callbackUrl, 'Redirect URI', notify)}
              className={btnSecondaryCls}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy URI</span>
            </button>
          </div>
        </div>
      </div>

      {/* Connected Assets Overview */}
      <div className={cardCls}>
        <h4 className="font-display text-xl font-medium text-[#F6F2E9]">Connected Business Assets</h4>
        <p className="mt-0.5 text-xs text-[#9C9890]">
          Only confirmed Meta assets are marked active. Connect via OAuth to load your accounts.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              label: 'Facebook Business Page',
              name: metaStatus.pageName,
              id: metaStatus.pageId,
            },
            {
              label: 'Instagram Professional',
              name: metaStatus.instagramUsername ? `@${metaStatus.instagramUsername}` : null,
              id: metaStatus.instagramAccountId,
            },
            {
              label: 'Meta Business Portfolio',
              name: metaStatus.businessName,
              id: metaStatus.businessId,
            },
            {
              label: 'Ad Account',
              name: metaStatus.adAccountName
                ? `${metaStatus.adAccountName} (${metaStatus.adAccountCurrency || 'BDT'})`
                : null,
              id: metaStatus.adAccountId,
            },
            {
              label: 'Product Catalog',
              name: metaStatus.catalogName,
              id: metaStatus.catalogId,
            },
            {
              label: 'Meta Pixel / Dataset',
              name: metaStatus.capiConfigured ? 'Browser + Server CAPI' : 'Browser Pixel',
              id: metaStatus.pixelId,
            },
          ].map((asset) => {
            const connected = Boolean(asset.id);
            return (
              <div
                key={asset.label}
                className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#9C9890]">
                    {asset.label}
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                      connected
                        ? 'bg-[#A8E6C1]/15 text-[#A8E6C1]'
                        : 'bg-white/[0.06] text-[#8E9590]'
                    }`}
                  >
                    {connected ? 'Active' : 'Not linked'}
                  </span>
                </div>
                <p className="mt-1.5 truncate text-sm font-semibold text-[#F6F2E9]">
                  {asset.name || (connected ? 'Connected' : '—')}
                </p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-[#747B76]">
                  {asset.id || 'No ID configured'}
                </p>
              </div>
            );
          })}
        </div>

        {/* Asset Selection Form (when discovered via OAuth) */}
        {(metaStatus.availablePages.length > 0 ||
          metaStatus.availableAdAccounts.length > 0 ||
          metaStatus.availableBusinesses.length > 0 ||
          metaStatus.availableCatalogs.length > 0 ||
          metaStatus.availablePixels.length > 0) && (
          <div className="mt-5 space-y-3 rounded-md border border-[#A8E6C1]/25 bg-[#0B0D0B] p-4">
            <p className="text-xs font-semibold text-[#A8E6C1]">Select Active Meta Assets</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Field label="Business Portfolio">
                <select
                  value={selectedBusinessId}
                  onChange={(e) => setSelectedBusinessId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">None selected</option>
                  {metaStatus.availableBusinesses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.id})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Facebook Page">
                <select
                  value={selectedPageId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setSelectedPageId(pid);
                    const matched = metaStatus.availablePages.find((p) => p.id === pid);
                    if (matched?.instagramAccountId) {
                      setSelectedIgId(matched.instagramAccountId);
                    }
                  }}
                  className={inputCls}
                >
                  <option value="">None selected</option>
                  {metaStatus.availablePages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.id})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Instagram Professional">
                <select
                  value={selectedIgId}
                  onChange={(e) => setSelectedIgId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">None linked</option>
                  {igOptions.map((ig) => (
                    <option key={ig.id} value={ig.id}>
                      {ig.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Ad Account">
                <select
                  value={selectedAdAccountId}
                  onChange={(e) => setSelectedAdAccountId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">None selected</option>
                  {metaStatus.availableAdAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.currency || 'BDT'})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Product Catalog">
                <select
                  value={selectedCatalogId}
                  onChange={(e) => setSelectedCatalogId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">None selected</option>
                  {metaStatus.availableCatalogs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.id})
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Meta Pixel / Dataset">
                <select
                  value={selectedPixelId}
                  onChange={(e) => setSelectedPixelId(e.target.value)}
                  className={inputCls}
                >
                  <option value="">None selected</option>
                  {metaStatus.availablePixels.map((px) => (
                    <option key={px.id} value={px.id}>
                      {px.name} ({px.id})
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <button
              type="button"
              onClick={handleSaveAssets}
              disabled={savingAssets}
              className={btnPrimaryCls}
            >
              {savingAssets ? 'Saving...' : 'Save Asset Selection'}
            </button>
          </div>
        )}
      </div>

      {/* Permissions & CAPI Verification */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className={cardCls}>
          <h4 className="font-display text-xl font-medium text-[#F6F2E9]">OAuth Permissions</h4>
          <p className="mt-0.5 text-xs text-[#9C9890]">
            We request only the minimum scopes required for posting, catalog sync, and ads.
          </p>
          <div className="mt-4 space-y-2 text-xs">
            {metaStatus.grantedPermissions.length > 0 && (
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A8E6C1]">
                  Granted ({metaStatus.grantedPermissions.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {metaStatus.grantedPermissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded border border-[#A8E6C1]/30 bg-[#A8E6C1]/10 px-2 py-0.5 font-mono text-[11px] text-[#A8E6C1]"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {metaStatus.missingPermissions.length > 0 && (
              <div className="pt-2">
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  Missing ({metaStatus.missingPermissions.length})
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {metaStatus.missingPermissions.map((perm) => (
                    <span
                      key={perm}
                      className="rounded border border-amber-500/30 bg-amber-950/30 px-2 py-0.5 font-mono text-[11px] text-amber-200"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {metaStatus.grantedPermissions.length === 0 &&
              metaStatus.missingPermissions.length === 0 && (
                <p className="text-[#747B76]">
                  Connect with Meta to inspect granted and missing permissions.
                </p>
              )}
          </div>
        </div>

        <div className={cardCls}>
          <h4 className="font-display text-xl font-medium text-[#F6F2E9]">
            Meta Pixel & Conversions API Test
          </h4>
          <p className="mt-0.5 text-xs text-[#9C9890]">
            Browser Pixel and server CAPI share a deduplication event ID for PageView, ViewContent,
            Search, AddToCart, InitiateCheckout, and Purchase (BDT). Optional email/phone are
            SHA-256 hashed server-side.
          </p>
          <div className="mt-4 space-y-3">
            <Field
              label="Test Event Code (optional)"
              hint="Paste your code from Meta Events Manager → Test Events"
            >
              <input
                value={testCode}
                onChange={(e) => setTestCode(e.target.value)}
                placeholder="e.g. TEST12345"
                className={inputCls}
              />
            </Field>
            <button
              type="button"
              onClick={handleCapiTest}
              disabled={testingCapi}
              className={btnPrimaryCls}
            >
              <Send className="h-3.5 w-3.5" />
              <span>{testingCapi ? 'Sending...' : 'Send Real CAPI Test Event'}</span>
            </button>
            {capiResult && (
              <p className="rounded border border-white/[0.1] bg-[#0B0D0B] p-2.5 text-xs text-[#D8DDD9]">
                {capiResult}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. ORGANIC SOCIAL MEDIA POST MANAGER (NO FAKE SHOP NOW ON ORGANIC POSTS)
 * ============================================================================ */
export function OrganicSocialManagerModule({
  socialPosts,
  products,
  offers,
  metaStatus,
  onRefresh,
  notify,
}: {
  socialPosts: SocialPost[];
  products: Product[];
  offers: Offer[];
  metaStatus: MetaConnectionStatus;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<SocialPost> | null>(null);
  const [saving, setSaving] = useState(false);
  const [publishingId, setPublishingId] = useState<string | null>(null);

  const activeOffers = useMemo(
    () => offers.filter((o) => o.active && !isOfferExpired(o)),
    [offers],
  );

  const startNewPost = () => {
    setEditing({
      platform: 'facebook',
      platforms: ['facebook', 'instagram'],
      sourceType: 'custom',
      productIds: [],
      title: '',
      caption: '',
      hashtags: '#TursaSports #FootballJersey #BangladeshFootball',
      destinationUrl: `${window.location.origin}/#/shop`,
      storyLinkStickerUrl: '',
      mediaUrl: '',
      mediaKind: 'image',
      format: 'post',
      status: 'draft',
    });
  };

  const togglePlatform = (p: 'facebook' | 'instagram') => {
    if (!editing) return;
    const current = editing.platforms || [];
    const next = current.includes(p) ? current.filter((x) => x !== p) : [...current, p];
    setEditing({
      ...editing,
      platforms: next,
      platform: next[0] || editing.platform || 'facebook',
    });
  };

  const generateFromSource = () => {
    if (!editing) return;
    const origin = window.location.origin;
    if (editing.sourceType === 'product' && editing.productIds?.length) {
      const p = products.find((item) => item.id === editing.productIds?.[0]);
      if (!p) {
        notify('Select a product first.', true);
        return;
      }
      const generated = buildProductSocialCopy(p, origin);
      setEditing({
        ...editing,
        title: editing.title || `${p.clubOrNation} ${p.name}`,
        caption: generated.caption,
        hashtags: generated.hashtags,
        destinationUrl: generated.url,
        storyLinkStickerUrl: generated.url,
        mediaUrl: editing.mediaUrl || p.images[0] || '',
        mediaKind: 'image',
      });
      notify('Caption and hashtags populated from live product details.');
      return;
    }
    if (editing.sourceType === 'offer' && editing.offerId) {
      const o = activeOffers.find((item) => item.id === editing.offerId);
      if (!o) {
        notify('Select an active, non-expired offer first.', true);
        return;
      }
      const generated = buildOfferSocialCopy(o, origin);
      setEditing({
        ...editing,
        title: editing.title || o.title,
        caption: generated.caption,
        hashtags: generated.hashtags,
        destinationUrl: generated.url,
        storyLinkStickerUrl: generated.url,
        mediaUrl: editing.mediaUrl || o.bannerUrl || '',
        mediaKind: 'image',
      });
      notify('Caption and hashtags populated from active offer details.');
      return;
    }
    notify('Pick a product or active offer to auto-fill caption copy.', true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.saveSocialPost(editing);
      setEditing(null);
      await onRefresh();
      notify('Social post saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setSaving(false);
    }
  };

  const handlePublishNow = async (post: SocialPost) => {
    if (
      !window.confirm(
        `Publish "${post.title}" now to ${(post.platforms?.length ? post.platforms : [post.platform]).join(', ')} via Meta Graph API?`,
      )
    ) {
      return;
    }
    setPublishingId(post.id);
    try {
      const res = await api.publishSocialPost(post.id);
      await onRefresh();
      notify(res.message, !res.published);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Publish failed.', true);
    } finally {
      setPublishingId(null);
    }
  };

  const hasIgSelected = Boolean(
    editing && ((editing.platforms || []).includes('instagram') || editing.platform === 'instagram'),
  );

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
              Organic Social Post Manager ({socialPosts.length})
            </h3>
            <p className="text-xs text-[#9C9890]">
              Create, preview, schedule, and publish organic posts directly to your connected
              Facebook Page & Instagram Professional account.
            </p>
          </div>
          <button type="button" onClick={startNewPost} className={`${btnPrimaryCls} min-h-[40px]`}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Organic Post</span>
          </button>
        </div>

        {/* Honest Instagram Link Limitation Notice */}
        <div className="mb-5 flex items-start gap-2.5 rounded-md border border-white/[0.1] bg-[#0B0D0B] p-3 text-xs text-[#C8CFCB]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <p>
            <strong className="text-[#F6F2E9]">Organic Post Notice:</strong> Instagram does not
            support clickable links inside feed captions, and organic Facebook/Instagram posts do
            not display paid &ldquo;Shop Now&rdquo; CTA buttons. Add a Story link sticker URL for
            Instagram Stories, or use Paid Meta Ads for clickable Shop Now buttons.
          </p>
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="mb-6 grid grid-cols-1 gap-6 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-4 sm:p-5 xl:grid-cols-12"
          >
            <div className="space-y-3 xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded border border-white/[0.14] bg-white/[0.05] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A8E6C1]">
                  Organic Post
                </span>
                <button
                  type="button"
                  onClick={generateFromSource}
                  className={btnSecondaryCls}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#A8E6C1]" />
                  <span>Auto-Fill Copy from Selection</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Post Title *">
                  <input
                    required
                    value={editing.title || ''}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                    placeholder="e.g. Barcelona 24/25 Restock"
                    className={inputCls}
                  />
                </Field>
                <Field label="Format">
                  <select
                    value={editing.format || 'post'}
                    onChange={(e) =>
                      setEditing({ ...editing, format: e.target.value as SocialPost['format'] })
                    }
                    className={inputCls}
                  >
                    <option value="post">Feed Post</option>
                    <option value="reel">Reel</option>
                    <option value="story">Story</option>
                    <option value="short">Short (manual)</option>
                  </select>
                </Field>
              </div>

              {/* Multi-select Facebook / Instagram + manual platform */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A8AEA9]">
                  Target Platforms
                </span>
                <div className="flex flex-wrap gap-2">
                  {(['facebook', 'instagram'] as const).map((plat) => {
                    const checked = (editing.platforms || []).includes(plat);
                    return (
                      <label
                        key={plat}
                        className={`flex min-h-[38px] cursor-pointer items-center gap-2 rounded-md border px-3 text-xs font-medium capitalize ${
                          checked
                            ? 'border-[#A8E6C1] bg-[#A8E6C1]/15 text-[#F6F2E9]'
                            : 'border-white/[0.12] bg-[#0B0D0B] text-[#9C9890]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePlatform(plat)}
                          className="accent-[#A8E6C1]"
                        />
                        <span>{plat} (Graph API)</span>
                      </label>
                    );
                  })}
                  <select
                    aria-label="Alternative manual platform"
                    value={['tiktok', 'youtube', 'whatsapp'].includes(editing.platform || '') ? editing.platform : ''}
                    onChange={(e) => {
                      const val = e.target.value as SocialPost['platform'] | '';
                      if (val) {
                        setEditing({ ...editing, platform: val, platforms: [] });
                      }
                    }}
                    className="h-[38px] rounded-md border border-white/[0.12] bg-[#0B0D0B] px-2.5 text-xs text-[#D8DDD9]"
                  >
                    <option value="">Manual-only channel...</option>
                    <option value="tiktok">TikTok (Manual)</option>
                    <option value="youtube">YouTube (Manual)</option>
                    <option value="whatsapp">WhatsApp Status (Manual)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Content Source">
                  <select
                    value={editing.sourceType || 'custom'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        sourceType: e.target.value as SocialPost['sourceType'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="custom">Custom Post</option>
                    <option value="product">From Product</option>
                    <option value="offer">From Active Offer</option>
                  </select>
                </Field>
                {editing.sourceType === 'product' && (
                  <Field label="Select Product">
                    <select
                      value={editing.productIds?.[0] || ''}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          productIds: e.target.value ? [e.target.value] : [],
                        })
                      }
                      className={inputCls}
                    >
                      <option value="">Choose jersey...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.clubOrNation} — {p.name} ({formatBDT(p.basePriceBDT)})
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                {editing.sourceType === 'offer' && (
                  <Field label="Select Active Offer">
                    <select
                      value={editing.offerId || ''}
                      onChange={(e) => setEditing({ ...editing, offerId: e.target.value })}
                      className={inputCls}
                    >
                      <option value="">Choose active offer...</option>
                      {activeOffers.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.title} ({formatOfferDiscountLabel(o)})
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
              </div>

              <Field label="Caption *">
                <textarea
                  required
                  rows={4}
                  value={editing.caption || ''}
                  onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
                  className={textareaCls}
                />
              </Field>
              <Field label="Hashtags">
                <input
                  value={editing.hashtags || ''}
                  onChange={(e) => setEditing({ ...editing, hashtags: e.target.value })}
                  className={inputCls}
                />
              </Field>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Website Link (FB link / reference)">
                  <input
                    value={editing.destinationUrl || ''}
                    onChange={(e) => setEditing({ ...editing, destinationUrl: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                {hasIgSelected && (
                  <Field
                    label="Instagram Story Link Sticker URL"
                    hint="Instagram feed captions are not clickable"
                  >
                    <input
                      value={editing.storyLinkStickerUrl || ''}
                      onChange={(e) =>
                        setEditing({ ...editing, storyLinkStickerUrl: e.target.value })
                      }
                      placeholder="https://.../product/..."
                      className={inputCls}
                    />
                  </Field>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Media Upload (Image / Video)">
                  <div className="flex gap-2">
                    <input
                      value={editing.mediaUrl || ''}
                      onChange={(e) => setEditing({ ...editing, mediaUrl: e.target.value })}
                      placeholder="https://... or upload"
                      className={inputCls}
                    />
                    <MediaUploader
                      label="Upload"
                      allowVideo
                      onUploaded={(url) =>
                        setEditing({
                          ...editing,
                          mediaUrl: url,
                          mediaKind: /\.(mp4|webm)(\?|$)/i.test(url) ? 'video' : 'image',
                        })
                      }
                      onError={(m) => notify(m, true)}
                    />
                  </div>
                </Field>
                <Field label="Schedule Time (optional)">
                  <input
                    type="datetime-local"
                    value={editing.scheduledFor ? editing.scheduledFor.slice(0, 16) : ''}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        scheduledFor: e.target.value
                          ? new Date(e.target.value).toISOString()
                          : undefined,
                        status: e.target.value ? 'scheduled' : 'draft',
                      })
                    }
                    className={inputCls}
                  />
                </Field>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <button type="submit" disabled={saving} className={`${btnPrimaryCls} min-h-[40px]`}>
                  {saving ? 'Saving...' : editing.scheduledFor ? 'Save Scheduled Post' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className={`${btnSecondaryCls} min-h-[40px]`}
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Live Organic Post Mockup Preview */}
            <div className="xl:col-span-5">
              <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9C9890]">
                <Eye className="h-3.5 w-3.5 text-[#A8E6C1]" />
                <span>Organic Post Preview (No Shop Now Button)</span>
              </p>
              <div className="overflow-hidden rounded-lg border border-white/[0.12] bg-[#0B0D0B]">
                <div className="flex items-center justify-between border-b border-white/[0.08] px-3.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#A8E6C1] text-xs font-black text-[#0A0B0A]">
                      TS
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#F6F2E9]">
                        {metaStatus.pageName || 'TURSA SPORTS'}
                      </p>
                      <p className="text-[10px] text-[#747B76]">
                        Organic {(editing.platforms?.length ? editing.platforms : [editing.platform]).join(' + ')} · {editing.format || 'post'}
                      </p>
                    </div>
                  </div>
                </div>
                {editing.mediaUrl ? (
                  editing.mediaKind === 'video' ? (
                    <video
                      src={editing.mediaUrl}
                      controls
                      className="max-h-64 w-full bg-black object-cover"
                    />
                  ) : (
                    <img
                      src={editing.mediaUrl}
                      alt={editing.title || 'Post preview'}
                      className="max-h-64 w-full object-cover"
                    />
                  )
                ) : (
                  <div className="flex h-44 items-center justify-center bg-[#121512] text-xs text-[#68706A]">
                    Upload image or video to preview
                  </div>
                )}
                <div className="space-y-2 p-3.5 text-xs">
                  <p className="whitespace-pre-wrap text-[#E4E7E4]">
                    {editing.caption || 'Your post caption will appear here...'}
                  </p>
                  {editing.hashtags && (
                    <p className="text-[#A8E6C1]/85">{editing.hashtags}</p>
                  )}
                  {hasIgSelected && editing.storyLinkStickerUrl && (
                    <p className="rounded border border-white/[0.1] bg-[#141714] px-2 py-1 text-[11px] text-[#C8CFCB]">
                      IG Story Sticker: {editing.storyLinkStickerUrl}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </form>
        )}

        {/* Post List */}
        <div className="space-y-3">
          {socialPosts.map((post) => {
            const canApiPublish =
              (post.platforms?.some((p) => p === 'facebook' || p === 'instagram') ?? false) ||
              post.platform === 'facebook' ||
              post.platform === 'instagram';
            return (
              <div
                key={post.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded border border-white/[0.14] bg-white/[0.05] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#C8CFCB]">
                      {(post.platforms?.length ? post.platforms : [post.platform]).join(' + ')}
                    </span>
                    <span className="text-sm font-semibold text-[#F6F2E9]">{post.title}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        post.status === 'published'
                          ? 'bg-[#A8E6C1]/15 text-[#A8E6C1]'
                          : post.status === 'failed'
                            ? 'bg-red-950/50 text-red-300'
                            : post.status === 'scheduled'
                              ? 'bg-blue-950/50 text-blue-300'
                              : 'bg-white/[0.06] text-[#A8AEA9]'
                      }`}
                    >
                      {post.status}
                    </span>
                  </div>
                  <p className="line-clamp-2 text-xs text-[#9C9890]">{post.caption}</p>
                  {post.scheduledFor && (
                    <p className="font-mono text-[11px] text-[#747B76]">
                      Scheduled: {post.scheduledFor.slice(0, 16).replace('T', ' ')}
                    </p>
                  )}
                  {post.lastError && (
                    <p className="text-[11px] text-red-300">Error: {post.lastError}</p>
                  )}
                  {post.publishResults && post.publishResults.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {post.publishResults.map((pr, idx) => (
                        <span
                          key={`${pr.platform}-${idx}`}
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                            pr.status === 'published'
                              ? 'border-[#A8E6C1]/30 text-[#A8E6C1]'
                              : pr.status === 'failed'
                                ? 'border-red-500/30 text-red-300'
                                : 'border-white/[0.12] text-[#9C9890]'
                          }`}
                        >
                          {pr.platform}: {pr.status}
                          {pr.externalPostId ? ` (${pr.externalPostId})` : ''}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {canApiPublish && post.status !== 'published' && (
                    <button
                      type="button"
                      disabled={publishingId === post.id || !metaStatus.oauthConnected}
                      onClick={() => handlePublishNow(post)}
                      className={btnPrimaryCls}
                      title={
                        metaStatus.oauthConnected
                          ? 'Publish directly via Meta Graph API'
                          : 'Connect Meta account first'
                      }
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>{publishingId === post.id ? 'Publishing...' : 'Publish Now'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => copyText(`${post.caption}\n\n${post.hashtags}`, 'Post caption', notify)}
                    className={btnSecondaryCls}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(post)}
                    className={btnSecondaryCls}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteSocialPost(post.id);
                      await onRefresh();
                      notify('Post deleted.');
                    }}
                    className={btnDangerCls}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {socialPosts.length === 0 && (
            <p className="py-8 text-center text-xs text-[#747B76]">
              No organic posts yet. Create one from a product, an active offer, or custom artwork.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. PAID META ADVERTISING MANAGER (OWNER APPROVAL + REAL REACH ESTIMATE)
 * ============================================================================ */
export function MetaAdsManagerModule({
  adCampaigns,
  metaStatus,
  products,
  offers,
  initialDraft,
  onClearDraft,
  onRefresh,
  notify,
}: {
  adCampaigns: AdCampaign[];
  metaStatus: MetaConnectionStatus;
  products: Product[];
  offers: Offer[];
  initialDraft: Partial<AdCampaign> | null;
  onClearDraft: () => void;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<AdCampaign> | null>(null);
  const [ownerApproved, setOwnerApproved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reachEst, setReachEst] = useState<{
    checked: boolean;
    available: boolean;
    lowerBound?: number;
    upperBound?: number;
    reason?: string;
  } | null>(null);
  const [checkingReach, setCheckingReach] = useState(false);

  const activeOffers = useMemo(
    () => offers.filter((o) => o.active && !isOfferExpired(o)),
    [offers],
  );

  useEffect(() => {
    if (initialDraft) {
      setEditing(initialDraft);
      setOwnerApproved(false);
      setReachEst(null);
      onClearDraft();
    }
  }, [initialDraft, onClearDraft]);

  const startNewCampaign = () => {
    setOwnerApproved(false);
    setReachEst(null);
    setEditing({
      name: '',
      objective: 'SALES',
      sourceType: 'product',
      adFormat: 'single_image',
      headline: '',
      primaryText: '',
      description: 'Cash on Delivery across Bangladesh · TURSA SPORTS',
      ctaType: 'SHOP_NOW',
      destinationUrl: `${window.location.origin}/#/shop`,
      mediaUrl: '',
      mediaKind: 'image',
      targetingRegions: ['BD'],
      ageMin: 18,
      ageMax: 35,
      placements: ['facebook_feed', 'instagram_feed', 'instagram_stories', 'instagram_reels'],
      budgetType: 'daily',
      dailyBudgetBDT: 500,
      status: 'draft',
    });
  };

  const applyProductToDraft = (productId: string) => {
    const p = products.find((x) => x.id === productId);
    if (!p || !editing) return;
    const copy = buildProductSocialCopy(p, window.location.origin);
    setEditing({
      ...editing,
      sourceType: 'product',
      sourceId: p.id,
      productIds: [p.id],
      name: editing.name || `Promote: ${p.clubOrNation} ${p.name}`,
      headline: `${p.clubOrNation} ${p.name} — ${formatBDT(p.basePriceBDT)}`,
      primaryText: copy.caption,
      description:
        copy.discountPct > 0
          ? `Save ${copy.discountPct}% · COD Across Bangladesh`
          : 'Premium Quality · COD Across Bangladesh',
      ctaType: 'SHOP_NOW',
      destinationUrl: copy.url,
      mediaUrl: p.images[0] || '',
      mediaKind: 'image',
    });
  };

  const applyOfferToDraft = (offerId: string) => {
    const o = activeOffers.find((x) => x.id === offerId);
    if (!o || !editing) return;
    const copy = buildOfferSocialCopy(o, window.location.origin);
    setEditing({
      ...editing,
      sourceType: 'offer',
      sourceId: o.id,
      offerId: o.id,
      name: editing.name || `Offer Ad: ${o.title}`,
      headline: `${o.title} (${formatOfferDiscountLabel(o)})`,
      primaryText: copy.caption,
      description: `Valid until ${o.endsAt.slice(0, 10)} · Automatic checkout discount`,
      ctaType: 'SHOP_NOW',
      destinationUrl: copy.url,
      mediaUrl: o.bannerUrl || '',
      mediaKind: 'image',
    });
  };

  const togglePlacement = (p: string) => {
    if (!editing) return;
    const cur = editing.placements || [];
    const next = cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p];
    setEditing({ ...editing, placements: next });
  };

  const handleCheckReach = async () => {
    if (!editing) return;
    setCheckingReach(true);
    try {
      const res = await api.getMetaReachEstimate({
        regions: editing.targetingRegions || ['BD'],
        ageMin: editing.ageMin || 18,
        ageMax: editing.ageMax || 35,
        objective: editing.objective || 'SALES',
      });
      setReachEst({ checked: true, ...res });
    } catch (err) {
      setReachEst({
        checked: true,
        available: false,
        reason: err instanceof Error ? err.message : 'Unable to fetch reach estimate.',
      });
    } finally {
      setCheckingReach(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api.saveAdCampaign({ ...editing, ownerApproved });
      setEditing(null);
      setOwnerApproved(false);
      await onRefresh();
      notify('Ad campaign draft saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async (c: AdCampaign) => {
    if (
      !window.confirm(
        `Approve and submit "${c.name}" to Meta Ads Manager? It will be created in PAUSED state so no budget spends until you explicitly Resume it.`,
      )
    ) {
      return;
    }
    setBusyId(c.id);
    try {
      const res = await api.publishAdCampaign(c.id, true);
      await onRefresh();
      notify(res.message, !res.published);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Publish failed.', true);
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (c: AdCampaign, action: 'pause' | 'resume' | 'stop') => {
    if (action === 'resume') {
      if (
        !window.confirm(
          `CONFIRM SPEND: Resume "${c.name}" on Meta? Daily budget is ${formatBDT(c.dailyBudgetBDT)}.`,
        )
      ) {
        return;
      }
    }
    setBusyId(c.id);
    try {
      const res = await api.updateAdCampaignStatus(c.id, action, action === 'resume');
      await onRefresh();
      notify(res.message);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Status update failed.', true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
              Paid Meta Advertising Manager ({adCampaigns.length})
            </h3>
            <p className="text-xs text-[#9C9890]">
              All campaigns require Owner approval, are created in{' '}
              <strong className="text-[#F6F2E9]">PAUSED</strong> status, and never spend budget
              without explicit confirmation.
            </p>
          </div>
          <button type="button" onClick={startNewCampaign} className={`${btnPrimaryCls} min-h-[40px]`}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Ad Campaign</span>
          </button>
        </div>

        {editing && (
          <form
            onSubmit={handleSave}
            className="mb-6 grid grid-cols-1 gap-6 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-4 sm:p-5 xl:grid-cols-12"
          >
            <div className="space-y-3 xl:col-span-7">
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#A8E6C1]/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A8E6C1]">
                  Paid Meta Ad (Sponsored)
                </span>
                {metaStatus.websiteDestinationOnly && (
                  <span className="text-[11px] text-[#9C9890]">Website Destination (BD)</span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Campaign Name *">
                  <input
                    required
                    value={editing.name || ''}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Objective">
                  <select
                    value={editing.objective || 'SALES'}
                    onChange={(e) =>
                      setEditing({ ...editing, objective: e.target.value as AdObjective })
                    }
                    className={inputCls}
                  >
                    <option value="SALES">Sales (Conversions)</option>
                    <option value="TRAFFIC">Traffic (Website Visits)</option>
                    <option value="AWARENESS">Awareness</option>
                    <option value="LEADS">Leads</option>
                  </select>
                </Field>
                <Field label="Ad Source">
                  <select
                    value={editing.sourceType || 'product'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        sourceType: e.target.value as AdCampaign['sourceType'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="product">Product</option>
                    <option value="offer">Active Offer</option>
                    <option value="custom">Custom</option>
                  </select>
                </Field>
                {editing.sourceType === 'product' && (
                  <Field label="Load Product Details">
                    <select
                      value={editing.productIds?.[0] || ''}
                      onChange={(e) => applyProductToDraft(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Select jersey...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.clubOrNation} {p.name} ({p.stock > 0 ? `${p.stock} in stock` : 'OUT OF STOCK'})
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
                {editing.sourceType === 'offer' && (
                  <Field label="Load Active Offer">
                    <select
                      value={editing.offerId || ''}
                      onChange={(e) => applyOfferToDraft(e.target.value)}
                      className={inputCls}
                    >
                      <option value="">Select active offer...</option>
                      {activeOffers.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.title} ({formatOfferDiscountLabel(o)})
                        </option>
                      ))}
                    </select>
                  </Field>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Creative Format">
                  <select
                    value={editing.adFormat || 'single_image'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        adFormat: e.target.value as AdCampaign['adFormat'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="single_image">Single Image</option>
                    <option value="video">Video</option>
                    <option value="carousel">Carousel</option>
                  </select>
                </Field>
                <Field label="Budget Type">
                  <select
                    value={editing.budgetType || 'daily'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        budgetType: e.target.value as 'daily' | 'lifetime',
                      })
                    }
                    className={inputCls}
                  >
                    <option value="daily">Daily Budget</option>
                    <option value="lifetime">Lifetime Budget</option>
                  </select>
                </Field>
                <Field
                  label={
                    editing.budgetType === 'lifetime' ? 'Total Budget (৳) *' : 'Daily Budget (৳) *'
                  }
                >
                  <input
                    required
                    type="number"
                    min={100}
                    value={
                      editing.budgetType === 'lifetime'
                        ? (editing.totalBudgetBDT ?? editing.dailyBudgetBDT ?? 3000)
                        : (editing.dailyBudgetBDT ?? 500)
                    }
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setEditing(
                        editing.budgetType === 'lifetime'
                          ? { ...editing, totalBudgetBDT: val, dailyBudgetBDT: val }
                          : { ...editing, dailyBudgetBDT: val },
                      );
                    }}
                    className={inputCls}
                  />
                </Field>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Field label="Target Regions (comma-sep)">
                  <input
                    value={(editing.targetingRegions || ['BD']).join(', ')}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        targetingRegions: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="BD, Dhaka"
                    className={inputCls}
                  />
                </Field>
                <Field label="Min Age">
                  <input
                    type="number"
                    min={13}
                    max={65}
                    value={editing.ageMin ?? 18}
                    onChange={(e) => setEditing({ ...editing, ageMin: Number(e.target.value) })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Max Age">
                  <input
                    type="number"
                    min={18}
                    max={65}
                    value={editing.ageMax ?? 35}
                    onChange={(e) => setEditing({ ...editing, ageMax: Number(e.target.value) })}
                    className={inputCls}
                  />
                </Field>
              </div>

              {/* Placements */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A8AEA9]">
                  Placements
                </span>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: 'facebook_feed', label: 'FB Feed' },
                    { key: 'instagram_feed', label: 'IG Feed' },
                    { key: 'facebook_stories', label: 'FB Stories' },
                    { key: 'instagram_stories', label: 'IG Stories' },
                    { key: 'instagram_reels', label: 'IG Reels' },
                    { key: 'facebook_reels', label: 'FB Reels' },
                  ].map((pl) => {
                    const checked = (editing.placements || []).includes(pl.key);
                    return (
                      <label
                        key={pl.key}
                        className={`flex cursor-pointer items-center gap-1.5 rounded border px-2.5 py-1.5 text-xs ${
                          checked
                            ? 'border-[#A8E6C1] bg-[#A8E6C1]/15 text-[#F6F2E9]'
                            : 'border-white/[0.12] bg-[#0B0D0B] text-[#9C9890]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePlacement(pl.key)}
                          className="accent-[#A8E6C1]"
                        />
                        <span>{pl.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Headline *">
                  <input
                    required
                    value={editing.headline || ''}
                    onChange={(e) => setEditing({ ...editing, headline: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="CTA Button">
                  <select
                    value={editing.ctaType || 'SHOP_NOW'}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        ctaType: e.target.value as AdCampaign['ctaType'],
                      })
                    }
                    className={inputCls}
                  >
                    <option value="SHOP_NOW">Shop Now</option>
                    <option value="ORDER_NOW">Order Now</option>
                    <option value="LEARN_MORE">Learn More</option>
                    <option value="SEND_MESSAGE">Send Message</option>
                  </select>
                </Field>
              </div>

              <Field label="Primary Text *">
                <textarea
                  required
                  rows={3}
                  value={editing.primaryText || ''}
                  onChange={(e) => setEditing({ ...editing, primaryText: e.target.value })}
                  className={textareaCls}
                />
              </Field>
              <Field label="Link Description">
                <input
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Exact Destination URL *">
                <input
                  required
                  value={editing.destinationUrl || ''}
                  onChange={(e) => setEditing({ ...editing, destinationUrl: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Creative Media (Image / Video)">
                <div className="flex gap-2">
                  <input
                    value={editing.mediaUrl || ''}
                    onChange={(e) => setEditing({ ...editing, mediaUrl: e.target.value })}
                    className={inputCls}
                  />
                  <MediaUploader
                    label="Upload"
                    allowVideo
                    onUploaded={(url) =>
                      setEditing({
                        ...editing,
                        mediaUrl: url,
                        mediaKind: /\.(mp4|webm)(\?|$)/i.test(url) ? 'video' : 'image',
                      })
                    }
                    onError={(m) => notify(m, true)}
                  />
                </div>
              </Field>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Start Date">
                  <input
                    type="date"
                    value={editing.startDate ? editing.startDate.slice(0, 10) : ''}
                    onChange={(e) =>
                      setEditing({ ...editing, startDate: e.target.value || undefined })
                    }
                    className={inputCls}
                  />
                </Field>
                <Field label="End Date">
                  <input
                    type="date"
                    value={editing.endDate ? editing.endDate.slice(0, 10) : ''}
                    onChange={(e) =>
                      setEditing({ ...editing, endDate: e.target.value || undefined })
                    }
                    className={inputCls}
                  />
                </Field>
              </div>

              {/* Explicit Owner Approval Checkbox */}
              <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[#A8E6C1]/30 bg-[#A8E6C1]/5 p-3 text-xs text-[#E4E7E4]">
                <input
                  type="checkbox"
                  checked={ownerApproved}
                  onChange={(e) => setOwnerApproved(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#A8E6C1]"
                />
                <span>
                  <strong className="text-[#F6F2E9]">Owner Approval:</strong> I reviewed the
                  creative, destination URL, audience, and budget. Any submission to Meta will be
                  created <strong>PAUSED</strong> until I explicitly resume it.
                </span>
              </label>

              <div className="flex flex-wrap gap-2 pt-1">
                <button type="submit" disabled={saving} className={`${btnPrimaryCls} min-h-[40px]`}>
                  {saving ? 'Saving...' : 'Save Ad Draft'}
                </button>
                <button
                  type="button"
                  onClick={handleCheckReach}
                  disabled={checkingReach}
                  className={`${btnSecondaryCls} min-h-[40px]`}
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checkingReach ? 'animate-spin' : ''}`} />
                  <span>Check Real Reach Estimate</span>
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className={`${btnSecondaryCls} min-h-[40px]`}
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Live Sponsored Feed Ad Preview + Real Reach */}
            <div className="space-y-4 xl:col-span-5">
              <div>
                <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9C9890]">
                  <Eye className="h-3.5 w-3.5 text-[#A8E6C1]" />
                  <span>Sponsored Ad Preview</span>
                </p>
                <div className="overflow-hidden rounded-lg border border-white/[0.14] bg-[#0B0D0B]">
                  <div className="flex items-center gap-2 border-b border-white/[0.08] px-3.5 py-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#A8E6C1] text-xs font-black text-[#0A0B0A]">
                      TS
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#F6F2E9]">
                        {metaStatus.pageName || 'TURSA SPORTS'}
                      </p>
                      <p className="text-[10px] text-[#747B76]">Sponsored · {editing.objective}</p>
                    </div>
                  </div>
                  <p className="whitespace-pre-wrap px-3.5 py-2.5 text-xs text-[#E4E7E4]">
                    {editing.primaryText || 'Primary ad copy preview...'}
                  </p>
                  {editing.mediaUrl ? (
                    editing.mediaKind === 'video' ? (
                      <video
                        src={editing.mediaUrl}
                        controls
                        className="max-h-60 w-full bg-black object-cover"
                      />
                    ) : (
                      <img
                        src={editing.mediaUrl}
                        alt={editing.headline || 'Ad preview'}
                        className="max-h-60 w-full object-cover"
                      />
                    )
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-[#121512] text-xs text-[#68706A]">
                      Ad creative preview
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] bg-[#141714] px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#F6F2E9]">
                        {editing.headline || 'Ad headline'}
                      </p>
                      <p className="truncate text-[11px] text-[#9C9890]">
                        {editing.description || 'tursasports.com'}
                      </p>
                    </div>
                    <span className="shrink-0 rounded bg-[#A8E6C1] px-3 py-1.5 text-[11px] font-bold uppercase text-[#0A0B0A]">
                      {(editing.ctaType || 'SHOP_NOW').replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Real Meta Reach Estimate Card */}
              <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3.5 text-xs">
                <p className="font-semibold text-[#F6F2E9]">Meta Estimated Audience Reach</p>
                {!reachEst ? (
                  <p className="mt-1 text-[#747B76]">
                    Click &ldquo;Check Real Reach Estimate&rdquo; to query Meta&apos;s delivery
                    estimate. We never display fabricated reach numbers.
                  </p>
                ) : reachEst.available && reachEst.lowerBound !== undefined ? (
                  <p className="mt-1 font-mono text-sm font-bold text-[#A8E6C1]">
                    {reachEst.lowerBound.toLocaleString()} –{' '}
                    {(reachEst.upperBound ?? reachEst.lowerBound).toLocaleString()} accounts
                  </p>
                ) : (
                  <p className="mt-1 text-amber-300">
                    Unavailable: {reachEst.reason || 'Connect Meta Ad Account to retrieve real reach estimates.'}
                  </p>
                )}
              </div>
            </div>
          </form>
        )}

        {/* Campaigns List */}
        <div className="space-y-3">
          {adCampaigns.map((c) => {
            const linkedOffer = c.offerId ? offers.find((o) => o.id === c.offerId) : undefined;
            const expiredOffer = Boolean(linkedOffer && isOfferExpired(linkedOffer));
            return (
              <div
                key={c.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#F6F2E9]">{c.name}</span>
                    <span className="rounded border border-white/[0.12] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[#C8CFCB]">
                      {c.objective}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                        c.status === 'published'
                          ? 'bg-[#A8E6C1]/15 text-[#A8E6C1]'
                          : c.status === 'failed'
                            ? 'bg-red-950/50 text-red-300'
                            : c.status === 'paused' || c.status === 'stopped'
                              ? 'bg-amber-950/50 text-amber-300'
                              : 'bg-white/[0.06] text-[#A8AEA9]'
                      }`}
                    >
                      {c.status}
                    </span>
                    {expiredOffer && (
                      <span className="rounded bg-red-950/50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-300">
                        Offer Expired
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#9C9890]">
                    {c.budgetType === 'lifetime' ? 'Lifetime' : 'Daily'}:{' '}
                    <strong className="font-mono text-[#F6F2E9]">
                      {formatBDT(c.budgetType === 'lifetime' ? c.totalBudgetBDT || c.dailyBudgetBDT : c.dailyBudgetBDT)}
                    </strong>{' '}
                    · CTA: {c.ctaType.replace(/_/g, ' ')} · Regions:{' '}
                    {(c.targetingRegions || []).join(', ')}
                  </p>
                  {(c.metaCampaignId || c.metaAdSetId || c.metaAdId) && (
                    <p className="font-mono text-[10px] text-[#747B76]">
                      {c.metaCampaignId ? `Camp:${c.metaCampaignId} ` : ''}
                      {c.metaAdSetId ? `Set:${c.metaAdSetId} ` : ''}
                      {c.metaAdId ? `Ad:${c.metaAdId}` : ''}
                    </p>
                  )}
                  {c.lastError && <p className="text-[11px] text-red-300">Error: {c.lastError}</p>}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {!c.metaAdId && c.status !== 'stopped' && (
                    <button
                      type="button"
                      disabled={busyId === c.id || expiredOffer}
                      onClick={() => handlePublish(c)}
                      className={btnPrimaryCls}
                      title={
                        expiredOffer
                          ? 'Expired offers cannot be published'
                          : 'Create campaign on Meta in PAUSED state'
                      }
                    >
                      <Megaphone className="h-3.5 w-3.5" />
                      <span>{busyId === c.id ? 'Submitting...' : 'Publish (PAUSED)'}</span>
                    </button>
                  )}
                  {c.metaCampaignId && c.status === 'published' && (
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => handleStatusChange(c, 'pause')}
                      className={btnSecondaryCls}
                    >
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause</span>
                    </button>
                  )}
                  {c.metaCampaignId && c.status === 'paused' && (
                    <button
                      type="button"
                      disabled={busyId === c.id || expiredOffer}
                      onClick={() => handleStatusChange(c, 'resume')}
                      className={btnPrimaryCls}
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>Resume</span>
                    </button>
                  )}
                  {c.metaCampaignId && c.status !== 'stopped' && (
                    <button
                      type="button"
                      disabled={busyId === c.id}
                      onClick={() => handleStatusChange(c, 'stop')}
                      className={btnSecondaryCls}
                    >
                      <Square className="h-3 w-3" />
                      <span>Stop</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(c);
                      setOwnerApproved(Boolean(c.ownerApproved));
                      setReachEst(null);
                    }}
                    className={btnSecondaryCls}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.deleteAdCampaign(c.id);
                      await onRefresh();
                      notify('Ad campaign deleted.');
                    }}
                    className={btnDangerCls}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
          {adCampaigns.length === 0 && (
            <p className="py-8 text-center text-xs text-[#747B76]">
              No ad campaigns yet. Click &ldquo;Promote&rdquo; on any product or active offer, or
              create a new campaign above.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4. AUTOMATIC PRODUCT CATALOG SYNC (LIVE CSV/JSON FEEDS + META BATCH SYNC)
 * ============================================================================ */
export function CatalogSyncModule({
  metaStatus,
  products,
  onRefresh,
  notify,
}: {
  metaStatus: MetaConnectionStatus;
  products: Product[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [syncing, setSyncing] = useState(false);
  const cs = metaStatus.catalogSync;
  const csvUrl = cs?.feedCsvUrl || `${window.location.origin}/api/catalog/meta-feed.csv`;
  const jsonUrl = cs?.feedJsonUrl || `${window.location.origin}/api/catalog/meta-feed.json`;

  const handleSync = async () => {
    setSyncing(true);
    try {
      const res = await api.syncMetaCatalog();
      await onRefresh();
      notify(res.message, res.mode === 'failed');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Catalog sync failed.', true);
    } finally {
      setSyncing(false);
    }
  };

  const missingImageCount = products.filter((p) => p.active && !p.images.length).length;

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-[#A8E6C1]" />
              <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
                Meta Product Catalog Sync
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#9C9890]">
              Live product feeds follow Meta Commerce specification (BDT pricing, sale_price,
              accurate in-stock / out-of-stock status, and direct product URLs).
            </p>
          </div>
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className={`${btnPrimaryCls} min-h-[42px]`}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>{syncing ? 'Syncing...' : 'Sync Catalog with Meta Now'}</span>
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#747B76]">Active Products</p>
            <p className="mt-1 font-mono text-xl font-bold text-[#F6F2E9]">
              {cs?.totalProducts ?? products.filter((p) => p.active).length}
            </p>
          </div>
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#747B76]">In Stock</p>
            <p className="mt-1 font-mono text-xl font-bold text-[#A8E6C1]">
              {cs?.inStockCount ?? products.filter((p) => p.active && p.stock > 0).length}
            </p>
          </div>
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#747B76]">Out of Stock</p>
            <p className="mt-1 font-mono text-xl font-bold text-amber-300">
              {cs?.outOfStockCount ?? products.filter((p) => p.active && p.stock <= 0).length}
            </p>
          </div>
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3">
            <p className="text-[10px] uppercase tracking-wider text-[#747B76]">Sync Status</p>
            <p className={`mt-1 text-sm font-semibold ${cs?.pendingChanges ? 'text-amber-300' : 'text-[#A8E6C1]'}`}>
              {cs?.pendingChanges ? 'Pending Changes' : 'Up to Date'}
            </p>
            <p className="mt-0.5 text-[11px] text-[#747B76]">
              {cs?.lastSyncedAt
                ? `${cs.lastSyncedAt.slice(0, 16).replace('T', ' ')} (${cs.lastMode})`
                : 'Not pushed yet'}
            </p>
          </div>
        </div>

        {cs?.lastError && (
          <div className="mt-4 rounded-md border border-red-500/30 bg-red-950/30 p-3 text-xs text-red-200">
            Last sync error: {cs.lastError}
          </div>
        )}
        {missingImageCount > 0 && (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-950/25 p-3 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              {missingImageCount} active product{missingImageCount > 1 ? 's are' : ' is'} missing
              an image URL. Upload product photos for best Meta Catalog approval.
            </span>
          </div>
        )}

        {/* Feed URLs */}
        <div className="mt-5 space-y-3">
          {[
            { label: 'Meta Scheduled Data Feed (CSV)', url: csvUrl },
            { label: 'Meta Product Feed (JSON)', url: jsonUrl },
          ].map((feed) => (
            <div
              key={feed.label}
              className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3.5"
            >
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A8AEA9]">
                {feed.label}
              </p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <code className="min-w-0 flex-1 break-all rounded border border-white/[0.1] bg-[#121412] px-2.5 py-1.5 font-mono text-[11px] text-[#F6F2E9]">
                  {feed.url}
                </code>
                <button
                  type="button"
                  onClick={() => copyText(feed.url, feed.label, notify)}
                  className={btnSecondaryCls}
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </button>
                <a
                  href={feed.url}
                  target="_blank"
                  rel="noreferrer"
                  className={btnSecondaryCls}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Product Readiness Table */}
      <div className={cardCls}>
        <h4 className="font-display text-xl font-medium text-[#F6F2E9]">Catalog Readiness Check</h4>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[#9C9890]">
              <tr>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Price (BDT)</th>
                <th className="py-2 pr-3">Availability</th>
                <th className="py-2 pr-3">Image</th>
                <th className="py-2">Feed Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {products.map((p) => {
                const hasImg = p.images.length > 0;
                const ready = p.active && hasImg;
                return (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 font-medium text-[#F6F2E9]">
                      {p.clubOrNation} — {p.name}
                    </td>
                    <td className="py-2.5 pr-3 font-mono tabular-nums text-[#D8DDD9]">
                      {formatBDT(p.basePriceBDT)}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          p.stock > 0
                            ? 'bg-[#A8E6C1]/15 text-[#A8E6C1]'
                            : 'bg-red-950/50 text-red-300'
                        }`}
                      >
                        {p.stock > 0 ? 'in stock' : 'out of stock'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-3 text-[#9C9890]">{hasImg ? 'Attached' : 'Missing'}</td>
                    <td className="py-2.5">
                      <span
                        className={
                          ready ? 'text-[#A8E6C1]' : !p.active ? 'text-[#747B76]' : 'text-amber-300'
                        }
                      >
                        {!p.active ? 'Hidden' : ready ? 'Ready' : 'Needs image'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 5. CAMPAIGN ANALYTICS (STRICT SEPARATION: META-REPORTED VS WEBSITE FIRST-PARTY)
 * ============================================================================ */
export function CampaignAnalyticsModule({
  metaStatus,
  analytics,
  notify,
}: {
  metaStatus: MetaConnectionStatus;
  analytics: AnalyticsSummary;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [datePreset, setDatePreset] = useState<
    'last_7d' | 'last_14d' | 'last_30d' | 'last_90d' | 'maximum'
  >('last_30d');
  const [loading, setLoading] = useState(false);
  const [account, setAccount] = useState<MetaInsightsMetrics | null>(metaStatus.insights ?? null);
  const [rows, setRows] = useState<MetaCampaignInsightRow[]>(metaStatus.campaignInsights ?? []);
  const [errorMsg, setErrorMsg] = useState<string | null>(metaStatus.insightsError ?? null);
  const [available, setAvailable] = useState<boolean>(Boolean(metaStatus.insights));

  const fetchInsights = async (
    preset: 'last_7d' | 'last_14d' | 'last_30d' | 'last_90d' | 'maximum',
  ) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getMetaInsights(preset);
      setAvailable(res.available);
      setAccount(res.account);
      setRows(res.campaigns || []);
      if (res.error) setErrorMsg(res.error);
    } catch (err) {
      setAvailable(false);
      const msg = err instanceof Error ? err.message : 'Unable to load Meta insights.';
      setErrorMsg(msg);
      notify(msg, true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (metaStatus.oauthConnected && metaStatus.adAccountId) {
      fetchInsights(datePreset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datePreset]);

  const fmtCurrency = (v: number | undefined, cur = 'BDT') =>
    v === undefined ? 'Unavailable' : `${cur} ${v.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

  return (
    <div className="space-y-6">
      {/* Meta-Reported Results */}
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-[#A8E6C1]" />
              <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
                Meta-Reported Ad Results
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[#9C9890]">
              Live metrics pulled directly from Meta Marketing API. Never fabricated or estimated.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Insights date range"
              value={datePreset}
              onChange={(e) =>
                setDatePreset(
                  e.target.value as 'last_7d' | 'last_14d' | 'last_30d' | 'last_90d' | 'maximum',
                )
              }
              className="h-9 rounded-md border border-white/[0.14] bg-[#0B0D0B] px-3 text-xs text-[#F6F2E9]"
            >
              <option value="last_7d">Last 7 days</option>
              <option value="last_14d">Last 14 days</option>
              <option value="last_30d">Last 30 days</option>
              <option value="last_90d">Last 90 days</option>
              <option value="maximum">Maximum</option>
            </select>
            <button
              type="button"
              onClick={() => fetchInsights(datePreset)}
              disabled={loading}
              className={btnSecondaryCls}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {!available || !account ? (
          <div className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-5 text-xs text-[#9C9890]">
            <p className="font-semibold text-[#F6F2E9]">Meta Ad Insights: Unavailable</p>
            <p className="mt-1">
              {errorMsg ||
                'Connect your Meta Ad Account in Meta Connection to load real Spend, Impressions, Reach, Link Clicks, CTR, CPC, CPM, Purchases, Revenue, and ROAS.'}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {[
                { label: 'Spend', value: fmtCurrency(account.spend, account.currency) },
                { label: 'Impressions', value: account.impressions.toLocaleString() },
                { label: 'Reach', value: account.reach.toLocaleString() },
                { label: 'Link Clicks', value: account.linkClicks.toLocaleString() },
                { label: 'CTR', value: `${account.ctr.toFixed(2)}%` },
                { label: 'CPC', value: fmtCurrency(account.cpc, account.currency) },
                { label: 'CPM', value: fmtCurrency(account.cpm, account.currency) },
                { label: 'Add to Cart', value: account.addToCart.toLocaleString() },
                { label: 'Initiate Checkout', value: account.initiateCheckout.toLocaleString() },
                { label: 'Purchases', value: account.purchases.toLocaleString() },
                { label: 'Revenue', value: fmtCurrency(account.revenue, account.currency) },
                { label: 'ROAS', value: `${account.roas.toFixed(2)}x` },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3"
                >
                  <p className="text-[10px] uppercase tracking-wider text-[#747B76]">{m.label}</p>
                  <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#F6F2E9]">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>

            {rows.length > 0 && (
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-white/[0.08] text-[#9C9890]">
                    <tr>
                      <th className="py-2 pr-3">Campaign</th>
                      <th className="py-2 pr-3">Spend</th>
                      <th className="py-2 pr-3">Impr.</th>
                      <th className="py-2 pr-3">Reach</th>
                      <th className="py-2 pr-3">Clicks</th>
                      <th className="py-2 pr-3">CTR</th>
                      <th className="py-2 pr-3">ATC</th>
                      <th className="py-2 pr-3">Purchases</th>
                      <th className="py-2 pr-3">Revenue</th>
                      <th className="py-2">ROAS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {rows.map((r) => (
                      <tr key={r.campaignId}>
                        <td className="py-2.5 pr-3 font-medium text-[#F6F2E9]">
                          {r.campaignName}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">
                          {r.currency} {r.spend.toFixed(0)}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">
                          {r.impressions.toLocaleString()}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">
                          {r.reach.toLocaleString()}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">
                          {r.linkClicks.toLocaleString()}
                        </td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{r.ctr.toFixed(2)}%</td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{r.addToCart}</td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">{r.purchases}</td>
                        <td className="py-2.5 pr-3 font-mono tabular-nums">
                          {r.currency} {r.revenue.toFixed(0)}
                        </td>
                        <td className="py-2.5 font-mono font-bold text-[#A8E6C1]">
                          {r.roas.toFixed(2)}x
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>

      {/* First-Party Website Analytics */}
      <div className={cardCls}>
        <h4 className="font-display text-xl font-medium text-[#F6F2E9]">
          Website Analytics (First-Party Storefront Data)
        </h4>
        <p className="mt-0.5 text-xs text-[#9C9890]">
          Measured directly on your TURSA SPORTS website (kept separate from Meta-attributed
          numbers).
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Product Views', value: analytics.productViews.toLocaleString() },
            { label: 'Add to Cart', value: analytics.addToCart.toLocaleString() },
            { label: 'Begin Checkout', value: analytics.beginCheckout.toLocaleString() },
            { label: 'Purchases', value: analytics.purchases.toLocaleString() },
            { label: 'Conversion Rate', value: `${analytics.conversionRatePercent.toFixed(1)}%` },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-md border border-white/[0.08] bg-[#0B0D0B] p-3"
            >
              <p className="text-[10px] uppercase tracking-wider text-[#747B76]">{item.label}</p>
              <p className="mt-1 font-mono text-lg font-bold tabular-nums text-[#F6F2E9]">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 6. SOCIAL CONTENT CALENDAR (WEEKLY / MONTHLY VIEW)
 * ============================================================================ */
interface CalendarEntry {
  id: string;
  dateKey: string;
  kind: 'organic' | 'paid';
  title: string;
  platform: string;
  status: string;
  preview: string;
  destinationUrl?: string;
}

export function SocialCalendarModule({
  socialPosts,
  adCampaigns,
  onJumpToTab,
}: {
  socialPosts: SocialPost[];
  adCampaigns: AdCampaign[];
  onJumpToTab: (tab: 'social_content' | 'ads') => void;
}) {
  const [viewMode, setViewMode] = useState<'week' | 'month'>('month');
  const [cursor, setCursor] = useState(() => new Date());

  const entries = useMemo<CalendarEntry[]>(() => {
    const out: CalendarEntry[] = [];
    for (const p of socialPosts) {
      const rawDate = p.scheduledFor || p.createdAt;
      if (!rawDate) continue;
      out.push({
        id: `post-${p.id}`,
        dateKey: rawDate.slice(0, 10),
        kind: 'organic',
        title: p.title,
        platform: (p.platforms?.length ? p.platforms : [p.platform]).join('+'),
        status: p.status,
        preview: p.caption,
        destinationUrl: p.destinationUrl,
      });
    }
    for (const c of adCampaigns) {
      const rawDate = c.startDate || c.createdAt;
      if (!rawDate) continue;
      out.push({
        id: `ad-${c.id}`,
        dateKey: rawDate.slice(0, 10),
        kind: 'paid',
        title: c.name,
        platform: 'Meta Ads',
        status: c.status,
        preview: c.headline,
        destinationUrl: c.destinationUrl,
      });
    }
    return out;
  }, [socialPosts, adCampaigns]);

  const byDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const e of entries) {
      const list = map.get(e.dateKey) || [];
      list.push(e);
      map.set(e.dateKey, list);
    }
    return map;
  }, [entries]);

  const cells = useMemo(() => {
    const list: { date: Date; inMonth: boolean; key: string }[] = [];
    if (viewMode === 'week') {
      const start = new Date(cursor);
      start.setDate(cursor.getDate() - cursor.getDay());
      for (let i = 0; i < 7; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        list.push({ date: d, inMonth: true, key: d.toISOString().slice(0, 10) });
      }
    } else {
      const year = cursor.getFullYear();
      const month = cursor.getMonth();
      const first = new Date(year, month, 1);
      const start = new Date(first);
      start.setDate(first.getDate() - first.getDay());
      for (let i = 0; i < 35; i++) {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        list.push({
          date: d,
          inMonth: d.getMonth() === month,
          key: d.toISOString().slice(0, 10),
        });
      }
    }
    return list;
  }, [cursor, viewMode]);

  const shift = (dir: -1 | 1) => {
    const next = new Date(cursor);
    if (viewMode === 'week') {
      next.setDate(cursor.getDate() + dir * 7);
    } else {
      next.setMonth(cursor.getMonth() + dir);
    }
    setCursor(next);
  };

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#A8E6C1]" />
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
              Social Content & Ads Calendar
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#9C9890]">
            Combined schedule of organic Facebook/Instagram posts and paid Meta ad campaigns.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-white/[0.12] bg-[#0B0D0B] p-0.5">
            {(['week', 'month'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`rounded px-2.5 py-1 text-xs font-medium capitalize ${
                  viewMode === m ? 'bg-[#A8E6C1] text-[#0A0B0A]' : 'text-[#9C9890]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => shift(-1)}
            aria-label="Previous period"
            className={btnSecondaryCls}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[120px] text-center text-xs font-semibold text-[#F6F2E9]">
            {cursor.toLocaleString(undefined, { month: 'long', year: 'numeric' })}
          </span>
          <button
            type="button"
            onClick={() => shift(1)}
            aria-label="Next period"
            className={btnSecondaryCls}
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="mb-3 flex flex-wrap gap-3 text-[11px] text-[#9C9890]">
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5 text-blue-300" />
          Organic post
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Megaphone className="h-3.5 w-3.5 text-[#A8E6C1]" />
          Paid Meta ad
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="grid min-w-[680px] grid-cols-7 gap-px rounded-md border border-white/[0.08] bg-white/[0.08]">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div
              key={d}
              className="bg-[#0B0D0B] px-2 py-1.5 text-center text-[10px] font-semibold uppercase tracking-wider text-[#747B76]"
            >
              {d}
            </div>
          ))}
          {cells.map((cell) => {
            const dayItems = byDate.get(cell.key) || [];
            const isToday = cell.key === new Date().toISOString().slice(0, 10);
            return (
              <div
                key={cell.key}
                className={`min-h-[104px] bg-[#101310] p-1.5 ${
                  cell.inMonth ? '' : 'opacity-45'
                }`}
              >
                <p
                  className={`mb-1 font-mono text-[10px] ${
                    isToday ? 'font-bold text-[#A8E6C1]' : 'text-[#8E9590]'
                  }`}
                >
                  {cell.date.getDate()}
                </p>
                <div className="space-y-1">
                  {dayItems.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        onJumpToTab(item.kind === 'paid' ? 'ads' : 'social_content')
                      }
                      title={`${item.title} (${item.platform} · ${item.status})\n${item.preview}`}
                      className={`block w-full truncate rounded border px-1.5 py-1 text-left text-[10px] font-medium ${
                        item.kind === 'paid'
                          ? 'border-[#A8E6C1]/35 bg-[#A8E6C1]/10 text-[#A8E6C1]'
                          : item.status === 'failed'
                            ? 'border-red-500/35 bg-red-950/40 text-red-300'
                            : 'border-blue-500/30 bg-blue-950/35 text-blue-200'
                      }`}
                    >
                      {item.platform}: {item.title}
                    </button>
                  ))}
                  {dayItems.length > 4 && (
                    <p className="px-1 text-[10px] text-[#747B76]">+{dayItems.length - 4} more</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
