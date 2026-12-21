import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Star,
  Truck,
} from 'lucide-react';
import type { OrderRecord, Product, Review, SiteSettings } from '../types.ts';
import { api } from '../lib/api.ts';
import { formatBDT } from '../lib/pricing.ts';

interface WholesaleViewProps {
  products: Product[];
  reviews: Review[];
  settings: SiteSettings;
}

export function WholesaleView({
  products,
  reviews,
  settings,
}: WholesaleViewProps) {
  const minQty = settings.minWholesaleOrderQty || 10;
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [quantity, setQuantity] = useState(minQty);

  useEffect(() => {
    if ((!productId || !products.some((p) => p.id === productId)) && products[0]?.id) {
      setProductId(products[0].id);
    }
  }, [products, productId]);
  const [deliveryZone, setDeliveryZone] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<{
    order: OrderRecord;
    googleFormUrl: string;
    whatsappUrl: string;
  } | null>(null);

  const selectedProduct = products.find((p) => p.id === productId) || products[0];
  const deliveryFee =
    deliveryZone === 'outside_dhaka'
      ? settings.wholesaleOutsideDhakaFeeBDT
      : settings.wholesaleInsideDhakaFeeBDT;
  const subtotal = (selectedProduct?.wholesalePriceBDT || 0) * Math.max(minQty, quantity);
  const total = subtotal + deliveryFee;

  const wholesaleReviews = reviews.filter((r) => r.scope === 'wholesale');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (quantity < minQty) {
      setError(`Minimum wholesale order is ${minQty} jerseys.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitWholesaleOrder({
        customerName,
        phone,
        deliveryZone,
        address,
        deliveryDate,
        productId,
        quantity,
        additionalRequirements: notes,
      });
      setConfirmation(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit wholesale inquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-white/[0.08] pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A8E6C1]">
          Trade & Bulk Supply · Min {minQty} Jerseys
        </p>
        <h1 className="font-display mt-1 text-5xl font-medium text-[#F6F2E9] sm:text-6xl">
          Wholesale Supply
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9C9890]">
          Direct bulk pricing for jersey shops, campus clubs, and regional resellers. Regular
          retail promotional offers cannot be stacked with wholesale net pricing.
        </p>
      </div>

      {/* Delivery Info Split */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-lg border border-white/[0.08] bg-[#131614] p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#A8E6C1]">
              <Truck className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em]">
                Inside Dhaka
              </span>
            </div>
            <span className="font-mono text-lg font-semibold tabular-nums text-[#F6F2E9]">
              {formatBDT(settings.wholesaleInsideDhakaFeeBDT)}
            </span>
          </div>
          <p className="mt-2 text-sm text-[#C8CFCB]">
            24–48 hour rider delivery or studio pickup at Aftabnagar. Flat parcel charge per bulk
            consignment.
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#131614] p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#A8E6C1]">
              <Truck className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase tracking-[0.14em]">
                Outside Dhaka
              </span>
            </div>
            <span className="font-mono text-lg font-semibold tabular-nums text-[#F6F2E9]">
              {formatBDT(settings.wholesaleOutsideDhakaFeeBDT)}
            </span>
          </div>
          <p className="mt-2 text-sm text-[#C8CFCB]">
            3–5 working days via courier booking nationwide (Sundarban, SA Paribahan, or Steadfast).
          </p>
        </div>
      </div>

      {/* Live Wholesale Rate Table + Form */}
      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
            Current Wholesale Rate Sheet
          </h2>
          <div className="mt-4 overflow-x-auto rounded-lg border border-white/[0.08] bg-[#131614]">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-[#0E100E] text-[11px] uppercase tracking-[0.12em] text-[#9C9890]">
                <tr>
                  <th className="px-4 py-3">Jersey</th>
                  <th className="px-4 py-3">Retail</th>
                  <th className="px-4 py-3">Wholesale (10+)</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {products.map((p) => (
                  <tr
                    key={p.id}
                    className={`transition-colors ${
                      productId === p.id ? 'bg-[#A8E6C1]/[0.06]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#F6F2E9]">{p.clubOrNation}</p>
                      <p className="text-xs text-[#9C9890]">{p.name}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#747B76] line-through">
                      {formatBDT(p.basePriceBDT)}
                    </td>
                    <td className="px-4 py-3 font-mono text-sm font-semibold tabular-nums text-[#A8E6C1]">
                      {formatBDT(p.wholesalePriceBDT)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#D8DDD9]">
                      {p.stock} pcs
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setProductId(p.id)}
                        className={`rounded px-3 py-1 text-xs font-medium ${
                          productId === p.id
                            ? 'bg-[#A8E6C1] text-[#0A0B0A]'
                            : 'border border-white/[0.14] text-[#C8CFCB] hover:border-[#A8E6C1]'
                        }`}
                      >
                        {productId === p.id ? 'Selected' : 'Select'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-8 rounded-lg border border-white/[0.08] bg-[#131614] p-6">
            <h3 className="text-sm font-semibold uppercase tracking-[0.12em] text-[#F6F2E9]">
              Purchase Instructions
            </h3>
            <ol className="mt-3 list-inside list-decimal space-y-2 text-sm text-[#9C9890]">
              <li>Select a jersey model and specify at least {minQty} pieces.</li>
              <li>Enter your target delivery date, location, and size mix notes.</li>
              <li>Submit to generate your wholesale invoice reference (promotional discounts excluded).</li>
              <li>Confirm stock dispatch via the pre-filled Google Form or WhatsApp Business.</li>
            </ol>
          </div>
        </div>

        {/* Wholesale Order Form */}
        <div className="lg:col-span-5">
          {confirmation ? (
            <div className="space-y-4 rounded-lg border border-[#A8E6C1]/35 bg-[#131614] p-6">
              <div className="flex items-center gap-2 text-[#A8E6C1]">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="text-lg font-semibold">
                  Wholesale Order {confirmation.order.orderNumber} Logged
                </h3>
              </div>
              <p className="text-sm text-[#D8DDD9]">
                Net total (no promotional discounts):{' '}
                <strong className="font-mono text-[#F6F2E9]">
                  {formatBDT(confirmation.order.finalTotalBDT)}
                </strong>
                .
              </p>
              <a
                href={confirmation.googleFormUrl}
                target="_blank"
                rel="noreferrer"
                className="tursa-btn-gold flex h-11 items-center justify-center gap-2 px-4 text-xs font-semibold uppercase tracking-[0.08em]"
              >
                <span>Open Pre-Filled Google Form</span>
                <ExternalLink className="h-4 w-4" />
              </a>
              <a
                href={confirmation.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                data-tursa-btn="whatsapp"
                className="flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold uppercase tracking-[0.08em]"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Confirm on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => setConfirmation(null)}
                className="text-xs text-[#9C9890] hover:text-[#F6F2E9]"
              >
                Place another wholesale order
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-lg border border-white/[0.08] bg-[#131614] p-6"
            >
              <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
                Wholesale Order Form
              </h2>
              <p className="text-xs text-[#9C9890]">
                Regular retail offers are automatically excluded from wholesale pricing.
              </p>

              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.clubOrNation} {p.name} ({formatBDT(p.wholesalePriceBDT)}/pc)
                  </option>
                ))}
              </select>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-[#9C9890]">
                    Quantity (min {minQty}) *
                  </label>
                  <input
                    required
                    type="number"
                    min={minQty}
                    max={5000}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 font-mono text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#9C9890]">Delivery Date *</label>
                  <input
                    required
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDeliveryZone('inside_dhaka')}
                  className={`h-10 rounded-md border text-xs font-medium ${
                    deliveryZone === 'inside_dhaka'
                      ? 'border-[#A8E6C1] bg-[#A8E6C1]/12 text-[#A8E6C1]'
                      : 'border-white/[0.1] text-[#9C9890]'
                  }`}
                >
                  Inside Dhaka
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryZone('outside_dhaka')}
                  className={`h-10 rounded-md border text-xs font-medium ${
                    deliveryZone === 'outside_dhaka'
                      ? 'border-[#A8E6C1] bg-[#A8E6C1]/12 text-[#A8E6C1]'
                      : 'border-white/[0.1] text-[#9C9890]'
                  }`}
                >
                  Outside Dhaka
                </button>
              </div>

              <input
                required
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Shop / Club / Buyer Name *"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number *"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />
              <input
                required
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Full Delivery Location *"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Additional requirements (size ratios, mixed editions, courier preference)..."
                className="w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 py-2 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />

              <div className="rounded-md border border-white/[0.08] bg-[#0E100E] p-4 text-sm">
                <div className="flex justify-between text-[#9C9890]">
                  <span>Wholesale Subtotal ({Math.max(minQty, quantity)} pcs)</span>
                  <span className="font-mono tabular-nums text-[#F6F2E9]">
                    {formatBDT(subtotal)}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-[#9C9890]">
                  <span>Delivery Charge</span>
                  <span className="font-mono tabular-nums text-[#F6F2E9]">
                    {formatBDT(deliveryFee)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between border-t border-white/[0.08] pt-2 font-semibold">
                  <span>Net Payable</span>
                  <span className="font-mono tabular-nums text-[#A8E6C1]">{formatBDT(total)}</span>
                </div>
              </div>

              {error && <p className="text-xs text-red-400">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                data-tursa-btn="submit"
                className="tursa-btn-gold h-12 w-full text-xs font-semibold uppercase tracking-[0.1em] disabled:opacity-50"
              >
                {submitting ? 'Submitting Order...' : 'Submit Wholesale Order'}
              </button>
            </form>
          )}
        </div>
      </div>

      {wholesaleReviews.length > 0 && (
        <section className="mt-16 border-t border-white/[0.08] pt-12">
          <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">Trade Buyer Reviews</h2>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {wholesaleReviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-lg border border-white/[0.08] bg-[#131614] p-6"
              >
                <div className="flex gap-0.5 text-[#A8E6C1]">
                  {Array.from({ length: rev.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                <p className="mt-3 text-sm leading-relaxed text-[#D8DDD9]">“{rev.comment}”</p>
                <p className="mt-4 text-xs text-[#9C9890]">
                  <strong className="text-[#F6F2E9]">{rev.customerName}</strong> · {rev.location}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
