import { Check, Loader2, XCircle } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import type { CertificateLinkView } from '@/lib/data';
import { readableOn, withOpacity } from '@/lib/portal-style';
import type { PortalStyle } from '@/lib/portal-style';

// Carte de vérification d'un certificat, partagée par la page publique et l'aperçu de l'admin.
// Les couleurs, le style et le logo viennent des réglages (/admin > Portail certificats).
// Les valeurs affichées viennent toujours du certificat enregistré en base.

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

const LABEL_SIZE = { sm: 'text-xs', md: 'text-[13px]', lg: 'text-sm' } as const;
const VALUE_SIZE = { sm: 'text-sm', md: 'text-base', lg: 'text-lg' } as const;

const CARD_CLASS = {
  bordered: 'border rounded-[2px]',
  shadow: 'border rounded-[2px]',
  rounded: 'rounded-2xl border overflow-hidden',
  plain: 'border rounded-[2px]',
  lines: 'border rounded-[2px]',
} as const;

const TEXT_SHADOW = '0 1px 3px rgba(0,0,0,0.55)';

const withColon = (s: string): string => (s.trim().endsWith(':') ? s.trim() : `${s.trim()}:`);

export default function CertificateCard({
  state,
  style,
  part = 'all',
}: {
  state: CertificateCardState;
  style: PortalStyle;
  /** 'header' : bandeau du titre seul ; 'body' : tableau seul ; 'all' : tableau complet. */
  part?: 'all' | 'header' | 'body';
}) {
  const forced = style.text_color === 'dark' ? '#334155' : style.text_color === 'light' ? '#ffffff' : null;
  const headerText = forced ?? readableOn(style.header_bg);
  const cardText = forced ?? (readableOn(style.card_bg) === '#ffffff' ? '#ffffff' : '#334155');
  const muted = cardText === '#ffffff' ? 'rgba(255,255,255,0.75)' : '#64748b';
  const line = cardText === '#ffffff' ? 'rgba(255,255,255,0.35)' : '#cbd5e1';
  const centred = style.logo_position === 'center';
  const inHeader = style.logo_position === 'top' || centred;

  if (part === 'header') {
    return (
      <div
        className={`px-5 py-3 flex items-center gap-3 ${centred ? 'flex-col text-center' : 'justify-center text-center'}`}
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
        <h1 className="font-bold leading-tight text-2xl sm:text-[26px]">{style.title}</h1>
      </div>
    );
  }

  return (
    <div
      className="relative notranslate"
      translate="no"
      lang="en"
      style={{ fontFamily: "'Inter', system-ui, -apple-system, sans-serif", fontVariantNumeric: 'lining-nums tabular-nums' }}
    >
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
        {state.kind === 'loading' && (
          <div className="p-10 flex justify-center" style={{ color: muted }}>
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        )}

        {state.kind === 'found' && (
          <dl className={style.text_align === 'center' ? 'text-center' : ''}>
            <div
              className={`px-4 py-3 flex items-center gap-2.5 border-b ${style.text_align === 'center' ? 'justify-center' : ''}`}
              style={{ borderColor: line }}
            >
              <Check className="w-5 h-5 shrink-0" strokeWidth={3} style={{ color: style.accent }} />
              <span className="font-bold text-base" style={{ color: cardText }}>{style.status_text}</span>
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
                  <div key={k} className="px-4 py-3 border-b last:border-b-0" style={{ borderColor: line }}>
                    <dt className={LABEL_SIZE[style.font_size]} style={{ color: muted }}>{withColon(label)}</dt>
                    <dd className={`mt-0.5 font-bold break-words ${VALUE_SIZE[style.font_size]}`}>{value}</dd>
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
          <div className="p-8 text-center">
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
      </div>
    </div>
  );
}
