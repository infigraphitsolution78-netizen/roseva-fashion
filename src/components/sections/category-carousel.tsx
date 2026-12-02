"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CarouselCategory {
  id: string;
  name: string;
  slug: string;
  image: string | null;
}

export function CategoryCarousel({
  categories,
  circleSize = 140,
  mobileSize = 82,
  gap = 22,
  autoScroll = false,
  speed = 30, // px per second-ish via duration
}: {
  categories: CarouselCategory[];
  circleSize?: number;
  mobileSize?: number;
  gap?: number;
  autoScroll?: boolean;
  speed?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateArrows = () => {
    const el = ref.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    updateArrows();
    el.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    return () => { el.removeEventListener("scroll", updateArrows); window.removeEventListener("resize", updateArrows); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Optional slow auto-scroll; pauses on hover/focus/manual scroll/touch.
  useEffect(() => {
    if (!autoScroll || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let last = performance.now();
    let resumeTimer: ReturnType<typeof setTimeout>;
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const max = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= max - 2) el.scrollLeft = 0; // loop
      else el.scrollLeft += (speed * dt) / 10;
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const pause = () => { cancelAnimationFrame(raf); clearTimeout(resumeTimer); };
    const resume = () => { resumeTimer = setTimeout(() => { last = performance.now(); raf = requestAnimationFrame(step); }, 2200); };
    el.addEventListener("pointerdown", pause);
    el.addEventListener("wheel", pause, { passive: true });
    el.addEventListener("touchstart", pause, { passive: true });
    el.addEventListener("pointerenter", pause);
    el.addEventListener("pointerleave", resume);
    el.addEventListener("focusin", pause);
    el.addEventListener("focusout", resume);
    return () => {
      cancelAnimationFrame(raf); clearTimeout(resumeTimer);
      el.removeEventListener("pointerdown", pause);
      el.removeEventListener("wheel", pause);
      el.removeEventListener("touchstart", pause);
      el.removeEventListener("pointerenter", pause);
      el.removeEventListener("pointerleave", resume);
      el.removeEventListener("focusin", pause);
      el.removeEventListener("focusout", resume);
    };
  }, [autoScroll, paused, speed]);

  const scrollBy = (dir: -1 | 1) => {
    const el = ref.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-cat]");
    const w = card ? card.offsetWidth + gap : 160;
    el.scrollBy({ left: dir * w * 3, behavior: "smooth" });
  };

  if (!categories.length) return null;

  return (
    <div
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {/* Arrows — desktop only */}
      <button
        onClick={() => scrollBy(-1)}
        disabled={!canLeft}
        aria-label="Previous categories"
        className="absolute -left-3 top-[76px] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/90 text-ink shadow-sm backdrop-blur transition hover:border-primary hover:text-primary disabled:opacity-0 md:flex lg:-left-5"
        style={{ top: `calc(${mobileSize / 2}px + 14px)` }}
      >
        <ChevronLeft size={18} />
      </button>
      <button
        onClick={() => scrollBy(1)}
        disabled={!canRight}
        aria-label="Next categories"
        className="absolute -right-3 top-[76px] z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/10 bg-white/90 text-ink shadow-sm backdrop-blur transition hover:border-primary hover:text-primary disabled:opacity-0 md:flex lg:-right-5"
        style={{ top: `calc(${mobileSize / 2}px + 14px)` }}
      >
        <ChevronRight size={18} />
      </button>

      <div
        ref={ref}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto scroll-smooth pb-2"
        style={{ gap, paddingInline: "max(1rem, env(safe-area-inset-left))", paddingRight: "max(1rem, env(safe-area-inset-right))" }}
      >
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/category/${cat.slug}`}
            data-cat
            className="group flex w-[76px] shrink-0 snap-start flex-col items-center gap-2 sm:w-[140px]"
            style={{ ["--cs" as string]: `${circleSize}px`, ["--ms" as string]: `${mobileSize}px` }}
          >
            <span
              className="relative block rounded-full transition-all duration-300 group-hover:scale-[1.03] w-[var(--ms)] h-[var(--ms)] sm:w-[var(--cs)] sm:h-[var(--cs)]"
              style={{
                padding: "5px",
                background: "linear-gradient(135deg, rgba(232,180,195,0.55), rgba(214,185,140,0.35))",
              }}
            >
              <span className="relative block h-full w-full overflow-hidden rounded-full border border-primary/15 transition-colors duration-300 group-hover:border-primary/50">
                {cat.image ? (
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 640px) 82px, 140px"
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-gradient-to-br from-secondary/50 to-accent/40 font-heading text-sm text-primary">
                    {cat.name.charAt(0)}
                  </span>
                )}
              </span>
            </span>
            <span className="w-full px-0.5 text-center text-[11px] font-medium leading-tight text-ink/80 transition-colors group-hover:text-primary sm:text-[14px]">
              {cat.name}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
