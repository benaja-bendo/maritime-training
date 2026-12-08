import { SITE } from '@/config/site';

export default function FloatingWhatsApp() {
  const waDigits = SITE.whatsapp?.replace(/\D/g, '');
  const phone = SITE.phone?.replace(/\s/g, '');
  const href = waDigits ? `https://wa.me/${waDigits}` : phone ? `tel:${phone}` : '#';

  return (
    <a
      href={href}
      target={waDigits ? '_blank' : undefined}
      rel={waDigits ? 'noreferrer' : undefined}
      className="fixed bottom-5 right-5 z-40 flex items-center justify-center w-14 h-14 rounded-full bg-[#25D366] text-white shadow-lg hover:bg-[#20bd5a] hover:scale-105 active:scale-95 transition-all"
      aria-label="Contact us on WhatsApp"
      title={SITE.phone || 'Contact us'}
    >
      <svg viewBox="0 0 32 32" className="w-8 h-8 fill-current" aria-hidden="true">
        <path d="M16 3C8.82 3 3 8.82 3 16c0 2.3.6 4.53 1.74 6.5L3 29l6.68-1.7A12.94 12.94 0 0 0 16 29c7.18 0 13-5.82 13-13S23.18 3 16 3zm6.6 18.2c-.28.78-1.62 1.5-2.26 1.6-.58.08-1.32.12-2.12-.14-.5-.16-1.14-.38-1.96-.74-3.44-1.48-5.68-4.96-5.85-5.18-.17-.22-1.4-1.86-1.4-3.54s.88-2.5 1.2-2.85c.32-.34.7-.42.93-.42h.67c.21 0 .5-.08.78.6.28.7.98 2.4 1.06 2.57.09.18.14.38.03.6-.11.23-.17.37-.34.57-.17.2-.36.44-.51.59-.17.17-.35.36-.15.7.2.34.89 1.46 1.91 2.37 1.31 1.17 2.42 1.53 2.76 1.7.34.17.54.14.74-.08.2-.23.85-1 1.08-1.34.22-.34.45-.28.76-.17.31.11 1.98.93 2.32 1.1.34.17.57.25.65.4.09.14.09.84-.19 1.62z" />
      </svg>
    </a>
  );
}
