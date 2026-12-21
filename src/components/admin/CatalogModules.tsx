import { useState } from 'react';
import { Copy, Megaphone, Plus, Trash2 } from 'lucide-react';
import type {
  Category,
  CustomDesign,
  EditionType,
  FilterAttribute,
  KitType,
  Product,
  ProductCategory,
  SizeType,
  SleeveType,
  TeamKind,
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

export function ProductManagerModule({
  products,
  categories,
  filterAttributes,
  customDesigns,
  onRefresh,
  notify,
  onPromoteProduct,
}: {
  products: Product[];
  categories: Category[];
  filterAttributes: FilterAttribute[];
  customDesigns: CustomDesign[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
  onPromoteProduct?: (product: Product) => void;
}) {
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [editingDesign, setEditingDesign] = useState<Partial<CustomDesign> | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      await api.saveProduct(editing);
      setEditing(null);
      await onRefresh();
      notify('Product saved to catalog.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Products ({products.length})</h3>
            <p className="text-xs text-[#9C9890]">Create, edit, duplicate, upload photos/videos, and configure SEO & variants.</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setEditing({
                name: '',
                clubOrNation: '',
                season: '2024/25',
                sku: '',
                category: 'Club',
                categoryId: categories[0]?.id,
                basePriceBDT: 1150,
                compareAtPriceBDT: 1350,
                wholesalePriceBDT: 700,
                playerEditionSurchargeBDT: 350,
                fullSleeveSurchargeBDT: 180,
                stock: 20,
                availableSizes: ['S', 'M', 'L', 'XL', 'XXL'],
                availableSleeves: ['Half Sleeve', 'Full Sleeve'],
                availableEditions: ['BD Premium', 'Player Edition'],
                images: [],
                description: '',
                fabricNotes: '165 GSM micro-perforated polyester',
                giftBoxEligible: true,
                active: true,
              })
            }
            className={btnPrimaryCls}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </button>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="mb-6 space-y-4 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-5">
            <h4 className="text-sm font-semibold text-[#A8E6C1]">
              {editing.id ? `Edit: ${editing.clubOrNation} ${editing.name}` : 'New Jersey Product'}
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field label="Club / Nation *">
                <input
                  required
                  value={editing.clubOrNation || ''}
                  onChange={(e) => setEditing({ ...editing, clubOrNation: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Jersey Title *">
                <input
                  required
                  value={editing.name || ''}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="SKU">
                <input
                  value={editing.sku || ''}
                  onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                  placeholder="TS-FCB-H24"
                  className={inputCls}
                />
              </Field>
              <Field label="Season">
                <input
                  value={editing.season || ''}
                  onChange={(e) => setEditing({ ...editing, season: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="Product Type">
                <select
                  value={editing.productType || 'jersey'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      productType: e.target.value as 'jersey' | 'other',
                    })
                  }
                  className={inputCls}
                >
                  <option value="jersey">Football Jersey</option>
                  <option value="other">Other Product (Non-Jersey)</option>
                </select>
              </Field>
              <Field label="Primary Division">
                <select
                  value={editing.category || 'Club'}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as ProductCategory })}
                  className={inputCls}
                >
                  <option value="Club">Club</option>
                  <option value="National Team">National Team</option>
                  <option value="Retro">Retro</option>
                  <option value="Special Edition">Special Edition</option>
                </select>
              </Field>
              {editing.productType === 'other' && (
                <div className="sm:col-span-2 lg:col-span-3">
                  <Field
                    label="Custom Option Groups (one per line: Label: Opt1, Opt2)"
                    hint="Example: Color: Black, White, Olive — shown instead of jersey Sleeve/Edition selectors."
                  >
                    <textarea
                      rows={2}
                      value={(editing.customOptionGroups || [])
                        .map((g) => `${g.label}: ${g.values.join(', ')}`)
                        .join('\n')}
                      onChange={(e) => {
                        const groups = e.target.value
                          .split('\n')
                          .map((line) => line.trim())
                          .filter(Boolean)
                          .map((line) => {
                            const [labelPart, ...rest] = line.split(':');
                            const label = (labelPart || '').trim();
                            const values = rest
                              .join(':')
                              .split(',')
                              .map((v) => v.trim())
                              .filter(Boolean);
                            return label && values.length ? { label, values } : null;
                          })
                          .filter((g): g is { label: string; values: string[] } => Boolean(g));
                        setEditing({ ...editing, customOptionGroups: groups });
                      }}
                      placeholder="Color: Matte Black, Cream&#10;Material: Cotton, Polyester"
                      className={`${inputCls} h-auto py-2`}
                    />
                  </Field>
                </div>
              )}
              <Field label="CMS Category">
                <select
                  value={editing.categoryId || ''}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className={inputCls}
                >
                  <option value="">None</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </Field>
              <Field label="Regular / Compare Price (৳)">
                <input
                  type="number"
                  value={editing.compareAtPriceBDT || ''}
                  onChange={(e) => setEditing({ ...editing, compareAtPriceBDT: Number(e.target.value) || undefined })}
                  className={inputCls}
                />
              </Field>
              <Field label="Selling Price (৳) *">
                <input
                  required
                  type="number"
                  value={editing.basePriceBDT || ''}
                  onChange={(e) => setEditing({ ...editing, basePriceBDT: Number(e.target.value) })}
                  className={inputCls}
                />
              </Field>
              <Field label="Wholesale Price (৳) *">
                <input
                  required
                  type="number"
                  value={editing.wholesalePriceBDT || ''}
                  onChange={(e) => setEditing({ ...editing, wholesalePriceBDT: Number(e.target.value) })}
                  className={inputCls}
                />
              </Field>
              <Field label="Player Edition + (৳)">
                <input
                  type="number"
                  value={editing.playerEditionSurchargeBDT ?? 350}
                  onChange={(e) => setEditing({ ...editing, playerEditionSurchargeBDT: Number(e.target.value) })}
                  className={inputCls}
                />
              </Field>
              <Field label="Full Sleeve + (৳)">
                <input
                  type="number"
                  value={editing.fullSleeveSurchargeBDT ?? 180}
                  onChange={(e) => setEditing({ ...editing, fullSleeveSurchargeBDT: Number(e.target.value) })}
                  className={inputCls}
                />
              </Field>
              <Field label="Stock Qty">
                <input
                  type="number"
                  value={editing.stock ?? 0}
                  onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                  className={inputCls}
                />
              </Field>
              <Field label="Subcategory">
                <input
                  value={editing.subcategory || ''}
                  onChange={(e) => setEditing({ ...editing, subcategory: e.target.value })}
                  placeholder="e.g. Matchday, Champions League"
                  className={inputCls}
                />
              </Field>
              <Field label="Team Type (for filter)">
                <select
                  value={editing.teamType || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      teamType: (e.target.value || undefined) as TeamKind | undefined,
                    })
                  }
                  className={inputCls}
                >
                  <option value="">Auto (from division)</option>
                  <option value="club">Football Club / Team</option>
                  <option value="national">National Team</option>
                </select>
              </Field>
              <Field label="Kit Type (for filter)">
                <select
                  value={editing.kitType || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      kitType: (e.target.value || undefined) as KitType | undefined,
                    })
                  }
                  className={inputCls}
                >
                  <option value="">Auto (detect from title)</option>
                  <option value="Home">Home</option>
                  <option value="Away">Away</option>
                  <option value="Third">Third</option>
                  <option value="Fourth">Fourth</option>
                  <option value="Retro">Retro</option>
                </select>
              </Field>
              <Field label="Badge / Tag">
                <select
                  value={editing.badge || ''}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      badge: (e.target.value || undefined) as Product['badge'],
                    })
                  }
                  className={inputCls}
                >
                  <option value="">None</option>
                  <option value="New">New</option>
                  <option value="Bestseller">Bestseller</option>
                  <option value="Special Edition">Special Edition</option>
                  <option value="Archive">Archive</option>
                  <option value="Low Stock">Low Stock</option>
                </select>
              </Field>
              <Field label="Popularity Rank Score" hint="Higher appears first in Most Popular sort">
                <input
                  type="number"
                  min={0}
                  value={editing.popularityScore ?? 0}
                  onChange={(e) => setEditing({ ...editing, popularityScore: Number(e.target.value) || 0 })}
                  className={inputCls}
                />
              </Field>
            </div>

            {/* Variants used directly by storefront filters */}
            <div className="grid grid-cols-1 gap-3 rounded-md border border-white/[0.08] bg-[#121512] p-3.5 text-xs text-[#C8CFCB] sm:grid-cols-3">
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A8AEA9]">Sizes</p>
                <div className="flex flex-wrap gap-2">
                  {(['S', 'M', 'L', 'XL', 'XXL'] as SizeType[]).map((sz) => {
                    const checked = (editing.availableSizes || []).includes(sz);
                    return (
                      <label key={sz} className="inline-flex cursor-pointer items-center gap-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const cur = editing.availableSizes || [];
                            const next = checked ? cur.filter((x) => x !== sz) : [...cur, sz];
                            setEditing({ ...editing, availableSizes: next.length ? next : [sz] });
                          }}
                          className="accent-[#A8E6C1]"
                        />
                        <span>{sz}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A8AEA9]">Sleeves</p>
                <div className="flex flex-wrap gap-3">
                  {(['Half Sleeve', 'Full Sleeve'] as SleeveType[]).map((sl) => {
                    const checked = (editing.availableSleeves || []).includes(sl);
                    return (
                      <label key={sl} className="inline-flex cursor-pointer items-center gap-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const cur = editing.availableSleeves || [];
                            const next = checked ? cur.filter((x) => x !== sl) : [...cur, sl];
                            setEditing({ ...editing, availableSleeves: next.length ? next : [sl] });
                          }}
                          className="accent-[#A8E6C1]"
                        />
                        <span>{sl}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A8AEA9]">Editions</p>
                <div className="flex flex-wrap gap-3">
                  {(['BD Premium', 'Player Edition'] as EditionType[]).map((ed) => {
                    const checked = (editing.availableEditions || []).includes(ed);
                    return (
                      <label key={ed} className="inline-flex cursor-pointer items-center gap-1">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            const cur = editing.availableEditions || [];
                            const next = checked ? cur.filter((x) => x !== ed) : [...cur, ed];
                            setEditing({ ...editing, availableEditions: next.length ? next : [ed] });
                          }}
                          className="accent-[#A8E6C1]"
                        />
                        <span>{ed}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Seller-defined custom filter attributes */}
            {filterAttributes.length > 0 && (
              <div className="space-y-2.5 rounded-md border border-white/[0.08] bg-[#121512] p-3.5 text-xs text-[#C8CFCB]">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A8E6C1]">
                  Custom Filter Attributes
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {filterAttributes.map((attr) => {
                    const curVals = editing.customAttributes?.[attr.key] || [];
                    return (
                      <div key={attr.id}>
                        <p className="mb-1 text-[11px] font-medium text-[#E4E7E4]">{attr.label}</p>
                        <div className="flex flex-wrap gap-2">
                          {attr.values.map((val) => {
                            const checked = curVals.includes(val);
                            return (
                              <label key={val} className="inline-flex cursor-pointer items-center gap-1">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const nextVals = checked
                                      ? curVals.filter((x) => x !== val)
                                      : [...curVals, val];
                                    const nextMap = { ...(editing.customAttributes || {}) };
                                    if (nextVals.length > 0) nextMap[attr.key] = nextVals;
                                    else delete nextMap[attr.key];
                                    setEditing({ ...editing, customAttributes: nextMap });
                                  }}
                                  className="accent-[#A8E6C1]"
                                />
                                <span>{val}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <Field label="Description">
              <textarea
                rows={3}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className={textareaCls}
              />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="Images (comma-separated URLs or upload)">
                <div className="space-y-2">
                  <input
                    value={(editing.images || []).join(', ')}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        images: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                      })
                    }
                    className={inputCls}
                  />
                  <MediaUploader
                    label="Upload Product Photo"
                    onUploaded={(url) =>
                      setEditing({ ...editing, images: [...(editing.images || []), url] })
                    }
                    onError={(m) => notify(m, true)}
                  />
                </div>
              </Field>
              <Field label="Product Video URL (MP4/WebM or YouTube embed)">
                <div className="space-y-2">
                  <input
                    value={editing.videoUrl || ''}
                    onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                    placeholder="https://www.youtube.com/embed/... or upload MP4"
                    className={inputCls}
                  />
                  <MediaUploader
                    label="Upload Video"
                    allowVideo
                    onUploaded={(url) => setEditing({ ...editing, videoUrl: url })}
                    onError={(m) => notify(m, true)}
                  />
                </div>
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field label="SEO Title">
                <input
                  value={editing.seoTitle || ''}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className={inputCls}
                />
              </Field>
              <Field label="SEO Meta Description">
                <input
                  value={editing.seoDescription || ''}
                  onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                  className={inputCls}
                />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              <ToggleRow label="Active" checked={editing.active !== false} onChange={(v) => setEditing({ ...editing, active: v })} />
              <ToggleRow label="Featured" checked={Boolean(editing.isFeatured)} onChange={(v) => setEditing({ ...editing, isFeatured: v })} />
              <ToggleRow label="Best Seller" checked={Boolean(editing.isBestSeller)} onChange={(v) => setEditing({ ...editing, isBestSeller: v })} />
              <ToggleRow label="New Arrival" checked={Boolean(editing.isLatest || editing.isNewArrival)} onChange={(v) => setEditing({ ...editing, isLatest: v, isNewArrival: v })} />
              <ToggleRow label="Gift Box OK" checked={editing.giftBoxEligible !== false} onChange={(v) => setEditing({ ...editing, giftBoxEligible: v })} />
            </div>

            <div className="flex gap-2">
              <button type="submit" disabled={busy} className={btnPrimaryCls}>Save Product</button>
              <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>Cancel</button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-white/[0.08] text-[11px] uppercase tracking-wider text-[#8E9590]">
              <tr>
                <th className="py-2 pr-3">Jersey</th>
                <th className="py-2 pr-3">SKU</th>
                <th className="py-2 pr-3">Retail / Wholesale</th>
                <th className="py-2 pr-3">Stock</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {products.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-3">
                    <p className="font-semibold text-[#F6F2E9]">{p.clubOrNation}</p>
                    <p className="text-[#9C9890]">{p.name}</p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-[#9C9890]">{p.sku || '—'}</td>
                  <td className="py-3 pr-3 font-mono tabular-nums">
                    <span className="text-[#F6F2E9]">{formatBDT(p.basePriceBDT)}</span>
                    <span className="text-[#747B76]"> / {formatBDT(p.wholesalePriceBDT)}</span>
                  </td>
                  <td className="py-3 pr-3 font-mono tabular-nums">
                    <span className={p.stock <= 5 ? 'text-amber-400' : 'text-[#A8E6C1]'}>{p.stock}</span>
                  </td>
                  <td className="py-3 pr-3">{p.active ? 'Published' : 'Draft'}</td>
                  <td className="py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      {onPromoteProduct && (
                        <button
                          type="button"
                          onClick={() => onPromoteProduct(p)}
                          className={btnSecondaryCls}
                          title="Promote this product in Meta Ads"
                        >
                          <Megaphone className="h-3.5 w-3.5 text-[#A8E6C1]" />
                        </button>
                      )}
                      <button type="button" onClick={() => setEditing(p)} className={btnSecondaryCls}>Edit</button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.duplicateProduct(p.id);
                          await onRefresh();
                          notify(`Duplicated ${p.name} as draft.`);
                        }}
                        className={btnSecondaryCls}
                        title="Duplicate product"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteProduct(p.id);
                          await onRefresh();
                          notify('Product deleted.');
                        }}
                        className={btnDangerCls}
                        aria-label="Delete product"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Custom Teamwear Studio Designs */}
      <div className={cardCls}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Custom Jersey Templates ({customDesigns.length})</h3>
            <p className="text-xs text-[#9C9890]">Seller-uploaded templates shown on the Custom Jersey Studio page.</p>
          </div>
          <button
            type="button"
            onClick={() => setEditingDesign({ title: '', teamType: 'University Cup', description: '', featured: true })}
            className={btnSecondaryCls}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Template</span>
          </button>
        </div>

        {editingDesign && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.saveCustomDesign(editingDesign);
              setEditingDesign(null);
              await onRefresh();
              notify('Custom design template saved.');
            }}
            className="mb-4 grid grid-cols-1 gap-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-4 sm:grid-cols-2"
          >
            <Field label="Title *">
              <input required value={editingDesign.title || ''} onChange={(e) => setEditingDesign({ ...editingDesign, title: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Team Type">
              <input value={editingDesign.teamType || ''} onChange={(e) => setEditingDesign({ ...editingDesign, teamType: e.target.value })} className={inputCls} />
            </Field>
            <Field label="Template Image">
              <div className="flex gap-2">
                <input value={editingDesign.imageUrl || ''} onChange={(e) => setEditingDesign({ ...editingDesign, imageUrl: e.target.value })} className={inputCls} />
                <MediaUploader label="Upload" onUploaded={(url) => setEditingDesign({ ...editingDesign, imageUrl: url })} onError={(m) => notify(m, true)} />
              </div>
            </Field>
            <Field label="Description">
              <input value={editingDesign.description || ''} onChange={(e) => setEditingDesign({ ...editingDesign, description: e.target.value })} className={inputCls} />
            </Field>
            <div className="flex gap-2 sm:col-span-2">
              <button type="submit" className={btnPrimaryCls}>Save Template</button>
              <button type="button" onClick={() => setEditingDesign(null)} className={btnSecondaryCls}>Cancel</button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {customDesigns.map((d) => (
            <div key={d.id} className="rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3">
              <p className="text-sm font-semibold text-[#F6F2E9]">{d.title}</p>
              <p className="text-xs text-[#9C9890]">{d.teamType}</p>
              <div className="mt-3 flex gap-1.5">
                <button type="button" onClick={() => setEditingDesign(d)} className={btnSecondaryCls}>Edit</button>
                <button
                  type="button"
                  onClick={async () => {
                    await api.deleteCustomDesign(d.id);
                    await onRefresh();
                    notify('Design removed.');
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
    </div>
  );
}

export function CategoryManagerModule({
  categories,
  onRefresh,
  notify,
}: {
  categories: Category[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<Partial<Category> | null>(null);

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Categories ({categories.length})</h3>
          <p className="text-xs text-[#9C9890]">Create unlimited product categories and control storefront visibility.</p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: '',
              slug: '',
              description: '',
              targetRoute: 'shop',
              order: categories.length + 1,
              active: true,
            })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Category</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.saveCategory(editing);
              setEditing(null);
              await onRefresh();
              notify('Category saved.');
            } catch (err) {
              notify(err instanceof Error ? err.message : 'Save failed.', true);
            }
          }}
          className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-4 sm:grid-cols-2"
        >
          <Field label="Name *">
            <input required value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Slug">
            <input value={editing.slug || ''} onChange={(e) => setEditing({ ...editing, slug: e.target.value })} placeholder="auto-generated" className={inputCls} />
          </Field>
          <Field label="Description">
            <input value={editing.description || ''} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={inputCls} />
          </Field>
          <Field label="Target Route">
            <select value={editing.targetRoute || 'shop'} onChange={(e) => setEditing({ ...editing, targetRoute: e.target.value as Category['targetRoute'] })} className={inputCls}>
              <option value="shop">Shop Catalog</option>
              <option value="custom">Custom Jersey Studio</option>
              <option value="wholesale">Wholesale Desk</option>
              <option value="offers">Offers Arena</option>
              <option value="history">Jersey History</option>
            </select>
          </Field>
          <Field label="Image URL">
            <div className="flex gap-2">
              <input value={editing.imageUrl || ''} onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })} className={inputCls} />
              <MediaUploader label="Upload" onUploaded={(url) => setEditing({ ...editing, imageUrl: url })} onError={(m) => notify(m, true)} />
            </div>
          </Field>
          <Field label="Display Order">
            <input type="number" value={editing.order ?? 1} onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })} className={inputCls} />
          </Field>
          <ToggleRow label="Active on storefront" checked={editing.active !== false} onChange={(v) => setEditing({ ...editing, active: v })} />
          <div className="flex items-end gap-2">
            <button type="submit" className={btnPrimaryCls}>Save Category</button>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>Cancel</button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {categories.map((cat) => (
          <div key={cat.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3">
            <div>
              <p className="text-sm font-semibold text-[#F6F2E9]">
                {cat.name}{' '}
                <span className="font-mono text-[11px] font-normal text-[#747B76]">/{cat.slug}</span>
              </p>
              <p className="text-xs text-[#9C9890]">{cat.description} · {cat.active ? 'Active' : 'Hidden'}</p>
            </div>
            <div className="flex gap-1.5">
              <button type="button" onClick={() => setEditing(cat)} className={btnSecondaryCls}>Edit</button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteCategory(cat.id);
                  await onRefresh();
                  notify('Category deleted.');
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

export function InventoryManagerModule({
  products,
  onRefresh,
  notify,
}: {
  products: Product[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [draftStock, setDraftStock] = useState<Record<string, number>>({});
  const lowStockCount = products.filter((p) => p.stock <= 10).length;

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">Inventory Control</h3>
          <p className="text-xs text-[#9C9890]">
            Stock decrements automatically after confirmed orders. {lowStockCount} SKU(s) at or below 10 pcs.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        {products.map((p) => {
          const val = draftStock[p.id] ?? p.stock;
          return (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3">
              <div>
                <p className="text-sm font-semibold text-[#F6F2E9]">
                  {p.clubOrNation} — {p.name}
                </p>
                <p className="font-mono text-[11px] text-[#747B76]">
                  {p.sku || p.id} · {p.stock === 0 ? 'OUT OF STOCK' : p.stock <= 10 ? 'LOW STOCK' : 'Healthy'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  value={val}
                  onChange={(e) => setDraftStock({ ...draftStock, [p.id]: Math.max(0, Number(e.target.value)) })}
                  className="h-9 w-24 rounded-md border border-white/[0.12] bg-[#121412] px-2 font-mono text-sm text-[#F6F2E9]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await api.saveProduct({ id: p.id, stock: val });
                    await onRefresh();
                    notify(`Updated stock for ${p.clubOrNation} to ${val}.`);
                  }}
                  className={btnPrimaryCls}
                >
                  Update
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FilterAttributesModule({
  filterAttributes,
  onRefresh,
  notify,
}: {
  filterAttributes: FilterAttribute[];
  onRefresh: () => Promise<void>;
  notify: (msg: string, isError?: boolean) => void;
}) {
  const [editing, setEditing] = useState<(Partial<FilterAttribute> & { rawValues?: string }) | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    try {
      const values = (editing.rawValues ?? (editing.values || []).join(', '))
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      await api.saveFilterAttribute({
        id: editing.id,
        label: editing.label,
        key: editing.key,
        values,
        active: editing.active !== false,
        order: editing.order ?? filterAttributes.length + 1,
      });
      setEditing(null);
      await onRefresh();
      notify('Filter attribute saved. You can now assign it to products.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed.', true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cardCls}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-medium text-[#F6F2E9]">
            Filter Attributes ({filterAttributes.length})
          </h3>
          <p className="text-xs text-[#9C9890]">
            Create custom storefront filters (e.g., League, Collar Style, Fit, Fabric Grade) without editing source code.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              label: '',
              key: '',
              rawValues: '',
              active: true,
              order: filterAttributes.length + 1,
            })
          }
          className={btnPrimaryCls}
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Filter Attribute</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="mb-5 grid grid-cols-1 gap-3 rounded-lg border border-[#A8E6C1]/30 bg-[#0D0F0D] p-4 sm:grid-cols-2"
        >
          <Field label="Filter Label *" hint="Shown to shoppers in the filter sidebar">
            <input
              required
              value={editing.label || ''}
              onChange={(e) => setEditing({ ...editing, label: e.target.value })}
              placeholder="e.g. League / Tournament"
              className={inputCls}
            />
          </Field>
          <Field label="Attribute Key" hint="Auto-generated if left blank">
            <input
              value={editing.key || ''}
              onChange={(e) => setEditing({ ...editing, key: e.target.value })}
              placeholder="e.g. league"
              className={inputCls}
            />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Filter Values (comma-separated) *" hint="Example: La Liga, Premier League, Serie A">
              <input
                required
                value={editing.rawValues ?? (editing.values || []).join(', ')}
                onChange={(e) => setEditing({ ...editing, rawValues: e.target.value })}
                placeholder="Option 1, Option 2, Option 3"
                className={inputCls}
              />
            </Field>
          </div>
          <Field label="Display Order">
            <input
              type="number"
              value={editing.order ?? 1}
              onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
              className={inputCls}
            />
          </Field>
          <ToggleRow
            label="Visible in storefront filters"
            checked={editing.active !== false}
            onChange={(v) => setEditing({ ...editing, active: v })}
          />
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={busy} className={btnPrimaryCls}>
              Save Attribute
            </button>
            <button type="button" onClick={() => setEditing(null)} className={btnSecondaryCls}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {filterAttributes.map((attr) => (
          <div
            key={attr.id}
            className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-white/[0.08] bg-[#0D0F0D] p-3.5"
          >
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#F6F2E9]">
                {attr.label}{' '}
                <span className="font-mono text-[11px] font-normal text-[#747B76]">
                  ({attr.key}) · {attr.active ? 'Visible' : 'Hidden'}
                </span>
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {attr.values.map((val) => (
                  <span
                    key={val}
                    className="rounded border border-white/[0.1] bg-[#141714] px-2 py-0.5 text-[11px] text-[#D8DDD9]"
                  >
                    {val}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 gap-1.5">
              <button
                type="button"
                onClick={() => setEditing({ ...attr, rawValues: attr.values.join(', ') })}
                className={btnSecondaryCls}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={async () => {
                  await api.deleteFilterAttribute(attr.id);
                  await onRefresh();
                  notify('Filter attribute removed.');
                }}
                className={btnDangerCls}
                aria-label="Delete filter attribute"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
        {filterAttributes.length === 0 && (
          <p className="py-6 text-center text-xs text-[#747B76]">
            No custom filter attributes yet. Click “New Filter Attribute” to add one.
          </p>
        )}
      </div>
    </div>
  );
}
