import { useLogoUrl } from '@/lib/branding';

/** Écusson du logo (modifiable dans /admin > Logo du site). Décoratif : le nom de l’organisme est écrit à côté. */
export default function LogoMark({ className = '' }: { className?: string }) {
  const src = useLogoUrl();
  return (
    <img
      src={src}
      alt=""
      decoding="async"
      className={`w-auto shrink-0 select-none object-contain ${className}`}
    />
  );
}
