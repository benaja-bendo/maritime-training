import { Check, CheckCircle2, Loader2, XCircle } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { SITE } from '@/config/site';
import type { CertificateLinkView } from '@/lib/data';
import { readableOn, withOpacity } from '@/lib/portal-style';
import type { PortalStyle } from '@/lib/portal-style';

// Carte de vérification d'un certificat, partagée par la page publique et l'aperçu de l'admin.
// Les couleurs, le style et le logo viennent des réglages (/admin > Portail certificats).
// Fixe et non modifiable : le titre, le statut et la ligne « Issued by <école> » qui identifie
// l'émetteur du certificat.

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

const LABEL_SIZE = { sm: 'text-xs', md: 'text-sm', lg: 'text-base' } as const;
const VALUE_SIZE = { sm: 'text-base', md: 'text-lg', lg: 'text-xl' } as const;

const CARD_CLASS = {
  bordered: 'border-2',
  shadow: 'shadow-lg border',
  rounded: 'rounded-2xl shadow-lg border overflow-hidden',
  plain: '',
  lines: 'border',
} as const;

const TEXT_SHADOW = '0 1px 3px rgba(0,0,0,0.55)';

export default function CertificateCard({
  state,
  style,
  part = 'all',
}: {
  state: CertificateCardState;
  style: PortalStyle;
  /** 'header' : bandeau du titre seul ; 'body' : tableau seul (avec la ligne « Issued by ») ; 'all' : les deux. */
  part?: 'all' | 'header' | 'body';
}) {
  const forced = style.text_color === 'dark' ? '#1e293b' : style.text_color === 'light' ? '#ffffff' : null;
  const headerText = forced ?? readableOn(style.header_bg);
  const cardText = forced ?? readableOn(style.card_bg);
  const muted = cardText === '#ffffff' ? 'rgba(255,255,255,0.7)' : '#64748b';
  // Style « Tableau à lignes » : bordures fines grises, lignes compactes, sans bandeau de titre.
  const lines = style.card_style === 'lines';
  const line = lines
    ? cardText === '#ffffff' ? 'rgba(255,255,255,0.45)' : '#9ca3af'
    : cardText === '#ffffff' ? 'rgba(255,255,255,0.15)' : '#e2e8f0';
  const pad = lines ? 'px-3 py-2' : 'px-5 py-4';
  const centred = style.logo_position === 'center';
  const inHeader = style.logo_position === 'top' || centred;

  const header = (
    <div
      className={`px-5 py-4 flex items-center gap-3 ${centred ? 'flex-col text-center' : ''}`}
      style={{
        backgroundColor: withOpacity(style.header_bg, style.header_opacity),
        color: headerText,
        textShadow: style.text_shadow ? TEXT_SHADOW : undefined,
      }}
    >
      {inHeader && (
        <span className={`${centred ? 'w-16 h-16' : 'w-12 h-12'} shrink-0 rounded-full bg-white flex items-center justify-center overflow-hidden`}>
          <LogoMark className="h-[78%]" />
        </span>
      )}
      <h1 className="font-bold leading-tight text-base sm:text-lg">{style.title}</h1>
    </div>
  );

  if (part === 'header') {
    return <div className={CARD_CLASS[style.card_style]} style={{ borderColor: line }}>{header}</div>;
  }

  return (
    <div className="relative">
      {style.logo_position === 'watermark' && (
        <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-[0.08]">
          <LogoMark className="h-72" />
        </div>
      )}
      <div
        className={`relative ${CARD_CLASS[style.card_style]}`}
        style={{
          backgroundColor: withOpacity(style.card_bg, style.card_opacity),
          borderColor: line,
          color: cardText,
          textShadow: style.text_shadow ? TEXT_SHADOW : undefined,
        }}
      >
        {part === 'all' && !lines && header}

        {state.kind === 'loading' && (
          <div className="p-10 flex justify-center" style={{ color: muted }}>
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        )}

        {state.kind === 'found' && (
          <dl className={style.text_align === 'center' ? 'text-center' : ''}>
            <div
              className={`${pad} flex items-center gap-2.5 border-b ${style.text_align === 'center' ? 'justify-center' : ''}`}
              style={{ borderColor: line }}
            >
              {lines ? (
                <Check className="w-5 h-5 shrink-0" strokeWidth={3} style={{ color: style.accent }} />
              ) : (
                <CheckCircle2 className="w-6 h-6 shrink-0" style={{ color: style.accent }} />
              )}
              <span className="font-bold" style={{ color: lines ? undefined : style.accent }}>{style.status_text}</span>
            </div>
            {style.row_order
              .filter((k) => !(style.hidden_rows as string[]).includes(k))
              .map((k) => {
                // Les valeurs viennent toujours du certificat enregistré.
                const value = {
                  name: state.cert.full_name,
                  id: state.cert.id_masked || '—',
                  number: state.cert.certificate_number,
                  course: state.cert.course_name,
                  date: formatIssueDate(state.cert.issued_on),
                }[k];
                if (!value) return null;
                const label = {
                  name: style.label_name,
                  id: style.label_id,
                  number: style.label_number,
                  course: style.label_course,
                  date: style.label_date,
                }[k];
                return (
                  <div key={k} className={`${pad} border-b ${lines ? 'last:border-b-0' : ''}`} style={{ borderColor: line }}>
                    <dt className={LABEL_SIZE[style.font_size]} style={{ color: muted }}>{label}</dt>
                    <dd className={`${lines ? 'mt-0.5' : 'mt-1'} font-bold break-words ${VALUE_SIZE[style.font_size]}`}>{value}</dd>
                    {/* BST : les formations du groupe, sous un seul numéro. */}
                    {k === 'course' && state.cert.courses.length > 0 && (
                      <ul className={`mt-1.5 space-y-0.5 ${LABEL_SIZE[style.font_size]} ${style.text_align === 'center' ? '' : 'list-disc pl-5'}`}>
                        {state.cert.courses.map((c) => (
                          <li key={c}>{c}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
          </dl>
        )}

        {(state.kind === 'missing' || state.kind === 'error') && (
          <div className="p-8 text-center border-b" style={{ borderColor: line }}>
            <XCircle className="w-10 h-10 mx-auto text-red-500" />
            <h2 className="mt-3 text-lg font-bold">
              {state.kind === 'missing' ? 'Certificate not found' : 'Verification unavailable'}
            </h2>
            <p className="mt-2 text-sm" style={{ color: muted }}>
              {state.kind === 'missing'
                ? 'This link does not match any valid certificate.'
                : 'Please try again in a few minutes.'}
            </p>
          </div>
        )}

        {/* Émetteur : ligne fixe, non modifiable depuis l'admin (sous le tableau en style « lignes »). */}
        {!lines && (
          <p className="px-5 py-3 text-xs text-center font-medium" style={{ color: cardText, opacity: 0.75 }}>
            Issued by {SITE.name}
          </p>
        )}
      </div>
      {lines && (
        <p
          className="mt-2 text-xs text-center font-medium"
          style={{ color: cardText, opacity: 0.8, textShadow: style.text_shadow ? TEXT_SHADOW : undefined }}
        >
          Issued by {SITE.name}
        </p>
      )}
    </div>
  );
}
