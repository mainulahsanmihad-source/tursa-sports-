import { useEffect, useState } from 'react';
import { CheckCircle2, LogOut, PackageSearch, User } from 'lucide-react';
import type { CustomerAccountPublic, OrderRecord, OrderStatus } from '../types.ts';
import { api, getCustomerToken, setCustomerToken } from '../lib/api.ts';
import { formatBDT } from '../lib/pricing.ts';

interface OrderTrackingViewProps {
  initialTab?: 'track' | 'account';
}

const STATUS_STEPS: OrderStatus[] = ['Pending', 'Confirmed', 'Printing', 'Dispatched', 'Delivered'];

export function OrderTrackingView({ initialTab = 'track' }: OrderTrackingViewProps) {
  const [tab, setTab] = useState<'track' | 'account'>(initialTab);

  // Public Order Tracking state
  const [orderNumber, setOrderNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [trackLoading, setTrackLoading] = useState(false);
  const [trackError, setTrackError] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Pick<
    OrderRecord,
    | 'orderNumber'
    | 'type'
    | 'status'
    | 'trackingNote'
    | 'paymentMethod'
    | 'paymentStatus'
    | 'deliveryZone'
    | 'itemsSummary'
    | 'quantityTotal'
    | 'subtotalBDT'
    | 'discountBDT'
    | 'giftBoxTotalBDT'
    | 'deliveryChargeBDT'
    | 'finalTotalBDT'
    | 'offerTitle'
    | 'createdAt'
  > | null>(null);

  // Customer Account state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [customer, setCustomer] = useState<CustomerAccountPublic | null>(null);
  const [accountOrders, setAccountOrders] = useState<
    Array<{
      orderNumber: string;
      type: OrderRecord['type'];
      status: OrderStatus;
      trackingNote?: string;
      itemsSummary: string;
      finalTotalBDT: number;
      createdAt: string;
    }>
  >([]);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formAddress, setFormAddress] = useState('');

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!getCustomerToken()) return;
    api
      .getCustomerProfile()
      .then((res) => {
        setCustomer(res.customer);
        setAccountOrders(res.orders);
      })
      .catch(() => {
        setCustomerToken(null);
      });
  }, []);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    setTrackLoading(true);
    try {
      const res = await api.trackOrder(orderNumber.trim(), phone.trim());
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Order lookup failed.');
    } finally {
      setTrackLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const res = await api.loginCustomer({
          identifier: formEmail || formPhone,
          password: formPassword,
        });
        setCustomerToken(res.token);
        setCustomer(res.customer);
      } else {
        const res = await api.registerCustomer({
          name: formName,
          phone: formPhone,
          email: formEmail || undefined,
          password: formPassword,
          defaultAddress: formAddress || undefined,
        });
        setCustomerToken(res.token);
        setCustomer(res.customer);
      }
      const profile = await api.getCustomerProfile();
      setAccountOrders(profile.orders);
      setFormPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const activeStepIdx = trackedOrder ? STATUS_STEPS.indexOf(trackedOrder.status) : -1;

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1100px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-white/[0.08] pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A8E6C1]">
          Order Center
        </p>
        <h1 className="font-display mt-1 text-4xl font-medium text-[#F6F2E9] sm:text-5xl">
          Track Order & Account
        </h1>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={() => setTab('track')}
            className={`inline-flex h-10 items-center gap-2 rounded-md border px-4 text-xs font-semibold transition-colors ${
              tab === 'track'
                ? 'border-[#A8E6C1] bg-[#A8E6C1] text-[#0A0B0A]'
                : 'border-white/[0.12] text-[#C8CFCB] hover:border-white/[0.3]'
            }`}
          >
            <PackageSearch className="h-4 w-4" />
            <span>Track Order</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('account')}
            className={`inline-flex h-10 items-center gap-2 rounded-md border px-4 text-xs font-semibold transition-colors ${
              tab === 'account'
                ? 'border-[#A8E6C1] bg-[#A8E6C1] text-[#0A0B0A]'
                : 'border-white/[0.12] text-[#C8CFCB] hover:border-white/[0.3]'
            }`}
          >
            <User className="h-4 w-4" />
            <span>Customer Account</span>
          </button>
        </div>
      </div>

      {tab === 'track' ? (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleTrack}
            className="space-y-4 rounded-lg border border-white/[0.08] bg-[#131614] p-6 lg:col-span-5"
          >
            <h2 className="font-display text-2xl font-medium text-[#F6F2E9]">
              Find Your Order
            </h2>
            <p className="text-xs text-[#9C9890]">
              For your privacy, enter both your order number (e.g. TS-1001) and the phone number
              used at checkout.
            </p>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#D8DDD9]">Order Number</label>
              <input
                required
                type="text"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                placeholder="TS-1001"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0D0F0D] px-3 font-mono text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#D8DDD9]">Phone Number</label>
              <input
                required
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+880 1711-234567"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0D0F0D] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />
            </div>
            {trackError && <p className="text-xs text-red-400">{trackError}</p>}
            <button
              type="submit"
              disabled={trackLoading}
              data-tursa-btn="submit"
              className="tursa-btn-gold h-11 w-full text-xs font-semibold uppercase tracking-[0.1em] disabled:opacity-50"
            >
              {trackLoading ? 'Searching...' : 'Check Status'}
            </button>
          </form>

          <div className="lg:col-span-7">
            {trackedOrder ? (
              <div className="space-y-6 rounded-lg border border-white/[0.08] bg-[#131614] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-lg font-semibold text-[#A8E6C1]">
                      {trackedOrder.orderNumber}
                    </p>
                    <p className="text-xs capitalize text-[#9C9890]">
                      {trackedOrder.type} order · {new Date(trackedOrder.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="rounded border border-[#A8E6C1]/40 bg-[#A8E6C1]/10 px-3 py-1 text-xs font-semibold text-[#A8E6C1]">
                    {trackedOrder.status}
                  </span>
                </div>

                {trackedOrder.status !== 'Cancelled' && (
                  <div className="grid grid-cols-5 gap-2">
                    {STATUS_STEPS.map((step, idx) => {
                      const done = idx <= activeStepIdx;
                      return (
                        <div key={step} className="text-center">
                          <div
                            className={`mx-auto mb-1.5 flex h-6 w-6 items-center justify-center rounded-full border ${
                              done
                                ? 'border-[#A8E6C1] bg-[#A8E6C1] text-[#0A0B0A]'
                                : 'border-white/[0.14] text-[#666]'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </div>
                          <span className={`text-[10px] ${done ? 'text-[#F6F2E9]' : 'text-[#747B76]'}`}>
                            {step}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {trackedOrder.trackingNote && (
                  <div className="rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3 text-xs text-[#D8DDD9]">
                    <span className="font-semibold text-[#A8E6C1]">Latest update: </span>
                    {trackedOrder.trackingNote}
                  </div>
                )}

                <div className="space-y-2 border-t border-white/[0.08] pt-4 text-sm">
                  <p className="text-[#D8DDD9]">{trackedOrder.itemsSummary}</p>
                  <div className="flex justify-between text-xs text-[#9C9890]">
                    <span>Payment Method</span>
                    <span className="uppercase text-[#F6F2E9]">
                      {trackedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'} ({trackedOrder.paymentStatus})
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-[#9C9890]">
                    <span>Delivery Zone</span>
                    <span className="text-[#F6F2E9]">
                      {trackedOrder.deliveryZone === 'outside_dhaka' ? 'Outside Dhaka' : 'Inside Dhaka'}
                    </span>
                  </div>
                  {trackedOrder.discountBDT > 0 && (
                    <div className="flex justify-between text-xs text-[#A8E6C1]">
                      <span>{trackedOrder.offerTitle || 'Offer Discount'}</span>
                      <span className="font-mono">-{formatBDT(trackedOrder.discountBDT)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-white/[0.06] pt-2 font-semibold">
                    <span>Final Total</span>
                    <span className="font-mono text-[#A8E6C1]">{formatBDT(trackedOrder.finalTotalBDT)}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[240px] flex-col items-center justify-center rounded-lg border border-white/[0.08] bg-[#131614] p-8 text-center">
                <PackageSearch className="h-8 w-8 text-[#747B76]" />
                <p className="mt-3 text-sm font-medium text-[#D8DDD9]">
                  Enter your order reference and phone to view live fulfillment progress.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-8">
          {customer ? (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-white/[0.08] bg-[#131614] p-6">
                <div>
                  <h2 className="font-display text-2xl font-medium text-[#F6F2E9]">{customer.name}</h2>
                  <p className="text-xs text-[#9C9890]">
                    {customer.phone} {customer.email ? `· ${customer.email}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerToken(null);
                    setCustomer(null);
                    setAccountOrders([]);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/[0.14] px-3 text-xs font-medium text-[#D8DDD9] hover:border-red-400/60 hover:text-red-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold uppercase tracking-[0.14em] text-[#9C9890]">
                  Your Order History ({accountOrders.length})
                </h3>
                {accountOrders.length === 0 ? (
                  <p className="rounded-lg border border-white/[0.08] bg-[#131614] p-6 text-sm text-[#9C9890]">
                    No orders linked to this phone number yet.
                  </p>
                ) : (
                  accountOrders.map((o) => (
                    <div
                      key={o.orderNumber}
                      className="flex flex-col justify-between gap-3 rounded-lg border border-white/[0.08] bg-[#131614] p-5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-semibold text-[#A8E6C1]">
                            {o.orderNumber}
                          </span>
                          <span className="text-xs capitalize text-[#9C9890]">{o.type}</span>
                          <span className="rounded border border-white/[0.12] px-2 py-0.5 text-[11px] text-[#F6F2E9]">
                            {o.status}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-[#D8DDD9]">{o.itemsSummary}</p>
                        {o.trackingNote && (
                          <p className="mt-1 text-xs text-[#9C9890]">{o.trackingNote}</p>
                        )}
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="font-mono text-base font-semibold text-[#F6F2E9]">
                          {formatBDT(o.finalTotalBDT)}
                        </p>
                        <p className="text-xs text-[#747B76]">
                          {new Date(o.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleAuth}
              className="mx-auto max-w-md space-y-4 rounded-lg border border-white/[0.08] bg-[#131614] p-7"
            >
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`flex-1 rounded py-2 text-xs font-semibold ${
                    authMode === 'login' ? 'bg-[#A8E6C1] text-[#0A0B0A]' : 'bg-[#0D0F0D] text-[#9C9890]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`flex-1 rounded py-2 text-xs font-semibold ${
                    authMode === 'register' ? 'bg-[#A8E6C1] text-[#0A0B0A]' : 'bg-[#0D0F0D] text-[#9C9890]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authMode === 'register' && (
                <input
                  required
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Full Name *"
                  className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0D0F0D] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
                />
              )}

              <input
                required={authMode === 'register'}
                type="tel"
                value={formPhone}
                onChange={(e) => setFormPhone(e.target.value)}
                placeholder={authMode === 'login' ? 'Phone number (or enter email below)' : 'Phone number *'}
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0D0F0D] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />

              <input
                type="email"
                value={formEmail}
                onChange={(e) => setFormEmail(e.target.value)}
                placeholder="Email (optional)"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0D0F0D] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />

              <input
                required
                type="password"
                value={formPassword}
                onChange={(e) => setFormPassword(e.target.value)}
                placeholder="Password (min 6 chars) *"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0D0F0D] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />

              {authMode === 'register' && (
                <textarea
                  rows={2}
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="Default delivery address (optional)"
                  className="w-full rounded-md border border-white/[0.12] bg-[#0D0F0D] px-3 py-2 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
                />
              )}

              {authError && <p className="text-xs text-red-400">{authError}</p>}

              <button
                type="submit"
                disabled={authLoading}
                data-tursa-btn="login"
                className="tursa-btn-gold h-11 w-full text-xs font-semibold uppercase tracking-[0.1em] disabled:opacity-50"
              >
                {authLoading ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
              <p className="text-center text-[11px] text-[#747B76]">
                Accounts are optional — you can always order as a guest and track orders by Order Ref + Phone.
              </p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
