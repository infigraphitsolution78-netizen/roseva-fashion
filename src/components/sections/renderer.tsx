import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { loadSite } from "@/lib/settings";
import { toCardData } from "@/lib/storefront-types";
import { productsForSection, categoriesForSection, collectionsForSection, bannersForSection } from "@/lib/sections-data";
import { ProductCard } from "@/components/storefront/product-card";
import { cn } from "@/lib/utils";
import {
  HeroSlider, ProductCarousel, NewsletterForm, ContactForm,
  FaqAccordion, SizeGuideTable,
} from "./client-bits";
import { CategoryCarousel } from "./category-carousel";

export interface SectionData {
  id: string;
  type: string;
  title: string | null;
  subtitle: string | null;
  content: unknown;
  bgColor: string | null;
  spacing: string | null;
  isVisible: boolean;
  sortOrder: number;
}

function SectionShell({
  section, children, wide = false,
}: { section: SectionData; children: React.ReactNode; wide?: boolean }) {
  const spacing = section.spacing === "compact" ? "py-6 md:py-8" : section.spacing === "spacious" ? "py-14 md:py-20" : "py-10 md:py-14";
  return (
    <section className={cn(spacing)} style={section.bgColor ? { backgroundColor: section.bgColor } : undefined}>
      <div className={cn(wide ? "w-full" : "container-x")}>
        {(section.title || section.subtitle) && (
          <div className="mb-8 text-center md:mb-10">
            {section.subtitle && (
              <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.25em] text-primary">{section.subtitle}</p>
            )}
            {section.title && (
              <h2 className="font-heading text-2xl font-medium text-ink md:text-3xl">{section.title}</h2>
            )}
          </div>
        )}
        {children}
      </div>
    </section>
  );
}

