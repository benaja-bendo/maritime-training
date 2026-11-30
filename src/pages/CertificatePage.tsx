import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import CertificateCard from '@/components/CertificateCard';
import PortalStage from '@/components/PortalStage';
import type { CertificateCardState } from '@/components/CertificateCard';
import { getCertificateLink } from '@/lib/data';
import { portalBackground, readableOn, usePortalStyle } from '@/lib/portal-style';

// Page publique d'un certificat, ouverte depuis le lien personnel créé à la publication.
// Page seule (hors de la mise en page du site : ni menu, ni pied de page, ni bouton d'appel).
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
    const title = document.title;
    document.title = 'Certificate verification';
    return () => {
      meta.remove();
      document.title = title;
    };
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

  // Tant que l'apparence n'est pas lue : page blanche (évite d'afficher puis changer les couleurs).
  if (!ready) return <div className="min-h-screen bg-white" />;

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10" style={portalBackground(style)}>
      <PortalStage style={style}>
        <CertificateCard state={state} style={style} />
        {style.footer_note && (
          <p className="mt-4 text-center text-sm whitespace-pre-line" style={{ color: readableOn(style.page_bg) }}>
            {style.footer_note}
          </p>
        )}
      </PortalStage>
    </div>
  );
}
