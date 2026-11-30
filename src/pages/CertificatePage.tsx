import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import CertificateCard from '@/components/CertificateCard';
import type { CertificateCardState } from '@/components/CertificateCard';
import { SITE } from '@/config/site';
import { getCertificateLink } from '@/lib/data';
import { readableOn, usePortalStyle } from '@/lib/portal-style';

// Page publique d'un certificat, ouverte depuis le lien personnel créé à la publication.
// Apparence réglable dans /admin > Portail certificats.
export default function CertificatePage() {
  const { token = '' } = useParams();
  const [state, setState] = useState<CertificateCardState>({ kind: 'loading' });
  const { style, ready } = usePortalStyle();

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

  const pageText = readableOn(style.page_bg);
  const muted = pageText === '#ffffff' ? 'rgba(255,255,255,0.7)' : '#64748b';

  return (
    <div className="pt-16 md:pt-20 min-h-[75vh]" style={{ backgroundColor: style.page_bg }}>
      <div className="container-app max-w-xl py-10 md:py-14">
        {/* Tant que l'apparence n'est pas lue, la carte reste en chargement (évite un changement de couleurs visible). */}
        <CertificateCard state={ready ? state : { kind: 'loading' }} style={style} />

        {style.footer_note && (
          <p className="mt-4 text-center text-sm whitespace-pre-line" style={{ color: pageText }}>
            {style.footer_note}
          </p>
        )}
        <p className="mt-4 text-center text-xs" style={{ color: muted }}>
          Only part of the passport / ID number is shown, to protect the holder’s privacy.{' '}
          <Link to="/" className="underline" style={{ color: muted }}>
            {SITE.name}
          </Link>
        </p>
      </div>
    </div>
  );
}
