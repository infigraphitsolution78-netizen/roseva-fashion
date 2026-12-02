"use client";

import { useState } from "react";
import { ArrowUp, ArrowDown, Eye, EyeOff, Trash2, Pencil, Plus, Copy, GripVertical } from "lucide-react";
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button, Badge, Modal, Field, Input, Textarea, Select, Checkbox } from "./ui";
import { ImageField } from "./image-field";

export interface SectionItem {
  id?: string;
  type: string;
  title?: string | null;
  subtitle?: string | null;
  content?: unknown;
  bgColor?: string | null;
  spacing?: string | null;
  isVisible?: boolean;
  sortOrder?: number;
}

export const SECTION_TYPES = [
  "hero-slider", "image-banner", "split", "product-grid", "product-carousel",
  "category-grid", "collection-grid", "editorial-banner", "image-gallery",
  "video-banner", "rich-text", "html", "testimonials", "trust-features",
  "newsletter", "faq", "lookbook", "size-guide", "contact-form",
];

const TYPE_LABELS: Record<string, string> = {
  "hero-slider": "Hero Slider", "image-banner": "Image Banner", "split": "Split Image & Text",
  "product-grid": "Product Grid", "product-carousel": "Product Carousel",
  "category-grid": "Category Grid", "collection-grid": "Collection Grid",
  "editorial-banner": "Editorial Banner", "image-gallery": "Image Gallery",
  "video-banner": "Video Banner", "rich-text": "Rich Text", "html": "HTML",
  "testimonials": "Testimonials", "trust-features": "Trust Features",
  "newsletter": "Newsletter", "faq": "FAQ", "lookbook": "Lookbook",
  "size-guide": "Size Guide", "contact-form": "Contact Form",
};

function SortableRow({ section, index, children }: {
  section: SectionItem; index: number; children: React.ReactNode;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: `sec-${index}` });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn2("flex items-center gap-2 rounded-lg border bg-white px-3 py-2.5", !section.isVisible && "opacity-50", isDragging && "z-10 shadow-lg")}>
      <button {...attributes} {...listeners} className="cursor-grab touch-none p-1 text-ink-soft/50 hover:text-ink active:cursor-grabbing" title="Drag to reorder" aria-label="Drag to reorder">
        <GripVertical size={15} />
      </button>
      {children}
    </div>
  );
}

