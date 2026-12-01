"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Mail, Send, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

// ---------- Hero slider ----------
export interface Slide {
  image?: string | null;
  mobileImage?: string | null;
  title?: string | null;
  subtitle?: string | null;
  link?: string | null;
  linkText?: string | null;
}

export function HeroSlider({ slides }: { slides: Slide[] }) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchX = useRef<number | null>(null);

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const t = setInterval(() => setIdx((i) => (i + 1) % slides.length), 5500);
    return () => clearInterval(t);
  }, [paused, slides.length]);

  if (!slides.length) return null;
  const s = slides[idx];

  return (
    <div
      className="relative w-full overflow-hidden bg-ink"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        if (Math.abs(dx) > 40) setIdx((i) => (dx < 0 ? (i + 1) % slides.length : (i - 1 + slides.length) % slides.length));
        touchX.current = null;
      }}
    >
      <div className="relative aspect-[4/5] w-full sm:aspect-[16/10] lg:aspect-[21/9]">
        {s.mobileImage || s.image ? (
          <>
            {s.image && (
              <Image src={s.image} alt={s.title ?? ""} fill priority className="hidden object-cover sm:block" sizes="100vw" />
            )}
            {(s.mobileImage ?? s.image) && (
              <Image src={s.mobileImage ?? s.image!} alt={s.title ?? ""} fill priority className="object-cover sm:hidden" sizes="100vw" />
            )}
          </>
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary to-[#4A2C3A]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-black/10 to-transparent" />
        <div className="absolute inset-0 flex items-center">
          <div className="container-x">
            <div className="max-w-lg text-white">
              {s.title && (
                <h2 className="font-heading text-[clamp(1.6rem,5vw,3.2rem)] font-medium leading-[1.1] drop-shadow-sm">
                  {s.title}
                </h2>
              )}
              {s.subtitle && <p className="mt-3 text-sm tracking-wide text-white/85 md:text-base">{s.subtitle}</p>}
              {s.link && s.linkText && (
                <Link
                  href={s.link}
                  className="mt-6 inline-block rounded-[var(--radius-btn)] bg-white px-8 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-ink transition hover:bg-secondary"
                >
                  {s.linkText}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            onClick={() => setIdx((i) => (i - 1 + slides.length) % slides.length)}
            className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/40 md:flex"
            aria-label="Previous slide"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => setIdx((i) => (i + 1) % slides.length)}
            className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition hover:bg-white/40 md:flex"
            aria-label="Next slide"
          >
            <ChevronRight size={20} />
          </button>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-1.5">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => setIdx(i)}
                className={cn("h-1.5 rounded-full transition-all", i === idx ? "w-6 bg-white" : "w-1.5 bg-white/50")}
                aria-label={`Slide ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Horizontal product carousel ----------
export function ProductCarousel({ children, compact = false }: { children: React.ReactNode; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };
  return (
    <div className="relative">
      <div ref={ref} className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 md:gap-5 md:px-0">
        {children}
      </div>
      <button
        onClick={() => scroll(-1)}
        className="absolute -left-3 top-1/3 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-md transition hover:bg-primary hover:text-white lg:flex"
        aria-label="Scroll left"
      >
        <ChevronLeft size={20} />
      </button>
      <button
        onClick={() => scroll(1)}
        className="absolute -right-3 top-1/3 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-md transition hover:bg-primary hover:text-white lg:flex"
        aria-label="Scroll right"
      >
        <ChevronRight size={20} />
      </button>
    </div>
  );
}

// ---------- Newsletter ----------
export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setState("loading");
    try {
      const r = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  };
  if (state === "done") {
    return (
      <div className="flex items-center justify-center gap-2 py-4 text-sm text-white">
        <CheckCircle2 size={18} /> You&rsquo;re subscribed — welcome to the ROSÉVA family.
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="mx-auto flex max-w-md items-center gap-2">
      <div className="relative flex-1">
        <Mail size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft" />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          className="h-12 w-full rounded-[var(--radius-btn)] border border-black/10 bg-white pl-9 pr-3 text-sm outline-none focus:border-primary"
        />
      </div>
      <button type="submit" disabled={state === "loading"} className="flex h-12 items-center gap-2 rounded-[var(--radius-btn)] bg-primary px-6 text-xs font-semibold uppercase tracking-widest text-white transition hover:opacity-90 disabled:opacity-60">
        <Send size={13} /> {state === "loading" ? "…" : "Join"}
      </button>
    </form>
  );
}

// ---------- Contact form ----------
export function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      setState(r.ok ? "done" : "error");
    } catch { setState("error"); }
  };
  if (state === "done") {
    return (
      <div className="rounded-xl border border-green-200 bg-green-50 p-8 text-center">
        <CheckCircle2 className="mx-auto text-green-600" size={32} />
        <p className="mt-3 font-heading text-lg text-ink">Thank you! We&rsquo;ll get back to you soon.</p>
      </div>
    );
  }
  const input = "h-12 w-full rounded-[var(--radius-btn)] border border-black/10 bg-white px-4 text-[15px] outline-none focus:border-primary";
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <input required placeholder="Full Name" value={form.name} onChange={set("name")} className={input} />
        <input type="email" placeholder="Email" value={form.email} onChange={set("email")} className={input} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <input placeholder="Phone" value={form.phone} onChange={set("phone")} className={input} />
        <input placeholder="Subject" value={form.subject} onChange={set("subject")} className={input} />
      </div>
      <textarea required rows={5} placeholder="Your message…" value={form.message} onChange={set("message")} className={cn(input, "h-auto py-3")} />
      <button type="submit" disabled={state === "loading"} className="h-12 w-full rounded-[var(--radius-btn)] bg-primary text-xs font-semibold uppercase tracking-widest text-white transition hover:opacity-90 disabled:opacity-60 sm:w-auto sm:px-10">
        {state === "loading" ? "Sending…" : "Send Message"}
      </button>
      {state === "error" && <p className="text-sm text-red-600">Something went wrong. Please try again.</p>}
    </form>
  );
}

// ---------- FAQ accordion ----------
export function FaqAccordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="mx-auto max-w-3xl divide-y divide-black/8 rounded-xl border border-black/5 bg-white">
      {items.map((f, i) => (
        <div key={i}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
          >
            <span className="text-sm font-medium text-ink">{f.q}</span>
            <span className={cn("text-xl leading-none text-primary transition-transform", open === i && "rotate-45")}>+</span>
          </button>
          {open === i && <p className="px-5 pb-4 text-sm leading-relaxed text-ink-soft">{f.a}</p>}
        </div>
      ))}
    </div>
  );
}

// ---------- Size guide table ----------
export function SizeGuideTable({ guides }: { guides: { name: string; rows: Record<string, string>[] }[] }) {
  const [active, setActive] = useState(0);
  const g = guides[active];
  if (!g) return null;
  const cols = Object.keys(g.rows[0] ?? {}).filter((k) => k !== "size");
  return (
    <div>
      {guides.length > 1 && (
        <div className="mb-4 flex gap-2">
          {guides.map((gg, i) => (
            <button
              key={gg.name}
              onClick={() => setActive(i)}
              className={cn("rounded-full border px-4 py-1.5 text-xs font-medium transition", i === active ? "border-primary bg-primary text-white" : "border-black/15 text-ink hover:border-primary")}
            >
              {gg.name}
            </button>
          ))}
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-black/5 bg-white">
        <table className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="border-b border-black/5 bg-bg">
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-soft">Size</th>
              {cols.map((c) => (
                <th key={c} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-ink-soft">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {g.rows.map((r) => (
              <tr key={r.size} className="border-b border-black/5 last:border-0">
                <td className="px-4 py-3 font-medium text-ink">{r.size}</td>
                {cols.map((c) => <td key={c} className="px-4 py-3 text-ink-soft">{r[c]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-ink-soft">Measurements are in inches. If you&rsquo;re between sizes, we recommend sizing up for a comfortable fit.</p>
    </div>
  );
}

// ---------- Review form ----------
export function ReviewForm({ productId, onDone }: { productId: string; onDone?: () => void }) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    try {
      const r = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, customerName: name, rating, title, comment }),
      });
      setState(r.ok ? "done" : "error");
      if (r.ok) onDone?.();
    } catch { setState("error"); }
  };
  if (state === "done") {
    return <p className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">Thank you! Your review is pending moderation and will appear shortly.</p>;
  }
  const input = "h-11 w-full rounded-[var(--radius-btn)] border border-black/10 bg-white px-3 text-sm outline-none focus:border-primary";
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="text-sm text-ink-soft">Rating:</span>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => setRating(n)} className={cn("text-2xl", n <= rating ? "text-accent" : "text-black/15")} aria-label={`${n} stars`}>
            ★
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <input required placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} className={input} />
        <input placeholder="Review title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} className={input} />
      </div>
      <textarea required rows={4} placeholder="Share your experience…" value={comment} onChange={(e) => setComment(e.target.value)} className={cn(input, "h-auto py-2.5")} />
      <button type="submit" disabled={state === "loading"} className="h-11 rounded-[var(--radius-btn)] bg-primary px-8 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90 disabled:opacity-60">
        {state === "loading" ? "Submitting…" : "Submit Review"}
      </button>
      {state === "error" && <p className="text-sm text-red-600">Failed to submit. Please try again.</p>}
    </form>
  );
}