export async function SectionRenderer({ section }: { section: SectionData }) {
  if (!section.isVisible) return null;
  const c = (section.content ?? {}) as Record<string, unknown>;

  switch (section.type) {
    case "hero-slider": {
      const banners = await bannersForSection("home-hero");
      const slides = banners.map((b) => ({
        image: b.image, mobileImage: b.mobileImage,
        title: b.title, subtitle: b.subtitle, link: b.link, linkText: b.linkText,
      }));
      // Allow manual slides via content.slides to override
      const manual = Array.isArray(c.slides) ? (c.slides as { image?: string; mobileImage?: string; title?: string; subtitle?: string; link?: string; linkText?: string }[]) : null;
      return (
        <section>
          <HeroSlider slides={manual?.length ? manual : slides} />
        </section>
      );
    }

    case "image-banner": {
      const img = (c.image as string) ?? null;
      const mob = (c.mobileImage as string) ?? img;
      return (
        <section className="container-x py-4">
          <Link href={(c.link as string) ?? "#"} className="group relative block aspect-[16/9] overflow-hidden rounded-[var(--radius-card)] md:aspect-[21/7]">
            {img && (
              <>
                <Image src={img} alt={section.title ?? ""} fill className="hidden object-cover transition duration-700 group-hover:scale-105 sm:block" sizes="100vw" />
                {mob && <Image src={mob} alt={section.title ?? ""} fill className="object-cover transition duration-700 group-hover:scale-105 sm:hidden" sizes="100vw" />}
              </>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/45 to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="container-x text-white">
                {section.title && <h2 className="font-heading text-3xl font-medium md:text-4xl">{section.title}</h2>}
                {section.subtitle && <p className="mt-2 max-w-md text-sm text-white/85">{section.subtitle}</p>}
                {typeof c.cta === "string" && c.cta && <span className="mt-4 inline-block rounded-[var(--radius-btn)] bg-white px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-ink">{c.cta}</span>}
              </div>
            </div>
          </Link>
        </section>
      );
    }

    case "split": {
      const img = c.image as string | undefined;
      const side = c.imageSide === "right" ? "md:order-2" : "";
      return (
        <section className="container-x py-10 md:py-16">
          <div className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
            <div className={cn("relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)]", side)}>
              {img && <Image src={img} alt={section.title ?? ""} fill className="object-cover" sizes="(max-width:768px) 100vw, 50vw" />}
            </div>
            <div>
              {section.subtitle && <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.25em] text-primary">{section.subtitle}</p>}
              {section.title && <h2 className="font-heading text-3xl font-medium text-ink md:text-4xl">{section.title}</h2>}
              {typeof c.text === "string" && c.text && <div className="mt-4 text-[15px] leading-relaxed text-ink-soft" dangerouslySetInnerHTML={{ __html: c.text }} />}
              {typeof c.buttonText === "string" && c.buttonText && typeof c.buttonLink === "string" && c.buttonLink && (
                <Link href={c.buttonLink} className="mt-6 inline-block rounded-[var(--radius-btn)] bg-primary px-8 py-3 text-xs font-semibold uppercase tracking-widest text-white hover:opacity-90">
                  {c.buttonText}
                </Link>
              )}
            </div>
          </div>
        </section>
      );
    }

    case "product-grid":
    case "product-carousel": {
      const products = await productsForSection(section.content);
      const cards = products.map((p, i) => (
        <ProductCard key={p.id} product={toCardData(p)} priority={i < 4} />
      ));
      const isCarousel = section.type === "product-carousel";
      return (
        <SectionShell section={section}>
          {isCarousel ? (
            <div className="-mx-4 md:mx-0">
              <ProductCarousel>
                {products.map((p, i) => (
                  <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[30%] lg:w-[23%]">
                    <ProductCard product={toCardData(p)} priority={i < 4} />
                  </div>
                ))}
              </ProductCarousel>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
              {cards}
            </div>
          )}
          {c.seeAllLink !== false && (
            <div className="mt-8 text-center">
              <Link
                href={(c.seeAllLink as string) ?? "/shop"}
                className="inline-block border border-primary px-8 py-3 text-xs font-semibold uppercase tracking-widest text-primary transition hover:bg-primary hover:text-white"
              >
                View All
              </Link>
            </div>
          )}
        </SectionShell>
      );
    }

    case "category-grid": {
      const cats = await categoriesForSection(section.content);
      const layout = typeof c.layout === "string" ? c.layout : "carousel";

      // Default: premium circular carousel
      if (layout !== "grid" && layout !== "bento") {
        return (
          <SectionShell section={section} wide>
            <CategoryCarousel
              categories={cats.map((cat) => ({ id: cat.id, name: cat.name, slug: cat.slug, image: cat.image }))}
              circleSize={typeof c.circleSize === "number" ? c.circleSize : 140}
              mobileSize={typeof c.mobileSize === "number" ? c.mobileSize : 82}
              gap={typeof c.gap === "number" ? c.gap : 22}
              autoScroll={c.autoScroll === true}
              speed={typeof c.speed === "number" ? c.speed : 30}
            />
          </SectionShell>
        );
      }

      // Legacy tile layouts (content.layout === "grid" | "bento")
      const showChildren = c.showChildren !== false;
      const tile = (cat: (typeof cats)[number], large = false) => (
        <Link
          key={cat.id}
          href={`/category/${cat.slug}`}
          className={cn(
            "group relative block overflow-hidden",
            large ? "h-full aspect-[4/5] sm:aspect-auto" : "aspect-[3/4]"
          )}
        >
          {cat.image ? (
            <Image
              src={cat.image}
              alt={cat.name}
              fill
              className="object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.06]"
              sizes={large ? "(max-width:640px) 100vw, 50vw" : "(max-width:640px) 50vw, 25vw"}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-secondary/60 to-accent/40">
              <span className="px-4 text-center font-heading text-primary">{cat.name}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/[0.08] to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-3 text-white md:p-5">
            <p className={cn("font-heading font-medium", large ? "text-lg md:text-2xl" : "text-sm md:text-lg")}>{cat.name}</p>
            {showChildren && cat.children.length > 0 && (
              <p className={cn("text-white/75", large ? "mt-1 text-[11px] md:text-xs" : "mt-0.5 hidden text-[10px] md:block")}>
                {cat.children.slice(0, 3).map((ch) => ch.name).join(" · ")}
              </p>
            )}
            <span className={cn("mt-1 inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.18em] text-white/90 transition-all duration-300 group-hover:gap-2", large && "md:text-[11px]")}>
              Shop Now <span aria-hidden>→</span>
            </span>
          </div>
        </Link>
      );

      if (layout === "grid") {
        return (
          <SectionShell section={section}>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {cats.map((cat) => tile(cat))}
            </div>
          </SectionShell>
        );
      }

      // bento
      const [first, second, ...rest] = cats;
      return (
        <SectionShell section={section}>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-4">
            {first && <div className="col-span-2 row-span-2 aspect-[4/5] sm:aspect-auto sm:h-full">{tile(first, true)}</div>}
            {second && <div className="hidden aspect-[4/5] sm:col-span-2 sm:row-span-2 sm:aspect-auto sm:block sm:h-full">{tile(second, true)}</div>}
            {rest.map((cat) => (
              <div key={cat.id} className="col-span-1">{tile(cat)}</div>
            ))}
            {second && <div className="col-span-2 sm:hidden">{tile(second)}</div>}
          </div>
        </SectionShell>
      );
    }

    case "collection-grid": {
      const colls = await collectionsForSection(section.content);
      return (
        <SectionShell section={section}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {colls.map((col) => (
              <Link key={col.id} href={`/collection/${col.slug}`} className="group relative aspect-[3/4] overflow-hidden rounded-[var(--radius-card)]">
                {col.image ? (
                  <Image src={col.image} alt={col.name} fill className="object-cover transition duration-700 group-hover:scale-105" sizes="(max-width:640px) 50vw, 25vw" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-primary/80 to-[#4A2C3A] p-4 text-center font-heading text-lg text-white">{col.name}</div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                <p className="absolute bottom-0 left-0 right-0 p-3 font-heading text-base text-white md:p-4 md:text-lg">{col.name}</p>
              </Link>
            ))}
          </div>
        </SectionShell>
      );
    }

    case "editorial-banner": {
      const banners = await bannersForSection(typeof c.position === "string" ? c.position : "promotional");
      const b = banners[0];
      const img = b?.image ?? (c.image as string | undefined);
      const mob = b?.mobileImage ?? (c.mobileImage as string | undefined) ?? img;
      const title = b?.title ?? section.title;
      const subtitle = b?.subtitle ?? section.subtitle;
      const link = b?.link ?? (c.link as string | undefined) ?? "#";
      return (
        <section className="container-x py-4">
          <Link href={link} className="group relative block aspect-[16/10] overflow-hidden rounded-[var(--radius-card)] md:aspect-[21/8]">
            {img && (
              <>
                <Image src={img} alt={title ?? ""} fill className="hidden object-cover transition duration-700 group-hover:scale-105 sm:block" sizes="100vw" />
                {mob && <Image src={mob} alt={title ?? ""} fill className="object-cover transition duration-700 group-hover:scale-105 sm:hidden" sizes="100vw" />}
              </>
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-black/55 via-black/25 to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="container-x text-white">
                {section.subtitle && <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.25em] text-white/80">{section.subtitle}</p>}
                <h2 className="max-w-xl font-heading text-3xl font-medium md:text-4xl">{title}</h2>
                {subtitle && <p className="mt-2 max-w-md text-sm text-white/85">{subtitle}</p>}
                <span className="mt-5 inline-block border border-white/70 px-7 py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition group-hover:bg-white group-hover:text-ink">
                  {b?.linkText ?? "Shop Now"}
                </span>
              </div>
            </div>
          </Link>
        </section>
      );
    }

    case "image-gallery": {
      const instagram = c.instagram === true;
      const images: { url: string; alt?: string }[] = instagram
        ? Array.from({ length: 8 }, (_, i) => ({ url: `/demo/product-${String(((i * 9) % 56) + 1).padStart(2, "0")}.svg`, alt: "Style inspiration" }))
        : ((c.images as { url: string; alt?: string }[]) ?? []);
      return (
        <SectionShell section={section}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {images.slice(0, 8).map((im, i) => (
              <Link key={i} href="/lookbook" className="group relative aspect-square overflow-hidden rounded-[var(--radius-card)]">
                <Image src={im.url} alt={im.alt ?? ""} fill className="object-cover transition duration-700 group-hover:scale-105" sizes="(max-width:640px) 50vw, 25vw" />
              </Link>
            ))}
          </div>
        </SectionShell>
      );
    }

    case "video-banner": {
      const video = c.videoUrl as string | undefined;
      const poster = (c.poster as string) ?? (c.image as string) ?? undefined;
      return (
        <section className="container-x py-4">
          <div className="relative aspect-video overflow-hidden rounded-[var(--radius-card)]">
            {video ? (
              <video src={video} poster={poster} autoPlay muted loop playsInline className="h-full w-full object-cover" />
            ) : poster ? (
              <Image src={poster} alt={section.title ?? ""} fill className="object-cover" sizes="100vw" />
            ) : null}
            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
              <div className="text-center text-white">
                <h2 className="font-heading text-3xl md:text-4xl">{section.title}</h2>
                {section.subtitle && <p className="mt-2 text-sm text-white/85">{section.subtitle}</p>}
              </div>
            </div>
          </div>
        </section>
      );
    }

    case "rich-text": {
      return (
        <SectionShell section={section}>
          <div className="prose prose-sm mx-auto max-w-3xl text-ink-soft" dangerouslySetInnerHTML={{ __html: (c.html as string) ?? "" }} />
          <style>{`.prose h2{font-family:var(--font-heading);color:var(--color-ink);font-size:1.5rem;margin:1.5em 0 .5em}.prose h3{font-family:var(--font-heading);color:var(--color-ink);margin:1.2em 0 .4em}.prose p{margin:.8em 0;line-height:1.7}`}</style>
        </SectionShell>
      );
    }

    case "testimonials": {
      const items = (c.items as { name: string; text: string; rating?: number }[]) ?? [
        { name: "Priya S.", rating: 5, text: "The quality is exceptional — fabric feels premium and the fit is perfect. ROSÉVA is my new go-to." },
        { name: "Ananya R.", rating: 5, text: "Ordered the festive kurta set for a wedding. Compliments everywhere! Shipping was quick too." },
        { name: "Kavya M.", rating: 4, text: "Beautiful designs at honest prices. The co-ord set I bought is now my favourite outfit." },
        { name: "Ritu K.", rating: 5, text: "Customer service is wonderful. Easy returns and the WhatsApp updates are so convenient." },
      ];
      return (
        <SectionShell section={section}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((t, i) => (
              <figure key={i} className="rounded-[var(--radius-card)] border border-black/5 bg-white p-5">
                <div className="text-accent">{"★".repeat(t.rating ?? 5)}</div>
                <blockquote className="mt-2 text-sm leading-relaxed text-ink-soft">“{t.text}”</blockquote>
                <figcaption className="mt-3 text-xs font-semibold uppercase tracking-widest text-primary">{t.name}</figcaption>
              </figure>
            ))}
          </div>
        </SectionShell>
      );
    }

    case "trust-features": {
      const items = (c.items as { icon?: string; title: string; text: string }[]) ?? [
        { title: "Free Shipping", text: "On orders above ₹999" },
        { title: "Easy Returns", text: "7-day hassle-free returns" },
        { title: "Secure Payments", text: "COD & online options" },
        { title: "Quality Promise", text: "Premium fabrics, honest prices" },
      ];
      const icons = ["🚚", "↩️", "🔒", "✨"];
      return (
        <section className="border-y border-black/5 bg-surface py-8 md:py-10">
          <div className="container-x grid grid-cols-2 gap-4 md:grid-cols-4">
            {items.map((t, i) => (
              <div key={i} className="flex flex-col items-center gap-2 text-center">
                <span className="text-2xl">{t.icon ?? icons[i % icons.length]}</span>
                <p className="text-sm font-semibold text-ink">{t.title}</p>
                <p className="text-xs text-ink-soft">{t.text}</p>
              </div>
            ))}
          </div>
        </section>
      );
    }

    case "newsletter": {
      return (
        <section className="bg-primary py-14 md:py-16">
          <div className="container-x text-center">
            <h2 className="font-heading text-3xl font-medium text-white">{section.title ?? "Join the ROSÉVA World"}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-white/80">
              {section.subtitle ?? "Subscribe for early access to new collections, exclusive offers and style inspiration."}
            </p>
            <div className="mt-7">
              <NewsletterForm />
            </div>
          </div>
        </section>
      );
    }

    case "faq": {
      const faqs = (c.faqs as { q: string; a: string }[]) ?? [
        { q: "How long does delivery take?", a: "Orders are dispatched within 24–48 hours. Delivery typically takes 4–7 business days depending on your location." },
        { q: "Do you offer cash on delivery?", a: "Yes, COD is available across India on all orders." },
        { q: "What is your return policy?", a: "We offer easy 7-day returns on unused items with tags intact. Initiate a return from your order or contact us." },
        { q: "How do I track my order?", a: "Visit Track Order and enter your order number and registered phone number." },
      ];
      return (
        <SectionShell section={section}>
          <FaqAccordion items={faqs} />
        </SectionShell>
      );
    }

    case "lookbook": {
      const images = Array.from({ length: 6 }, (_, i) => `/demo/product-${String(((i * 13 + 3) % 56) + 1).padStart(2, "0")}.svg`);
      return (
        <SectionShell section={section}>
          <div className="columns-2 gap-3 space-y-3 md:columns-3">
            {images.map((src, i) => (
              <Link key={i} href="/shop" className="group relative block break-inside-avoid overflow-hidden rounded-[var(--radius-card)]">
                <Image src={src} alt="Lookbook" fill className="object-cover transition duration-700 group-hover:scale-105" sizes="(max-width:768px) 50vw, 33vw" />
              </Link>
            ))}
          </div>
        </SectionShell>
      );
    }

    case "size-guide": {
      const guides = await prisma.sizeGuide.findMany({
        where: { isActive: true },
        orderBy: [{ isDefault: "desc" }, { name: "asc" }],
        take: 3,
      });
      return (
        <SectionShell section={section}>
          <SizeGuideTable guides={guides.map((g) => ({ name: g.name, rows: g.rows as Record<string, string>[] }))} />
        </SectionShell>
      );
    }

    case "contact-form": {
      return (
        <section className="container-x py-10">
          <ContactForm />
        </section>
      );
    }

    case "html": {
      return <div className="container-x py-8" dangerouslySetInnerHTML={{ __html: (c.html as string) ?? "" }} />;
    }

    default:
      return null;
  }
}
