"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Minus } from "lucide-react";
import { NewsletterForm } from "@/components/sections/client-bits";

export interface FooterLink { label: string; url: string }
export interface FooterSection { title: string; links: FooterLink[] }

export function FooterAccordion({
  sections,
  contact,
}: {
  sections: FooterSection[];
  contact: { email?: string; phone?: string; address?: string; whatsapp?: string };
}) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="divide-y divide-white/10">
      {sections.map((s, i) => (
        <div key={s.title}>
          <button
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
            className="flex w-full items-center justify-between py-3 text-left"
          >
            <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white">{s.title}</span>
            {open === i ? <Minus size={15} className="text-[#C9A0AC]" /> : <Plus size={15} className="text-[#C9A0AC]" />}
          </button>
          {open === i && (
            <ul className="space-y-2.5 pb-4 pl-1">
              {s.links.map((l) => (
                <li key={l.url + l.label}>
                  <Link href={l.url} className="text-[12.5px] text-[#C9A0AC] transition hover:text-white">{l.label}</Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
      {/* Contact */}
      <div>
        <button
          onClick={() => setOpen(open === sections.length ? null : sections.length)}
          aria-expanded={open === sections.length}
          className="flex w-full items-center justify-between py-3 text-left"
        >
          <span className="text-[13px] font-semibold uppercase tracking-[0.14em] text-white">Contact Us</span>
          {open === sections.length ? <Minus size={15} className="text-[#C9A0AC]" /> : <Plus size={15} className="text-[#C9A0AC]" />}
        </button>
        {open === sections.length && (
          <div className="space-y-1.5 pb-4 pl-1 text-[12.5px] text-[#C9A0AC]">
            {contact.email && <p>{contact.email}</p>}
            {contact.phone && <p>{contact.phone}</p>}
            {contact.address && <p>{contact.address}</p>}
            {contact.whatsapp && (
              <a href={`https://wa.me/${contact.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer"
                className="mt-2 inline-block rounded-[var(--radius-btn)] border border-[#C9A0AC]/40 px-4 py-2 text-[11px] font-medium uppercase tracking-widest text-white">
                WhatsApp Us
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function MobileNewsletter() {
  return (
    <div className="px-5 py-6 text-center">
      <p className="font-heading text-lg text-white">The ROSÉVA Edit</p>
      <p className="mt-1 text-[12px] text-[#C9A0AC]">New drops, styling tips and member-only offers.</p>
      <div className="mt-4"><NewsletterForm /></div>
    </div>
  );
}
