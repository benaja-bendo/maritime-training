import { useRef } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { TextBlock } from '@/lib/portal-style';

// Zones de texte libres posées sur l'arrière-plan de la page de certificat. Toujours SOUS le
// tableau (qui reste au-dessus et lisible). Texte brut uniquement (aucune balise interprétée).
// Positions en % de la zone, pour rester alignées sur téléphone comme sur ordinateur.

const SIZE = { sm: 'text-sm', md: 'text-base', lg: 'text-xl', xl: 'text-3xl' } as const;
const SHIFT = { left: '0%', center: '-50%', right: '-100%' } as const;

interface Props {
  blocks: TextBlock[];
  /** Mode édition (admin) : clic sur une zone vide pour ajouter, glisser pour déplacer. */
  editable?: boolean;
  selectedId?: string | null;
  onAdd?: (x: number, y: number) => void;
  onSelect?: (id: string) => void;
  onMove?: (id: string, x: number, y: number) => void;
}

const round = (v: number) => Math.round(Math.min(100, Math.max(0, v)) * 10) / 10;

export default function TextBlocksLayer({ blocks, editable = false, selectedId, onAdd, onSelect, onMove }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; moved: boolean } | null>(null);

  const toPercent = (e: { clientX: number; clientY: number }) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return null;
    return { x: round(((e.clientX - r.left) / r.width) * 100), y: round(((e.clientY - r.top) / r.height) * 100) };
  };

  const onLayerClick = (e: ReactMouseEvent) => {
    if (!editable || e.target !== ref.current) return;
    const p = toPercent(e);
    if (p) onAdd?.(p.x, p.y);
  };

  const startDrag = (e: ReactPointerEvent, id: string) => {
    if (!editable) return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { id, moved: false };
    onSelect?.(id);
  };
  const moveDrag = (e: ReactPointerEvent) => {
    if (!drag.current) return;
    const p = toPercent(e);
    if (p) {
      drag.current.moved = true;
      onMove?.(drag.current.id, p.x, p.y);
    }
  };
  const endDrag = () => {
    drag.current = null;
  };

  return (
    <div
      ref={ref}
      onClick={onLayerClick}
      className={`absolute inset-0 ${editable ? 'cursor-crosshair' : 'pointer-events-none'}`}
    >
      {blocks.map((b) => (
        <div
          key={b.id}
          onPointerDown={(e) => startDrag(e, b.id)}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          className={`absolute whitespace-pre-wrap max-w-[90%] leading-snug select-none ${SIZE[b.size]} ${
            editable ? `cursor-move rounded-sm ${selectedId === b.id ? 'outline outline-2 outline-[#e1b936]' : 'outline outline-1 outline-dashed outline-white/50'}` : ''
          }`}
          style={{
            left: `${b.x}%`,
            top: `${b.y}%`,
            transform: `translate(${SHIFT[b.align]}, -50%)`,
            color: b.color,
            fontWeight: b.bold ? 700 : 400,
            textAlign: b.align,
            touchAction: editable ? 'none' : undefined,
          }}
        >
          {b.text}
        </div>
      ))}
    </div>
  );
}
