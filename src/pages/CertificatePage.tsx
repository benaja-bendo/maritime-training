import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import LogoMark from '@/components/LogoMark';
import { SITE } from '@/config/site';
import { getCertificateLink } from '@/lib/data';
import type { CertificateLinkView } from '@/lib/data';

// « 2022-12-20 » -> « 20 December 2022 »
function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const month = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
  return `${d} ${month} ${y}`;
}

type State =
  | { kind: 'loading' }
  | { kind: 'found'; cert: CertificateLinkView }
  | { kind: 'missing' }
  | { kind: 'error' };

// Page publique d'un certificat, ouverte depuis le lien personnel créé à la publication.
export default function CertificatePage() {
  const { token = '' } = useParams();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex,nofollow';
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  useEffect(() => {
    let alive = true;
    getCertificateLink(token)
      .then((cert) => alive && setState(cert ? { kind: 'found', cert } : { kind: 'missing' }))
      .catch(() => alive && setState({ kind: 'error' }));
    return () => {
      alive = false;
    };
  }, [token]);

  return (
    <div className="pt-16 md:pt-20 min-h-[75vh] bg-slate-100 dark:bg-[#071326]">
      <div className="relative overflow-hidden">
        <div className="relative container-app max-w-xl py-10 md:py-14">
          <div className="bg-white dark:bg-[#112240] shadow-lg border border-slate-200 dark:border-sky-950">
            <div className="bg-[#1a5aa6] text-white px-5 py-4 flex items-center gap-3">
              <span className="w-12 h-12 shrink-0 rounded-full bg-white flex items-center justify-center overflow-hidden">
                <LogoMark className="h-[78%]" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.15em] text-white/80">Certificate verification</p>
                <h1 className="font-bold leading-tight text-[15px] sm:text-base">{SITE.name}</h1>
              </div>
            </div>

            {state.kind === 'loading' && (
              <div className="p-10 flex justify-center text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            )}

            {state.kind === 'found' && (
              <dl>
                <div className="px-5 py-4 flex items-center gap-2.5 bg-emerald-50 dark:bg-emerald-950/30 border-b border-slate-200 dark:border-sky-950">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  <span className="font-bold text-emerald-800 dark:text-emerald-300">Valid certificate</span>
                </div>
                {[
                  ["Participant’s name", state.cert.full_name],
                  ['Passport / ID number', state.cert.id_masked || '—'],
                  ['Certificate number', state.cert.certificate_number],
                  ...(state.cert.course_name ? [['Course', state.cert.course_name]] : []),
                  ['Date of issue', formatDate(state.cert.issued_on)],
                ].map(([label, value]) => (
                  <div key={label} className="px-5 py-4 border-b last:border-b-0 border-slate-200 dark:border-sky-950">
                    <dt className="text-sm text-slate-500 dark:text-slate-400">{label}</dt>
                    <dd className="mt-1 text-lg font-bold text-slate-800 dark:text-white break-words">{value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {(state.kind === 'missing' || state.kind === 'error') && (
              <div className="p-8 text-center">
                <XCircle className="w-10 h-10 mx-auto text-red-500" />
                <h2 className="mt-3 text-lg font-bold text-slate-800 dark:text-white">
                  {state.kind === 'missing' ? 'Certificate not found' : 'Verification unavailable'}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {state.kind === 'missing'
                    ? 'This link does not match any valid certificate issued by ' + SITE.name + '.'
                    : 'Please try again in a few minutes.'}
                </p>
              </div>
            )}
          </div>

          <p className="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
            Only part of the passport / ID number is shown, to protect the holder’s privacy.{' '}
            <Link to="/" className="text-[#1a5aa6] dark:text-sky-300 hover:underline">
              {SITE.name}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