export function SectionListEditor({ sections, onChange }: { sections: SectionItem[]; onChange: (s: SectionItem[]) => void }) {
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState<SectionItem | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = Number(String(active.id).replace("sec-", ""));
    const to = Number(String(over.id).replace("sec-", ""));
    if (Number.isNaN(from) || Number.isNaN(to)) return;
    onChange(arrayMove(sections, from, to));
  };

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= sections.length) return;
    const next = [...sections];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  const update = (i: number, patch: Partial<SectionItem>) => {
    onChange(sections.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
  };
  const remove = (i: number) => onChange(sections.filter((_, idx) => idx !== i));
  const duplicate = (i: number) => onChange([...sections.slice(0, i + 1), { ...sections[i], id: undefined }, ...sections.slice(i + 1)]);
  const add = () => {
    onChange([...sections, { type: "rich-text", title: "New Section", content: {}, isVisible: true }]);
    setEditing(sections.length);
    setDraft({ type: "rich-text", title: "New Section", content: {}, isVisible: true });
  };

  return (
    <div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={sections.map((_, i) => `sec-${i}`)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {sections.map((s, i) => (
              <SortableRow key={`sec-${i}`} section={s} index={i}>
                <div className="flex flex-col">
                  <button onClick={() => move(i, -1)} disabled={i === 0} className="text-ink-soft hover:text-ink disabled:opacity-30" aria-label="Move up"><ArrowUp size={13} /></button>
                  <button onClick={() => move(i, 1)} disabled={i === sections.length - 1} className="text-ink-soft hover:text-ink disabled:opacity-30" aria-label="Move down"><ArrowDown size={13} /></button>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{i + 1}. {s.title || TYPE_LABELS[s.type] || s.type}</p>
                  <p className="text-[11px] text-ink-soft">{TYPE_LABELS[s.type] ?? s.type}{s.isVisible === false ? " · hidden" : ""}</p>
                </div>
                <Badge tone={s.isVisible === false ? "gray" : "green"}>{s.isVisible === false ? "Hidden" : "Visible"}</Badge>
                <button onClick={() => update(i, { isVisible: !(s.isVisible !== false) })} className="p-1.5 text-ink-soft hover:text-ink" title="Toggle visibility" aria-label="Toggle visibility">
                  {s.isVisible === false ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
                <button onClick={() => duplicate(i)} className="p-1.5 text-ink-soft hover:text-ink" title="Duplicate" aria-label="Duplicate"><Copy size={15} /></button>
                <button onClick={() => { setEditing(i); setDraft({ ...s, content: s.content ?? {} }); }} className="p-1.5 text-ink-soft hover:text-[#78364D]" title="Edit" aria-label="Edit"><Pencil size={15} /></button>
                <button onClick={() => remove(i)} className="p-1.5 text-ink-soft hover:text-red-600" title="Delete" aria-label="Delete"><Trash2 size={15} /></button>
              </SortableRow>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      <Button variant="outline" className="mt-3" onClick={add}><Plus size={14} /> Add Section</Button>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Edit Section" wide>
        {draft && editing !== null && (
          <SectionForm draft={draft} onChange={setDraft}
            onSave={() => { update(editing, draft); setEditing(null); }} />
        )}
      </Modal>
    </div>
  );
}

function cn2(...xs: (string | false | undefined)[]) { return xs.filter(Boolean).join(" "); }

export function SectionForm({ draft, onChange, onSave }: { draft: SectionItem; onChange: (d: SectionItem) => void; onSave: () => void }) {
  const c = (draft.content ?? {}) as Record<string, unknown>;
  const setC = (k: string, v: unknown) => onChange({ ...draft, content: { ...c, [k]: v } });
  const setCJson = (k: string, raw: string) => {
    try { setC(k, JSON.parse(raw)); } catch { /* keep raw */ setC(k, raw); }
  };

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Section Type">
          <Select value={draft.type} onChange={(e) => onChange({ ...draft, type: e.target.value })}>
            {SECTION_TYPES.map((t) => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
          </Select>
        </Field>
        <Field label="Spacing">
          <Select value={draft.spacing ?? "normal"} onChange={(e) => onChange({ ...draft, spacing: e.target.value })}>
            <option value="compact">Compact</option><option value="normal">Normal</option><option value="spacious">Spacious</option>
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title"><Input value={draft.title ?? ""} onChange={(e) => onChange({ ...draft, title: e.target.value })} /></Field>
        <Field label="Subtitle"><Input value={draft.subtitle ?? ""} onChange={(e) => onChange({ ...draft, subtitle: e.target.value })} /></Field>
      </div>
      <Field label="Background Color"><Input value={draft.bgColor ?? ""} onChange={(e) => onChange({ ...draft, bgColor: e.target.value })} placeholder="#FFF9F3 or leave blank" /></Field>

      {/* Type-specific fields */}
      {draft.type === "hero-slider" && (
        <Field label="Slides (JSON array: [{image, mobileImage, title, subtitle, link, cta}])">
          <Textarea rows={6} defaultValue={JSON.stringify(c.slides ?? [], null, 2)} onBlur={(e) => setCJson("slides", e.target.value)} />
        </Field>
      )}
      {["image-banner", "editorial-banner", "split", "video-banner"].includes(draft.type) && (
        <div className="space-y-3 rounded-lg border border-black/5 bg-black/[0.02] p-4">
          <ImageField label="Image" value={String(c.image ?? "")} onChange={(v) => setC("image", v)} folder="banners" />
          <ImageField label="Mobile Image" value={String(c.mobileImage ?? "")} onChange={(v) => setC("mobileImage", v)} folder="banners" />
          {draft.type === "video-banner" && <Field label="Video URL"><Input value={String(c.videoUrl ?? "")} onChange={(e) => setC("videoUrl", e.target.value)} /></Field>}
          {draft.type === "split" && (
            <Field label="Text (HTML)"><Textarea rows={3} value={String(c.text ?? "")} onChange={(e) => setC("text", e.target.value)} /></Field>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Link"><Input value={String(c.link ?? "")} onChange={(e) => setC("link", e.target.value)} /></Field>
            <Field label="Button Text"><Input value={String(c.cta ?? c.buttonText ?? "")} onChange={(e) => setC(draft.type === "split" ? "buttonText" : "cta", e.target.value)} /></Field>
          </div>
        </div>
      )}
      {["product-grid", "product-carousel"].includes(draft.type) && (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Source" hint="sale, new, trending, bestseller, or category/collection slug">
            <Input value={String(c.source ?? "")} onChange={(e) => setC("source", e.target.value)} placeholder="new / sale / trending" />
          </Field>
          <Field label="Count"><Input type="number" value={String(c.count ?? "8")} onChange={(e) => setC("count", Number(e.target.value))} /></Field>
          <Field label="Category Slug"><Input value={String(c.categorySlug ?? "")} onChange={(e) => setC("categorySlug", e.target.value)} /></Field>
          <Field label="Collection Slug"><Input value={String(c.collectionSlug ?? "")} onChange={(e) => setC("collectionSlug", e.target.value)} /></Field>
        </div>
      )}
      {draft.type === "category-grid" && (
        <div className="space-y-3">
          <Field label="Category Slugs (comma separated, empty = all active categories)">
            <Input value={Array.isArray(c.categorySlugs) ? (c.categorySlugs as string[]).join(",") : String(c.categorySlugs ?? "")}
              onChange={(e) => setC("categorySlugs", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
          </Field>
          <Field label="Layout">
            <Select value={String(c.layout ?? "carousel")} onChange={(e) => setC("layout", e.target.value)}>
              <option value="carousel">Circular Carousel (default)</option>
              <option value="bento">Editorial Bento Grid</option>
              <option value="grid">Classic Image Grid</option>
            </Select>
          </Field>
          {(c.layout ?? "carousel") === "carousel" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Desktop circle size (px)"><Input type="number" value={String(c.circleSize ?? 140)} onChange={(e) => setC("circleSize", Number(e.target.value))} /></Field>
              <Field label="Mobile circle size (px)"><Input type="number" value={String(c.mobileSize ?? 82)} onChange={(e) => setC("mobileSize", Number(e.target.value))} /></Field>
              <Field label="Spacing (px)"><Input type="number" value={String(c.gap ?? 22)} onChange={(e) => setC("gap", Number(e.target.value))} /></Field>
              <Field label="Auto-scroll speed"><Input type="number" value={String(c.speed ?? 30)} onChange={(e) => setC("speed", Number(e.target.value))} /></Field>
              <div className="col-span-2"><Checkbox checked={c.autoScroll === true} onChange={(e) => setC("autoScroll", e.target.checked)} label="Auto-scroll carousel (pauses on hover/touch)" /></div>
            </div>
          )}
        </div>
      )}
      {draft.type === "collection-grid" && (
        <Field label="Collection Slugs (comma separated, empty = all active)">
          <Input value={Array.isArray(c.collectionSlugs) ? (c.collectionSlugs as string[]).join(",") : String(c.collectionSlugs ?? "")}
            onChange={(e) => setC("collectionSlugs", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} />
        </Field>
      )}
      {["image-gallery", "lookbook"].includes(draft.type) && (
        <Field label="Images (JSON array of URLs or {url,alt} objects)">
          <Textarea rows={4} defaultValue={JSON.stringify(c.images ?? [], null, 2)} onBlur={(e) => setCJson("images", e.target.value)} />
        </Field>
      )}
      {draft.type === "faq" && (
        <Field label="FAQs (JSON array: [{q, a}])">
          <Textarea rows={6} defaultValue={JSON.stringify(c.faqs ?? [], null, 2)} onBlur={(e) => setCJson("faqs", e.target.value)} />
        </Field>
      )}
      {draft.type === "testimonials" && (
        <Field label="Testimonials (JSON array: [{name, text, rating}])">
          <Textarea rows={5} defaultValue={JSON.stringify(c.items ?? [], null, 2)} onBlur={(e) => setCJson("items", e.target.value)} />
        </Field>
      )}
      {draft.type === "trust-features" && (
        <Field label="Features (JSON array: [{icon, title, text}]) — icon: truck|shield|refresh|sparkles">
          <Textarea rows={5} defaultValue={JSON.stringify(c.items ?? [], null, 2)} onBlur={(e) => setCJson("items", e.target.value)} />
        </Field>
      )}
      {["rich-text", "html"].includes(draft.type) && (
        <Field label={draft.type === "html" ? "Raw HTML" : "Content (HTML)"}>
          <Textarea rows={8} value={String(c.html ?? "")} onChange={(e) => setC("html", e.target.value)} />
        </Field>
      )}
      {draft.type === "newsletter" && (
        <Field label="Heading override (optional)"><Input value={draft.title ?? ""} onChange={(e) => onChange({ ...draft, title: e.target.value })} /></Field>
      )}

      <div className="flex justify-end gap-2 border-t border-black/5 pt-4">
        <Button variant="outline" onClick={onSave}>Done</Button>
      </div>
    </div>
  );
}
