import type { ReactNode } from 'react';
import type { PortalStyle } from '@/lib/portal-style';

// Zone du tableau de certificat. En mode « Taille réelle de l'image » (bg_fit = 'natural'),
// l'image est affichée à ses propres dimensions (réduite seulement si l'écran est plus étroit,
// jamais agrandie ni rognée) et le tableau est posé par-dessus, centré. Sinon, simple conteneur.
export default function PortalStage({ style, children }: { style: PortalStyle; children: ReactNode }) {
  if (!style.bg_image || style.bg_fit !== 'natural') {
    return <div className="w-full max-w-xl">{children}</div>;
  }
  return (
    <div className="grid place-items-center max-w-full">
      <img
        src={style.bg_image}
        alt=""
        className="[grid-area:1/1] max-w-full h-auto select-none pointer-events-none"
      />
      <div className="[grid-area:1/1] w-full max-w-xl px-4 py-6">{children}</div>
    </div>
  );
}
