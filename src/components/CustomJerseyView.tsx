import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  MessageCircle,
  Star,
} from 'lucide-react';
import type {
  CustomDesign,
  FabricOption,
  OrderRecord,
  Review,
  SiteSettings,
} from '../types.ts';
import { api } from '../lib/api.ts';
import { formatBDT } from '../lib/pricing.ts';
import { KitArtwork } from './KitArtwork.tsx';

interface CustomJerseyViewProps {
  designs: CustomDesign[];
  fabrics: FabricOption[];
  reviews: Review[];
  settings: SiteSettings;
}

export function CustomJerseyView({
  designs,
  fabrics,
  reviews,
  settings,
}: CustomJerseyViewProps) {
  const minQty = settings.minCustomOrderQty || 10;
  const [selectedDesignId, setSelectedDesignId] = useState<string>(designs[0]?.id || '');
  const [fabricId, setFabricId] = useState<string>(fabrics[1]?.id || fabrics[0]?.id || '');
  const [quantity, setQuantity] = useState<number>(minQty);

  useEffect(() => {
    if ((!selectedDesignId || !designs.some((d) => d.id === selectedDesignId)) && designs[0]?.id) {
      setSelectedDesignId(designs[0].id);
    }
  }, [designs, selectedDesignId]);

  useEffect(() => {
    if ((!fabricId || !fabrics.some((f) => f.id === fabricId)) && (fabrics[1]?.id || fabrics[0]?.id)) {
      setFabricId(fabrics[1]?.id || fabrics[0]?.id || '');
    }
  }, [fabrics, fabricId]);
  const [deliveryZone, setDeliveryZone] = useState<'inside_dhaka' | 'outside_dhaka'>('inside_dhaka');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [requirements, setRequirements] = useState('');

  const [referenceUrl, setReferenceUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState<{
    order: OrderRecord;
    googleFormUrl: string;
    whatsappUrl: string;
  } | null>(null);

  const selectedFabric = fabrics.find((f) => f.id === fabricId) || fabrics[0];
  const deliveryFee =
    deliveryZone === 'outside_dhaka'
      ? settings.wholesaleOutsideDhakaFeeBDT
      : settings.wholesaleInsideDhakaFeeBDT;
  const estimatedSubtotal = (selectedFabric?.pricePerPieceBDT || 0) * Math.max(minQty, quantity);
  const estimatedTotal = estimatedSubtotal + deliveryFee;

  const customReviews = reviews.filter((r) => r.scope === 'custom');

  const handleUpload = async (file: File | null) => {
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const uploaded = await api.uploadImage(file, false);
      setReferenceUrl(uploaded.url);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (quantity < minQty) {
      setSubmitError(`Minimum order quantity for custom jerseys is ${minQty} pieces.`);
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.submitCustomOrder({
        customerName,
        phone,
        deliveryZone,
        address,
        fabricId,
        designId: selectedDesignId || undefined,
        quantity,
        referenceImageUrl: referenceUrl || undefined,
        customRequirements: requirements,
        deliveryDate: deliveryDate || undefined,
      });
      setResult(res);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="animate-tursa-enter mx-auto max-w-[1400px] px-4 py-12 sm:px-6 lg:px-10">
      <div className="border-b border-white/[0.08] pb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#A8E6C1]">
          Minimum Order: {minQty} Pieces
        </p>
        <h1 className="font-display mt-1 text-5xl font-medium text-[#F6F2E9] sm:text-6xl">
          Custom Jersey Studio
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#9C9890]">
          Pick a seller-crafted template or upload your own reference mockup. We handle all
          custom color matching directly with your captain after confirming your fabric and
          roster requirements.
        </p>
      </div>

      {/* Seller-uploaded design gallery */}
      <section className="mt-10">
        <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
          Available Studio Designs
        </h2>
        <p className="mt-1 text-xs text-[#9C9890]">
          Select a starting design below, or upload your own reference artwork in the order form.
        </p>

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {designs.map((design) => {
            const active = selectedDesignId === design.id;
            return (
              <button
                key={design.id}
                type="button"
                onClick={() => setSelectedDesignId(design.id)}
                className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-colors ${
                  active
                    ? 'border-[#A8E6C1] bg-[#161B16]'
                    : 'border-white/[0.08] bg-[#131614] hover:border-white/[0.25]'
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <KitArtwork
                    src={design.imageUrl}
                    svgVisual={design.svgVisual}
                    alt={design.title}
                    className="transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-[0.12em] text-[#9C9890]">
                      {design.teamType}
                    </span>
                    {active && (
                      <span className="text-[11px] font-semibold text-[#A8E6C1]">Selected</span>
                    )}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-[#F6F2E9]">{design.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#9C9890]">
                    {design.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Custom Order Workspace */}
      <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Fabric selection with visible prices */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
              Choose Fabric & Price
            </h2>
            <p className="mt-1 text-xs text-[#9C9890]">
              All prices are per jersey including front/back sublimation and player names/numbers.
            </p>
          </div>

          <div className="space-y-3">
            {fabrics.map((fabric) => {
              const active = fabricId === fabric.id;
              return (
                <button
                  key={fabric.id}
                  type="button"
                  onClick={() => setFabricId(fabric.id)}
                  className={`flex w-full items-start justify-between gap-4 rounded-lg border p-4 text-left transition-colors ${
                    active
                      ? 'border-[#A8E6C1] bg-[#A8E6C1]/[0.07]'
                      : 'border-white/[0.08] bg-[#131614] hover:border-white/[0.22]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#F6F2E9]">{fabric.name}</span>
                      <span className="font-mono text-[11px] text-[#9C9890]">· {fabric.gsm}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#C8CFCB]">{fabric.feel}</p>
                    <p className="mt-0.5 text-[11px] text-[#8C938E]">Best for: {fabric.bestFor}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className="font-mono text-lg font-semibold tabular-nums text-[#A8E6C1]">
                      {formatBDT(fabric.pricePerPieceBDT)}
                    </span>
                    <span className="block text-[11px] text-[#9C9890]">per piece</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Reference image upload */}
          <div className="rounded-lg border border-dashed border-white/[0.18] bg-[#131614] p-5">
            <h3 className="text-sm font-semibold text-[#F6F2E9]">
              Upload Reference Image (Optional)
            </h3>
            <p className="mt-1 text-xs text-[#9C9890]">
              PNG, JPG, or WebP up to 3 MB. Our designer reviews your file directly before printing.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-white/[0.14] bg-[#0E100E] px-4 text-xs font-semibold text-[#F6F2E9] transition-colors hover:border-[#A8E6C1]">
                <ImagePlus className="h-4 w-4 text-[#A8E6C1]" />
                <span>{uploading ? 'Uploading...' : 'Select Reference File'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => handleUpload(e.target.files?.[0] || null)}
                />
              </label>

              {referenceUrl && (
                <div className="flex items-center gap-3">
                  <img
                    src={referenceUrl}
                    alt="Uploaded custom jersey reference"
                    className="h-14 w-14 rounded border border-white/[0.12] object-cover"
                  />
                  <span className="text-xs text-[#A8E6C1]">Reference uploaded</span>
                </div>
              )}
            </div>
            {uploadError && <p className="mt-2 text-xs text-red-400">{uploadError}</p>}
          </div>
        </div>

        {/* Custom order form */}
        <div className="lg:col-span-6">
          {result ? (
            <div className="space-y-5 rounded-lg border border-[#A8E6C1]/35 bg-[#131614] p-7">
              <div className="flex items-center gap-2 text-[#A8E6C1]">
                <CheckCircle2 className="h-5 w-5" />
                <h3 className="text-lg font-semibold">
                  Custom Request {result.order.orderNumber} Logged
                </h3>
              </div>
              <p className="text-sm text-[#D8DDD9]">
                Estimated total for {result.order.quantityTotal} pieces in{' '}
                {result.order.fabricName}:{' '}
                <strong className="font-mono text-[#F6F2E9]">
                  {formatBDT(result.order.finalTotalBDT)}
                </strong>
                . Our studio confirms exact mockup artwork before production.
              </p>
              <div className="grid gap-3">
                <a
                  href={result.googleFormUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="tursa-btn-gold flex h-11 items-center justify-center gap-2 px-4 text-xs font-semibold uppercase tracking-[0.08em]"
                >
                  <span>Open Pre-Filled Google Form</span>
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href={result.whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                  data-tursa-btn="whatsapp"
                  className="flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold uppercase tracking-[0.08em]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Send Artwork on WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => setResult(null)}
                  className="text-xs text-[#9C9890] hover:text-[#F6F2E9]"
                >
                  Submit another custom team request
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="space-y-4 rounded-lg border border-white/[0.08] bg-[#131614] p-6 sm:p-7"
            >
              <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
                Order Requirements
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[#9C9890]">
                    Quantity (min {minQty} pcs) *
                  </label>
                  <input
                    required
                    type="number"
                    min={minQty}
                    max={1000}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 font-mono text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#9C9890]">
                    Target Delivery Date
                  </label>
                  <input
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
                  className={`h-10 rounded-md border text-xs font-medium transition-colors ${
                    deliveryZone === 'inside_dhaka'
                      ? 'border-[#A8E6C1] bg-[#A8E6C1]/12 text-[#A8E6C1]'
                      : 'border-white/[0.1] text-[#9C9890]'
                  }`}
                >
                  Inside Dhaka ({formatBDT(settings.wholesaleInsideDhakaFeeBDT)})
                </button>
                <button
                  type="button"
                  onClick={() => setDeliveryZone('outside_dhaka')}
                  className={`h-10 rounded-md border text-xs font-medium transition-colors ${
                    deliveryZone === 'outside_dhaka'
                      ? 'border-[#A8E6C1] bg-[#A8E6C1]/12 text-[#A8E6C1]'
                      : 'border-white/[0.1] text-[#9C9890]'
                  }`}
                >
                  Outside Dhaka ({formatBDT(settings.wholesaleOutsideDhakaFeeBDT)})
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Captain / Organizer Name *"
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
              </div>

              <input
                required
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Delivery address / university / club location *"
                className="h-10 w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />

              <textarea
                rows={4}
                value={requirements}
                onChange={(e) => setRequirements(e.target.value)}
                placeholder="Roster size breakdown, player names/numbers, collar style, crest notes, or sponsor logo details..."
                className="w-full rounded-md border border-white/[0.12] bg-[#0E100E] px-3 py-2 text-sm text-[#F6F2E9] focus:border-[#A8E6C1] focus:outline-none"
              />

              <div className="rounded-md border border-white/[0.08] bg-[#0E100E] p-4 text-sm">
                <div className="flex justify-between text-[#9C9890]">
                  <span>
                    {selectedFabric?.name} × {Math.max(minQty, quantity)}
                  </span>
                  <span className="font-mono tabular-nums text-[#F6F2E9]">
                    {formatBDT(estimatedSubtotal)}
                  </span>
                </div>
                <div className="mt-1 flex justify-between text-[#9C9890]">
                  <span>Bulk Delivery</span>
                  <span className="font-mono tabular-nums text-[#F6F2E9]">
                    {formatBDT(deliveryFee)}
                  </span>
                </div>
                <div className="mt-2 flex justify-between border-t border-white/[0.08] pt-2 font-semibold">
                  <span>Estimated Total</span>
                  <span className="font-mono tabular-nums text-[#A8E6C1]">
                    {formatBDT(estimatedTotal)}
                  </span>
                </div>
              </div>

              {submitError && <p className="text-xs text-red-400">{submitError}</p>}

              <button
                type="submit"
                disabled={submitting}
                data-tursa-btn="submit"
                className="tursa-btn-gold h-12 w-full text-xs font-semibold uppercase tracking-[0.1em] disabled:opacity-50"
              >
                {submitting ? 'Submitting Request...' : 'Submit Custom Order Request'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Custom Team Reviews */}
      {customReviews.length > 0 && (
        <section className="mt-16 border-t border-white/[0.08] pt-12">
          <h2 className="font-display text-3xl font-medium text-[#F6F2E9]">
            Past Team Orders & Reviews
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
            {customReviews.map((rev) => (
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
