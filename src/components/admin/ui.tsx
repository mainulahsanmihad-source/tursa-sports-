import { useState } from 'react';
import { Upload } from 'lucide-react';
import { api } from '../../lib/api.ts';

export const inputCls =
  'h-10 w-full rounded-md border border-white/[0.12] bg-[#0B0D0B] px-3 text-sm text-[#F6F2E9] placeholder-[#68706A] focus:border-[#A8E6C1] focus:outline-none';
export const textareaCls =
  'w-full rounded-md border border-white/[0.12] bg-[#0B0D0B] px-3 py-2 text-sm text-[#F6F2E9] placeholder-[#68706A] focus:border-[#A8E6C1] focus:outline-none';
export const btnPrimaryCls =
  'tursa-btn-gold inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[8px] px-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-white disabled:cursor-not-allowed disabled:opacity-55';
export const btnSecondaryCls =
  'inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[8px] border border-[#C5A36B]/35 bg-[#161513] px-3.5 text-xs font-medium text-[#F6F2E9] transition-all duration-200 hover:border-[#C5A36B] hover:bg-[#23201B] focus-visible:outline-2 focus-visible:outline-[#D8BB83] disabled:opacity-50';
export const btnDangerCls =
  'inline-flex min-h-[34px] items-center justify-center gap-1 rounded-[8px] border border-red-500/40 bg-red-950/40 px-2.5 text-xs font-medium text-red-200 transition-colors hover:bg-red-900/55 focus-visible:outline-2 focus-visible:outline-red-400';
export const cardCls = 'rounded-lg border border-white/[0.08] bg-[#121412] p-5';

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#A8AEA9]">
        {label}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-[#747B76]">{hint}</span>}
    </label>
  );
}

export function MediaUploader({
  label = 'Upload image',
  allowVideo = false,
  onUploaded,
  onError,
}: {
  label?: string;
  allowVideo?: boolean;
  onUploaded: (url: string) => void;
  onError: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);

  return (
    <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-dashed border-white/[0.2] bg-[#0E100E] px-3 text-xs font-medium text-[#D8DDD9] hover:border-[#A8E6C1]">
      <Upload className="h-3.5 w-3.5 text-[#A8E6C1]" />
      <span>{busy ? 'Uploading...' : label}</span>
      <input
        type="file"
        accept={
          allowVideo
            ? 'image/png,image/jpeg,image/webp,video/mp4,video/webm'
            : 'image/png,image/jpeg,image/webp'
        }
        className="hidden"
        disabled={busy}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          try {
            const res = await api.uploadImage(f, true);
            onUploaded(res.url);
          } catch (err) {
            onError(err instanceof Error ? err.message : 'Upload failed.');
          } finally {
            setBusy(false);
            e.target.value = '';
          }
        }}
      />
    </label>
  );
}

export function ToggleRow({
  label,
  checked,
  onChange,
  description,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-3 rounded-md border border-white/[0.06] bg-[#0E100E] px-3.5 py-2.5">
      <div>
        <span className="block text-xs font-medium text-[#F6F2E9]">{label}</span>
        {description && <span className="block text-[11px] text-[#747B76]">{description}</span>}
      </div>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 accent-[#A8E6C1]"
      />
    </label>
  );
}
