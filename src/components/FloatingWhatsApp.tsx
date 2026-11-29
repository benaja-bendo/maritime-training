/* eslint-disable no-irregular-whitespace */
import { Phone } from 'lucide-react';
import { SITE } from '@/config/site';

export default function FloatingWhatsApp() {
  // Use the site's phone number for a direct call link
  const phone = SITE.phone?.replace(/\s/g, '');
  const telLink = phone ? `tel:${phone}` : '#';

  return (
    <a
      href={telLink}
      className="fixed bottom-6 right-6 z-40 flex items-center justify-center w-14 h-14 rounded-full bg-[#c99a0c] text-white shadow-xl hover:bg-[#d8a915] hover:scale-105 active:scale-95 transition-all group"
      aria-label="Contact us by phone"
      title="Contact us by phone"
    >
      <Phone className="w-8 h-8 fill-current" />
      <span className="absolute right-16 bg-slate-900 text-white text-xs font-semibold px-3 py-1.5 rounded-lg whitespace-nowrap shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none hidden sm:block">
        +507 833‑6462
      </span>
    </a>
  );
}
