import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  CustomerAccountPublic,
  InfoPage,
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  SiteSettings,
} from '../../types.ts';
import { api } from '../../lib/api.ts';
import { formatBDT } from '../../lib/pricing.ts';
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

export function OrderManagerModule({
  orders,
  onRefresh,
  notify,
}: {
  orders: OrderRecord[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [filterType, setFilterType] = useState<'all' | 'retail' | 'custom' | 'wholesale'>('all');
  const [trackingDrafts, setTrackingDrafts] = useState<Record<string, string>>({});
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelRestock, setCancelRestock] = useState(true);
  const [cancelRefund, setCancelRefund] = useState('');
  const [canceling, setCanceling] = useState(false);
  const list = filterType === 'all' ? orders : orders.filter((o) => o.type === filterType);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Orders ({list.length})</h3>
          <p className="text-xs text-[#9C9890]">Update fulfillment statuses, payment states, and customer tracking notes.</p>
        </div>
        <div className="flex gap-1.5">
          {(['all', 'retail', 'custom', 'wholesale'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`rounded px-2.5 py-1.5 text-xs capitalize ${
                filterType === t ? 'bg-[#C5A96A] font-semibold text-[#0A0B0A]' : 'bg-[#0D0F0D] text-[#9C9890]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {list.map((o) => (
          <div key={o.id} className="space-y-2.5 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#F6F2E9]">
                  <span className="font-mono text-[#C5A96A]">{o.orderNumber}</span> · {o.customerName}
                  <span className="ml-2 text-xs font-normal capitalize text-[#9C9890]">({o.type})</span>
                </p>
                <p className="text-xs text-[#9C9890]">
                  {o.phone} · {o.deliveryZone === 'outside_dhaka' ? 'Outside Dhaka' : 'Inside Dhaka'} · {o.address}
                </p>
                <p className="mt-1 text-xs text-[#D8DDD9]">{o.itemsSummary}</p>
                {o.items?.some((it) => it.giftBox) && (
                  <div className="mt-1.5 space-y-0.5 text-[11px] text-[#C5A96A]">
                    {o.items
                      .filter((it) => it.giftBox)
                      .map((it, idx) => (
                        <p key={idx}>
                          Gift Box: {it.giftBoxName || 'Standard'}
                          {it.giftRecipientName ? ` · To: ${it.giftRecipientName}` : ''}
                          {it.giftNote ? ` · “${it.giftNote}”` : ''}
                        </p>
                      ))}
                  </div>
                )}
                {o.cancellationReason && (
                  <p className="mt-1 text-[11px] text-red-300">
                    Cancelled: {o.cancellationReason}
                    {typeof o.refundAmountBDT === 'number' && o.refundAmountBDT > 0
                      ? ` · Refunded ${formatBDT(o.refundAmountBDT)}`
                      : ''}
                  </p>
                )}
              </div>
              <div className="text-right">
                <p className="font-mono text-base font-semibold text-[#F6F2E9]">{formatBDT(o.finalTotalBDT)}</p>
                <p className="text-[11px] text-[#9C9890]">
                  {o.offerTitle ? `${o.offerTitle} (-${formatBDT(o.discountBDT)})` : 'No offer applied'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 border-t border-white/[0.06] pt-3 sm:grid-cols-12">
              <select
                value={o.status}
                onChange={async (e) => {
                  await api.updateOrderStatus(o.id, { status: e.target.value as OrderStatus });
                  await onRefresh();
                  notify(`${o.orderNumber} status updated.`);
                }}
                className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2 text-xs text-[#F6F2E9] sm:col-span-3"
              >
                {(['Pending', 'Confirmed', 'Printing', 'Dispatched', 'Delivered', 'Cancelled'] as OrderStatus[]).map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>

              <select
                value={o.paymentStatus || 'unpaid'}
                onChange={async (e) => {
                  await api.updateOrderStatus(o.id, { paymentStatus: e.target.value as PaymentStatus });
                  await onRefresh();
                  notify(`${o.orderNumber} payment updated.`);
                }}
                className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2 text-xs text-[#F6F2E9] sm:col-span-3"
              >
                <option value="unpaid">Unpaid (COD)</option>
                <option value="pending_verification">Pending Verification</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>

              <input
                value={trackingDrafts[o.id] ?? o.trackingNote ?? ''}
                onChange={(e) => setTrackingDrafts({ ...trackingDrafts, [o.id]: e.target.value })}
                placeholder="Tracking note visible to customer..."
                className="h-9 rounded border border-white/[0.12] bg-[#121412] px-2.5 text-xs text-[#F6F2E9] sm:col-span-4"
              />
              <button
                type="button"
                onClick={async () => {
                  await api.updateOrderStatus(o.id, { trackingNote: trackingDrafts[o.id] ?? o.trackingNote ?? '' });
                  await onRefresh();
                  notify('Tracking note saved.');
                }}
                className={`${btnSecondaryCls} sm:col-span-2`}
              >
                Save Note
              </button>
            </div>

            {o.status !== 'Cancelled' && (
              <div className="pt-1">
                {cancelOrderId === o.id ? (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setCanceling(true);
                      try {
                        await api.cancelOrder(o.id, {
                          reason: cancelReason.trim() || 'Cancelled by seller',
                          restock: cancelRestock,
                          refundAmountBDT: cancelRefund ? Number(cancelRefund) : undefined,
                        });
                        setCancelOrderId(null);
                        setCancelReason('');
                        setCancelRefund('');
                        await onRefresh();
                        notify(`${o.orderNumber} cancelled${cancelRestock ? ' and stock restored' : ''}.`);
                      } catch (err) {
                        notify(err instanceof Error ? err.message : 'Cancel failed.', true);
                      } finally {
                        setCanceling(false);
                      }
                    }}
                    className="grid grid-cols-1 gap-2 rounded-md border border-red-500/30 bg-red-950/20 p-3 sm:grid-cols-12"
                  >
                    <input
                      required
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Cancellation reason..."
                      className="h-9 rounded border border-white/[0.12] bg-[#0B0D0B] px-2.5 text-xs text-[#F6F2E9] sm:col-span-4"
                    />
                    <input
                      type="number"
                      min={0}
                      max={o.finalTotalBDT}
                      value={cancelRefund}
                      onChange={(e) => setCancelRefund(e.target.value)}
                      placeholder="Refund ৳ (optional)"
                      className="h-9 rounded border border-white/[0.12] bg-[#0B0D0B] px-2.5 font-mono text-xs text-[#F6F2E9] sm:col-span-2"
                    />
                    <label className="flex items-center gap-1.5 text-xs text-[#D8DDD9] sm:col-span-3">
                      <input
                        type="checkbox"
                        checked={cancelRestock}
                        onChange={(e) => setCancelRestock(e.target.checked)}
                        className="accent-[#C5A96A]"
                      />
                      <span>Restock items &amp; gift boxes</span>
                    </label>
                    <div className="flex gap-1.5 sm:col-span-3">
                      <button type="submit" disabled={canceling} className={btnDangerCls}>
                        Confirm Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelOrderId(null)}
                        className={btnSecondaryCls}
                      >
                        Keep
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelOrderId(o.id);
                      setCancelReason('');
                      setCancelRefund('');
                      setCancelRestock(true);
                    }}
                    className="text-[11px] font-medium text-red-300/90 hover:text-red-200 hover:underline"
                  >
                    Cancel / Refund &amp; Restock Order
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CustomerManagerModule({
  orders,
  customers,
}: {
  orders: OrderRecord[];
  customers: CustomerAccountPublic[];
}) {
  const byPhone = new Map<string, { name: string; phone: string; count: number; spent: number; lastDate: string }>();
  for (const o of orders) {
    const key = o.phone.replace(/[^\d]/g, '').slice(-10) || o.phone;
    const prev = byPhone.get(key) || { name: o.customerName, phone: o.phone, count: 0, spent: 0, lastDate: o.createdAt };
    prev.count += 1;
    prev.spent += o.finalTotalBDT;
    if (Date.parse(o.createdAt) > Date.parse(prev.lastDate)) prev.lastDate = o.createdAt;
    byPhone.set(key, prev);
  }
  const aggregated = Array.from(byPhone.values()).sort((a, b) => b.spent - a.spent);

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Registered Accounts ({customers.length})</h3>
        {customers.length === 0 ? (
          <p className="mt-2 text-xs text-[#9C9890]">No registered customer accounts yet. Guest checkout remains active.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {customers.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between rounded border border-white/[0.08] bg-[#0D0F0D] p-3 text-xs">
                <div>
                  <p className="font-semibold text-[#F6F2E9]">{c.name}</p>
                  <p className="text-[#9C9890]">{c.phone} {c.email ? `· ${c.email}` : ''}</p>
                </div>
                <span className="text-[#747B76]">Joined {new Date(c.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={cardCls}>
        <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Order Buyers ({aggregated.length})</h3>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-[#8E9590]">
              <tr>
                <th className="py-2">Customer</th>
                <th className="py-2">Phone</th>
                <th className="py-2">Orders</th>
                <th className="py-2">Total Value</th>
                <th className="py-2">Last Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {aggregated.map((c) => (
                <tr key={c.phone}>
                  <td className="py-2.5 font-semibold text-[#F6F2E9]">{c.name}</td>
                  <td className="py-2.5 font-mono text-[#9C9890]">{c.phone}</td>
                  <td className="py-2.5 font-mono">{c.count}</td>
                  <td className="py-2.5 font-mono text-[#C5A96A]">{formatBDT(c.spent)}</td>
                  <td className="py-2.5 text-[#747B76]">{new Date(c.lastDate).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function WebsiteInfoModule({
  infoPages,
  onRefresh,
  notify,
}: {
  infoPages: InfoPage[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<InfoPage> | null>(null);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Website Information Pages ({infoPages.length})</h3>
          <p className="text-xs text-[#9C9890]">Edit About, Contact, Delivery Policy, Return Policy, Privacy, Terms, FAQs, or add custom pages.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({ title: '', slug: '', sectionGroup: 'custom', content: '', published: true, showInFooter: true })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Page</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.saveInfoPage(editing);
              setEditing(null);
              await onRefresh();
              notify('Information page saved.');
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Save failed.', true);
            }
          }}
          className="mb-5 space-y-3 rounded-lg border border-[#C5A96A]/30 bg-[#0D0F0D] p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Title *">
              <input required value={editing.title || ''} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Slug">
              <input value={editing.slug || ''} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Group">
              <select value={editing.sectionGroup || 'custom'} onChange={(e) => setEditing({ ...editing, sectionGroup: e.target.value as InfoPage['sectionGroup'] })} className={inputCls}>
                <option value="company">Company</option>
                <option value="policy">Policy</option>
                <option value="support">Support / FAQ</option>
                <option value="custom">Custom</option>
              </select>
            </Field>
          </div>
          <Field label="Page Content">
            <textarea rows={7} value={editing.content || ''} onChange={(e) => setEditing({ ...editing, content: e.target.value })} className={textareaCls} />
          </Field>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <ToggleRow label="Published" checked={editing.published !== false} onChange={(v) => setEditing({ ...editing, published: v })} />
            <ToggleRow label="Show Link in Footer" checked={editing.showInFooter !== false} onChange={(v) => setEditing({ ...editing, showInFooter: v })} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className={btnPrimaryCls}>Save Page</button>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {infoPages.map((p) => (
          <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3">
            <div>
              <p className="text-sm font-semibold text-[#F6F2E9]">{p.title}</p>
              <p className="font-mono text-[11px] text-[#9C9890]">
                #/page/{p.slug} · {p.sectionGroup} · {p.published ? 'Published' : 'Hidden'}
              </p>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setEditing(p)} className={btnSecondaryCls}>Edit</button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteInfoPage(p.id);
                  await onRefresh();
                  notify('Page deleted.');
                }}
                className={btnDangerCls}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GoogleMapsModule({
  settings,
  onRefresh,
  notify,
}: {
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [mapCfg, setMapCfg] = useState(settings.mapConfig);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Google Maps & Store Location</h3>
          <p className="text-xs text-[#9C9890]">Embed URL is strictly allowlisted to https://www.google.com/maps/embed...</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await api.saveSettings({ mapConfig: mapCfg });
            await onRefresh();
            notify('Store location & map updated.');
          }}
          className={btnPrimaryCls}
        >
          Save Location
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Store Name">
          <input value={mapCfg.storeName} onChange={(e) => setMapCfg({ ...mapCfg, storeName: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Phone">
          <input value={mapCfg.phone} onChange={(e) => setMapCfg({ ...mapCfg, phone: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Google Maps Directions URL">
          <input value={mapCfg.mapsUrl} onChange={(e) => setMapCfg({ ...mapCfg, mapsUrl: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Google Maps Embed URL">
          <input value={mapCfg.embedUrl} onChange={(e) => setMapCfg({ ...mapCfg, embedUrl: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Opening Hours">
          <input value={mapCfg.openingHours} onChange={(e) => setMapCfg({ ...mapCfg, openingHours: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Holidays / Closed Days">
          <input value={mapCfg.holidays} onChange={(e) => setMapCfg({ ...mapCfg, holidays: e.target.value })} className={inputCls} />
        </Field>
      </div>
      <div className="mt-3 space-y-3">
        <Field label="Full Address">
          <textarea rows={2} value={mapCfg.fullAddress} onChange={(e) => setMapCfg({ ...mapCfg, fullAddress: e.target.value })} className={textareaCls} />
        </Field>
        <Field label="Landmark">
          <input value={mapCfg.landmark} onChange={(e) => setMapCfg({ ...mapCfg, landmark: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Store Photos (comma-separated URLs or upload)">
          <div className="space-y-2">
            <input
              value={(mapCfg.photos || []).join(', ')}
              onChange={(e) => setMapCfg({ ...mapCfg, photos: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
              className={inputCls}
            />
            <MediaUploader
              label="Upload Store Photo"
              onUploaded={(url) => setMapCfg({ ...mapCfg, photos: [...(mapCfg.photos || []), url] })}
              onError={(m) => notify(m, true)}
            />
          </div>
        </Field>
      </div>
    </div>
  );
}
