import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { SITE } from '@/config/site';
import type { CertificateLinkView } from '@/lib/data';
import { readableOn } from '@/lib/portal-style';
import type { PortalStyle } from '@/lib/portal-style';

// Carte de vérification d'un certificat, partagée par la page publique et l'aperçu de l'admin.
// Le nom de l'école, le titre et le statut sont fixes ; seules les couleurs et la mise en forme
// viennent des réglages (/admin > Portail certificats).

export type CertificateCardState =
  | { kind: 'loading' }
  | { kind: 'found'; cert: CertificateLinkView }
  | { kind: 'missing' }
  | { kind: 'error' };

// « 2022-12-20 » -> « 20 December 2022 »
function formatIssueDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const month = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  return `${d} ${month} ${y}`;
}

const CARD_CLASS = {
  bordered: 'border-2',
  shadow: 'shadow-lg border',
  rounded: 'rounded-2xl shadow-lg border overflow-hidden',
} as const;

export default function CertificateCard({ state, style }: { state: CertificateCardState; style: PortalStyle }) {
  const headerText = readableOn(style.header_bg);
  const cardText = readableOn(style.card_bg);
  const muted = cardText === '#ffffff' ? 'rgba(255,255,255,0.7)' : '#64748b';
  const line = cardText === '#ffffff' ? 'rgba(255,255,255,0.15)' : '#e2e8f0';
  const centred = style.logo_position === 'center';

  const logo = (size: string) => (
    <span className={`${size} shrink-0 rounded-full bg-white flex items-center justify-center overflow-hidden`}>
      <LogoMark className="h-[78%]" />
    </span>
  );

  return (
    <div className="relative">
      {style.logo_position === 'watermark' && (
        <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.08]">
          <LogoMark className="h-72" />
        </div>
      )}
      <div
        className={`relative ${CARD_CLASS[style.card_style]}`}
        style={{ backgroundColor: style.card_bg, borderColor: line, color: cardText }}
      >
        <div
          className={`px-5 py-4 flex items-center gap-3 ${centred ? 'flex-col text-center' : ''}`}
          style={{ backgroundColor: style.header_bg, color: headerText }}
        >
          {style.logo_position !== 'watermark' && logo(centred ? 'w-16 h-16' : 'w-12 h-12')}
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.15em] opacity-80">Certificate verification</p>
            <h1 className="font-bold leading-tight text-[15px] sm:text-base">{SITE.name}</h1>
          </div>
        </div>

        {state.kind === 'loading' && (
          <div className="p-10 flex justify-center" style={{ color: muted }}>
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        )}

        {state.kind === 'found' && (
          <dl>
            <div className="px-5 py-4 flex items-center gap-2.5 border-b" style={{ borderColor: line }}>
              <CheckCircle2 className="w-6 h-6 shrink-0" style={{ color: style.accent }} />
              <span className="font-bold" style={{ color: style.accent }}>Valid certificate</span>
            </div>
            {[
              ['Participant’s name', state.cert.full_name],
              ['Passport / ID number', state.cert.id_masked || '—'],
              ['Certificate number', state.cert.certificate_number],
              ...(state.cert.course_name ? [['Course', state.cert.course_name]] : []),
              ['Date of issue', formatIssueDate(state.cert.issued_on)],
            ].map(([label, value]) => (
              <div key={label} className="px-5 py-4 border-b last:border-b-0" style={{ borderColor: line }}>
                <dt className="text-sm" style={{ color: muted }}>{label}</dt>
                <dd className="mt-1 text-lg font-bold break-words">{value}</dd>
              </div>
            ))}
          </dl>
        )}

        {(state.kind === 'missing' || state.kind === 'error') && (
          <div className="p-8 text-center">
            <XCircle className="w-10 h-10 mx-auto text-red-500" />
            <h2 className="mt-3 text-lg font-bold">
              {state.kind === 'missing' ? 'Certificate not found' : 'Verification unavailable'}
            </h2>
            <p className="mt-2 text-sm" style={{ color: muted }}>
              {state.kind === 'missing'
                ? `This link does not match any valid certificate issued by ${SITE.name}.`
                : 'Please try again in a few minutes.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
