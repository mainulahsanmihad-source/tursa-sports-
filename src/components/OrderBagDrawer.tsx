import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CartItem,
  GiftBoxDesign,
  Offer,
  OrderRecord,
  PaymentMethod,
  ServerQuote,
  SiteSettings,
} from '../types.ts';
import { api } from '../lib/api.ts';
import { formatBDT, formatOfferDiscountLabel } from '../lib/pricing.ts';
import { trackEvent, trackPurchase } from '../lib/tracking.ts';
import { KitArtwork } from './KitArtwork.tsx';

interface OrderBagDrawerProps {
  open: boolean;
  items: CartItem[];
  giftBoxes: GiftBoxDesign[];
  offers: Offer[];
  settings: SiteSettings;
  selectedOfferId: string | null;
  onSelectOffer: (id: string | null) => void;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onToggleGiftBox: (key: string) => void;
  onUpdateGiftDetails: (
    key: string,
    patch: { giftBoxId?: string; giftBoxName?: string; giftBoxPricePreviewBDT?: number; giftRecipientName?: string; giftNote?: string },
  ) => void;
  onRemove: (key: string) => void;
  onClearBag: () => void;
  onOrderCreated: () => void;
}

export function OrderBagDrawer({
  open,
  items,
  giftBoxes,
  offers,
  settings,
  selectedOfferId,
  onSelectOffer,
  onClose,
  onUpdateQty,
  onToggleGiftBox,
  onUpdateGiftDetails,
  onRemove,
  onClearBag,
  onOrderCreated,
}: OrderBagDrawerProps) {
  const [deliveryZone, setDeliveryZone] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [triviaAnswer, setTriviaAnswer] = useState('');
  const [predictionInput, setPredictionInput] = useState('');
  const [ewuStudentId, setEwuStudentId] = useState('');

  const [quote, setQuote] = useState<ServerQuote | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteError, setQuoteError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [confirmation, setConfirmation] = useState<{
    order: OrderRecord;
    googleFormUrl: string;
    whatsappUrl: string;
  } | null>(null);

  const selectedOffer = offers.find((o) => o.id === selectedOfferId) || null;
  const pdCfg = settings.paymentDeliveryConfig;
  const onlineReady = Boolean(pdCfg?.onlinePaymentEnabled && pdCfg?.onlineGatewayConfigured);

  useEffect(() => {
    if (open && items.length > 0) {
      trackEvent({
        type: 'begin_checkout',
        label: `${items.length} bag items`,
        valueBDT: items.reduce((s, i) => s + i.unitPricePreviewBDT * i.quantity, 0),
      });
    }
  }, [open, items.length]);

  useEffect(() => {
    if (!open || items.length === 0) {
      setQuote(null);
      setQuoteError('');
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setQuoteLoading(true);
      setQuoteError('');
      try {
        const res = await api.calculateQuote({
          items: items.map((item) => ({
            productId: item.productId,
            size: item.size,
            sleeve: item.sleeve,
            edition: item.edition,
            giftBox: item.giftBox,
            giftBoxId: item.giftBox ? item.giftBoxId : undefined,
            giftRecipientName: item.giftBox ? item.giftRecipientName : undefined,
            giftNote: item.giftBox ? item.giftNote : undefined,
            quantity: item.quantity,
          })),
          deliveryZone,
          offerId: selectedOfferId,
          triviaAnswer: triviaAnswer.trim() || undefined,
          predictionInput: predictionInput.trim() || undefined,
          ewuStudentId: ewuStudentId.trim() || undefined,
        });
        if (!cancelled) setQuote(res);
      } catch (err) {
        if (!cancelled) {
          setQuoteError(err instanceof Error ? err.message : 'Unable to verify pricing.');
        }
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, items, deliveryZone, selectedOfferId, triviaAnswer, predictionInput, ewuStudentId]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await api.submitRetailOrder({
        customerName,
        phone,
        email: email || undefined,
        deliveryZone,
        address,
        paymentMethod: onlineReady ? paymentMethod : 'cod',
        items: items.map((i) => ({
          productId: i.productId,
          size: i.size,
          sleeve: i.sleeve,
          edition: i.edition,
          giftBox: i.giftBox,
          giftBoxId: i.giftBox ? i.giftBoxId : undefined,
          giftRecipientName: i.giftBox ? i.giftRecipientName : undefined,
          giftNote: i.giftBox ? i.giftNote : undefined,
          quantity: i.quantity,
        })),
        offerId: selectedOfferId,
        triviaAnswer: triviaAnswer.trim() || undefined,
        predictionInput: predictionInput.trim() || undefined,
        ewuStudentId: ewuStudentId.trim() || undefined,
      });
      setConfirmation(res);
      trackPurchase({
        orderNumber: res.order.orderNumber,
        valueBDT: res.order.finalTotalBDT,
        productIds: res.order.items.map((l) => l.productId),
        numItems: res.order.quantityTotal,
        eventId: res.eventId,
      });
      onClearBag();
      onOrderCreated();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Order bag and checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmation(null);
          onClose();
        }
      }}
    >
      <div data-tursa-modal className="flex h-full w-full max-w-lg flex-col border-l border-white/[0.1] bg-[#0D0F0D] text-[#F6F2E9] shadow-2xl">
        <div
          className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5 sm:px-6 sm:py-4"
          style={{ paddingTop: 'calc(0.875rem + env(safe-area-inset-top, 0px))' }}
        >
          <div className="min-w-0 pr-2">
            <h2 className="font-display text-2xl font-medium tracking-wide">Order Bag</h2>
            <p className="truncate text-[11px] text-[#9C9890] sm:text-xs">
              Direct checkout · Single best offer verified by server
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              onClose();
            }}
            aria-label="Close bag"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/[0.1] text-[#C8CFCB] hover:bg-white/[0.06] hover:text-[#F6F2E9] sm:h-9 sm:w-9 sm:border-transparent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {confirmation ? (
            <div className="animate-tursa-enter space-y-5">
              <div className="rounded-lg border border-[#A8E6C1]/30 bg-[#A8E6C1]/[0.07] p-5">
                <div className="flex items-center gap-2" style={{ color: 'var(--tursa-accent)' }}>
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-semibold">Order {confirmation.order.orderNumber} Confirmed</span>
                </div>
                <p className="mt-2 text-sm text-[#D8DDD9]">
                  Thank you, {confirmation.order.customerName}. Your order total is locked at{' '}
                  <strong className="font-mono text-[#F6F2E9]">
                    {formatBDT(confirmation.order.finalTotalBDT)}
                  </strong>{' '}
                  ({confirmation.order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}).
                  Save your reference <span className="font-mono text-[#F6F2E9]">{confirmation.order.orderNumber}</span> to track status anytime.
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-white/[0.08] bg-[#131614] p-4 text-sm">
                <div className="flex justify-between text-[#9C9890]">
                  <span>Items</span>
                  <span className="text-right text-[#F6F2E9]">{confirmation.order.itemsSummary}</span>
                </div>
                {confirmation.order.offerTitle && (
                  <div className="flex justify-between" style={{ color: 'var(--tursa-accent)' }}>
                    <span>Offer Applied</span>
                    <span>
                      {confirmation.order.offerTitle} (-{formatBDT(confirmation.order.discountBDT)})
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-[#9C9890]">
                  <span>Delivery</span>
                  <span className="font-mono tabular-nums text-[#F6F2E9]">
                    {formatBDT(confirmation.order.deliveryChargeBDT)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/[0.08] pt-2 font-semibold">
                  <span>Final Total</span>
                  <span className="font-mono tabular-nums" style={{ color: 'var(--tursa-accent)' }}>
                    {formatBDT(confirmation.order.finalTotalBDT)}
                  </span>
                </div>
              </div>

              <div className="grid gap-3">
                <p className="text-xs text-[#9C9890]">Optional fast confirmation channels:</p>
                <a
                  href={confirmation.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-tursa-btn="whatsapp"
                  className="flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold uppercase tracking-[0.08em]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Confirm via WhatsApp Business</span>
                </a>
                <a
                  href={confirmation.googleFormUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex h-11 items-center justify-center gap-2 rounded-md border border-white/[0.14] bg-[#141714] px-4 text-sm font-semibold text-[#F6F2E9] hover:border-[var(--tursa-accent)]"
                >
                  <span>Open Optional Google Form Backup</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center text-center">
              <p className="text-base font-medium text-[#F6F2E9]">Your order bag is empty</p>
              <p className="mt-1 max-w-xs text-sm text-[#9C9890]">
                Add any jersey to verify live offers, delivery rates, and complete direct Cash on Delivery checkout.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3 rounded-lg border border-white/[0.08] bg-[#131614] p-3"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded bg-[#0D0F0D]">
                      <KitArtwork
                        src={item.image}
                        svgVisual={item.svgVisual}
                        alt={`${item.clubOrNation} ${item.name}`}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#F6F2E9]">{item.clubOrNation}</p>
                          <p className="truncate text-xs text-[#9C9890]">{item.name}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemove(item.key)}
                          aria-label="Remove item"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded text-[#7B827D] hover:bg-white/[0.05] hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-1 text-[11px] text-[#9C9890]">
                        {item.size} · {item.sleeve} · {item.edition}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1 rounded border border-white/[0.12]">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            className="flex h-9 w-9 items-center justify-center text-[#C8CFCB] hover:text-[#F6F2E9] sm:h-7 sm:w-7"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                          </button>
                          <span className="w-7 text-center font-mono text-xs tabular-nums sm:w-6">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            className="flex h-9 w-9 items-center justify-center text-[#C8CFCB] hover:text-[#F6F2E9] sm:h-7 sm:w-7"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5 sm:h-3 sm:w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleGiftBox(item.key)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded border border-white/[0.08] px-2 text-[11px] font-medium transition-colors sm:min-h-0 sm:border-transparent sm:px-0"
                          style={{ color: item.giftBox ? 'var(--tursa-accent)' : '#9C9890' }}
                        >
                          <Gift className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">
                            {item.giftBox
                              ? `${item.giftBoxName || 'Gift Box'} (+${formatBDT(item.giftBoxPricePreviewBDT ?? settings.giftBoxFeeBDT)})`
                              : `Gift Box (+${formatBDT(giftBoxes.find((g) => g.active && g.stock > 0)?.priceBDT ?? settings.giftBoxFeeBDT)})`}
                          </span>
                        </button>
                      </div>
                      {item.giftBox && (
                        <div className="mt-2.5 space-y-2 rounded border border-white/[0.08] bg-[#0D0F0D] p-2.5">
                          {giftBoxes.some((g) => g.active && g.stock > 0) && (
                            <select
                              value={item.giftBoxId || giftBoxes.find((g) => g.active && g.stock > 0)?.id || ''}
                              onChange={(e) => {
                                const box = giftBoxes.find((g) => g.id === e.target.value);
                                if (box) {
                                  onUpdateGiftDetails(item.key, {
                                    giftBoxId: box.id,
                                    giftBoxName: box.name,
                                    giftBoxPricePreviewBDT: box.priceBDT,
                                  });
                                }
                              }}
                              className="h-10 w-full rounded border border-white/[0.12] bg-[#131614] px-2.5 text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-8 sm:text-[11px]"
                            >
                              {giftBoxes
                                .filter((g) => g.active && g.stock > 0)
                                .map((box) => (
                                  <option key={box.id} value={box.id}>
                                    {box.name} (+{formatBDT(box.priceBDT)})
                                  </option>
                                ))}
                            </select>
                          )}
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-1.5">
                            <input
                              type="text"
                              value={item.giftRecipientName || ''}
                              onChange={(e) =>
                                onUpdateGiftDetails(item.key, { giftRecipientName: e.target.value })
                              }
                              placeholder="Recipient name"
                              maxLength={80}
                              className="h-10 rounded border border-white/[0.1] bg-[#131614] px-2.5 text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-8 sm:text-[11px]"
                            />
                            <input
                              type="text"
                              value={item.giftNote || ''}
                              onChange={(e) =>
                                onUpdateGiftDetails(item.key, { giftNote: e.target.value })
                              }
                              placeholder="Short gift note"
                              maxLength={220}
                              className="h-10 rounded border border-white/[0.1] bg-[#131614] px-2.5 text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-8 sm:text-[11px]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Offer selector (No promo codes, non-stacking) */}
              <div className="space-y-2.5 border-t border-white/[0.08] pt-5">
                <label
                  htmlFor="bag-offer-select"
                  className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#D5DAD6]"
                >
                  Apply Eligible Offer (1 per order)
                </label>
                <select
                  id="bag-offer-select"
                  value={selectedOfferId || ''}
                  onChange={(e) => onSelectOffer(e.target.value || null)}
                  className="h-11 w-full rounded-md border border-white/[0.12] bg-[#131614] px-3 text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-10 sm:text-sm"
                >
                  <option value="">Auto-apply best eligible offer</option>
                  {offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title} ({formatOfferDiscountLabel(o)} · min {o.minQty} pc{o.minQty > 1 ? 's' : ''})
                    </option>
                  ))}
                </select>

                {selectedOffer?.type === 'guess_player' && (
                  <div>
                    <p className="mb-1 text-xs text-[#9C9890]">{selectedOffer.interactivePrompt}</p>
                    <input
                      type="text"
                      value={triviaAnswer}
                      onChange={(e) => setTriviaAnswer(e.target.value)}
                      placeholder="Enter player surname..."
                      className="h-11 w-full rounded-md border border-white/[0.12] bg-[#131614] px-3 text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-9 sm:text-sm"
                    />
                  </div>
                )}

                {selectedOffer?.type === 'barca_score' && (
                  <div>
                    <p className="mb-1 text-xs text-[#9C9890]">
                      {selectedOffer.matchFixture} — e.g. 3-1
                    </p>
                    <input
                      type="text"
                      value={predictionInput}
                      onChange={(e) => setPredictionInput(e.target.value)}
                      placeholder="Score prediction (e.g. 2-0)"
                      className="h-11 w-full rounded-md border border-white/[0.12] bg-[#131614] px-3 font-mono text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-9 sm:text-sm"
                    />
                  </div>
                )}

                {selectedOffer?.type === 'ewu_student' && (
                  <div>
                    <p className="mb-1 text-xs text-[#9C9890]">
                      EWU ID format: YYYY-X-XX-XXX (e.g. 2023-1-60-042)
                    </p>
                    <input
                      type="text"
                      value={ewuStudentId}
                      onChange={(e) => setEwuStudentId(e.target.value)}
                      placeholder="2023-1-60-042"
                      className="h-11 w-full rounded-md border border-white/[0.12] bg-[#131614] px-3 font-mono text-base text-[#F6F2E9] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-9 sm:text-sm"
                    />
                  </div>
                )}

                {quote?.notes && quote.notes.length > 0 && (
                  <div className="space-y-1 rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-200">
                    {quote.notes.map((n, idx) => (
                      <p key={idx}>• {n}</p>
                    ))}
                  </div>
                )}
              </div>

              {/* Delivery, Payment & Customer Form */}
              <form id="bag-checkout-form" onSubmit={handleSubmit} className="space-y-3 border-t border-white/[0.08] pt-5">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#D5DAD6]">
                  Delivery & Payment
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('inside_dhaka')}
                    className={`min-h-[44px] rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      deliveryZone === 'inside_dhaka'
                        ? 'border-[var(--tursa-accent)] bg-white/[0.06] text-[var(--tursa-accent)]'
                        : 'border-white/[0.1] text-[#9C9890] hover:text-[#F6F2E9]'
                    }`}
                  >
                    {pdCfg?.insideDhakaLabel || 'Inside Dhaka'} · {formatBDT(settings.insideDhakaDeliveryBDT)}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('outside_dhaka')}
                    className={`min-h-[44px] rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      deliveryZone === 'outside_dhaka'
                        ? 'border-[var(--tursa-accent)] bg-white/[0.06] text-[var(--tursa-accent)]'
                        : 'border-white/[0.1] text-[#9C9890] hover:text-[#F6F2E9]'
                    }`}
                  >
                    {pdCfg?.outsideDhakaLabel || 'Outside Dhaka'} · {formatBDT(settings.outsideDhakaDeliveryBDT)}
                  </button>
                </div>

                {/* Payment Method Selection */}
                <div className="space-y-2 pt-1">
                  <label className="flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-md border border-white/[0.12] bg-[#131614] p-3 text-xs">
                    <input
                      type="radio"
                      name="paymentMethod"
                      checked={paymentMethod === 'cod' || !onlineReady}
                      onChange={() => setPaymentMethod('cod')}
                      className="mt-0.5 h-4 w-4 accent-[#A8E6C1]"
                    />
                    <div>
                      <p className="font-semibold text-[#F6F2E9]">Cash on Delivery</p>
                      <p className="text-[#9C9890]">{pdCfg?.codNote || 'Pay cash on delivery.'}</p>
                    </div>
                  </label>
                  {pdCfg?.onlinePaymentEnabled && (
                    <div className="rounded-md border border-white/[0.08] bg-[#101210] p-3 text-xs text-[#9C9890]">
                      <div className="flex items-center gap-2">
                        <CreditCard className="h-3.5 w-3.5 text-[#747B76]" />
                        <span className="font-medium text-[#D8DDD9]">{pdCfg.onlinePaymentLabel}</span>
                      </div>
                      <p className="mt-1">
                        {onlineReady
                          ? 'Online payment gateway configured.'
                          : pdCfg.onlinePaymentInstructions}
                      </p>
                    </div>
                  )}
                </div>

                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full name *"
                  className="h-11 w-full rounded-md border border-white/[0.12] bg-[#131614] px-3 text-base text-[#F6F2E9] placeholder-[#747B76] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-10 sm:text-sm"
                />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Phone (+880 1X...) *"
                    className="h-11 w-full rounded-md border border-white/[0.12] bg-[#131614] px-3 text-base text-[#F6F2E9] placeholder-[#747B76] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-10 sm:text-sm"
                  />
                  <input
                    type="email"
                    inputMode="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email (optional)"
                    className="h-11 w-full rounded-md border border-white/[0.12] bg-[#131614] px-3 text-base text-[#F6F2E9] placeholder-[#747B76] focus:border-[var(--tursa-accent)] focus:outline-none sm:h-10 sm:text-sm"
                  />
                </div>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, road, area, district *"
                  className="w-full rounded-md border border-white/[0.12] bg-[#131614] px-3 py-2.5 text-base text-[#F6F2E9] placeholder-[#747B76] focus:border-[var(--tursa-accent)] focus:outline-none sm:py-2 sm:text-sm"
                />

                {quoteError && <p className="text-xs text-red-400">{quoteError}</p>}
                {submitError && <p className="text-xs text-red-400">{submitError}</p>}
              </form>

              <div className="space-y-2 rounded-[2px] border border-[#38342F] bg-[#171717] p-4 text-sm">
                <div className="flex justify-between text-[#AAA49A]">
                  <span>Original Price</span>
                  <span className="font-mono tabular-nums text-[#E9E2D5]">
                    {quoteLoading ? '...' : formatBDT(quote?.subtotalBDT ?? 0)}
                  </span>
                </div>
                {quote && quote.giftBoxTotalBDT > 0 && (
                  <div className="flex justify-between text-[#AAA49A]">
                    <span>Gift Box</span>
                    <span className="font-mono tabular-nums text-[#E9E2D5]">
                      {formatBDT(quote.giftBoxTotalBDT)}
                    </span>
                  </div>
                )}
                {quote && quote.discountBDT > 0 && (
                  <div className="flex justify-between text-[#B9A98B]">
                    <span className="truncate pr-2">
                      {quote.appliedOfferTitle}
                      {quote.subtotalBDT > 0
                        ? ` (${Math.round((quote.discountBDT / quote.subtotalBDT) * 100)}% off)`
                        : ''}
                    </span>
                    <span className="font-mono tabular-nums">-{formatBDT(quote.discountBDT)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#AAA49A]">
                  <span>Delivery</span>
                  <span className="font-mono tabular-nums text-[#E9E2D5]">
                    {quote ? formatBDT(quote.deliveryChargeBDT) : '—'}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#38342F] pt-2.5 text-base font-semibold text-[#E9E2D5]">
                  <span>Final Payable</span>
                  <span className="font-mono tabular-nums text-[#E9E2D5]">
                    {quote ? formatBDT(quote.finalTotalBDT) : '—'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {!confirmation && items.length > 0 && (
          <div
            className="border-t border-white/[0.08] bg-[#0A0B0A] px-4 pt-3.5 sm:px-6 sm:pt-4"
            style={{ paddingBottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))' }}
          >
            <button
              type="submit"
              form="bag-checkout-form"
              data-tursa-btn="orderNow"
              disabled={submitting || quoteLoading || !quote}
              className="flex h-12 w-full items-center justify-center rounded-md tursa-accent-bg text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? 'Verifying & Creating Order...'
                : `Confirm Order · ${quote ? formatBDT(quote.finalTotalBDT) : '...'}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
