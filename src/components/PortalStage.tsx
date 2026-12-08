import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode, RefObject } from 'react';
import CertificateCard from '@/components/CertificateCard';
import type { CertificateCardState } from '@/components/CertificateCard';
import TextBlocksLayer from '@/components/TextBlocksLayer';
import { clampPos, portalBackground, readableOn } from '@/lib/portal-style';
import type { Pos, PortalStyle } from '@/lib/portal-style';

// Surface de la page de certificat : fond (couleur / image), zones de texte libres, titre centré
// au-dessus du tableau et tableau de vérification.
// - Sur ordinateur : le document reste à sa taille naturelle (sur fond couleur de page à droite).
// - Sur téléphone : fond blanc propre pleine largeur avec filigrane subtil et tableau centré.

export interface StageEditing {
  selectedId: string | null;
  onAdd: (x: number, y: number) => void;
  onSelect: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onMovePart: (part: 'header' | 'card', pos: Pos) => void;
}

interface Props {
  style: PortalStyle;
  state: CertificateCardState;
  className?: string;
  editing?: StageEditing;
}

const DEFAULT_HEADER: Pos = { x: 50, y: 18 };
const DEFAULT_CARD: Pos = { x: 50, y: 58 };

function Draggable({
  pos,
  area,
  editable,
  onMove,
  children,
}: {
  pos: Pos;
  area: RefObject<HTMLDivElement | null>;
  editable: boolean;
  onMove?: (p: Pos) => void;
  children: ReactNode;
}) {
  const dragging = useRef(false);
  const move = (e: ReactPointerEvent) => {
    if (!dragging.current) return;
    const r = area.current?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return;
    onMove?.(clampPos(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100));
  };
  return (
    <div
      className={`absolute z-10 w-[min(36rem,92%)] ${editable ? 'cursor-move outline outline-1 outline-dashed outline-[#e1b936]/70' : ''}`}
      style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)', touchAction: editable ? 'none' : undefined }}
      onPointerDown={(e) => {
        if (!editable) return;
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        dragging.current = true;
      }}
      onPointerMove={move}
      onPointerUp={() => {
        dragging.current = false;
      }}
    >
      {children}
    </div>
  );
}

const DEFAULT_HEADING = 'PMTS Authentic Certificate';

export default function PortalStage({ style, state, className = '', editing }: Props) {
  const area = useRef<HTMLDivElement>(null);
  const free = !!(style.header_pos || style.card_pos);
  const note = style.footer_note ? (
    <p className="mt-4 text-center text-sm whitespace-pre-line" style={{ color: readableOn(style.page_bg) }}>
      {style.footer_note}
    </p>
  ) : null;

  // Évite les doublons si un ancien bloc texte « PMTS Authentic Certificate » était resté en base.
  const visibleBlocks = editing
    ? style.text_blocks
    : style.text_blocks.filter((b) => b.text.trim().toLowerCase() !== DEFAULT_HEADING.toLowerCase());

  const layer = (
    <TextBlocksLayer
      blocks={visibleBlocks}
      editable={!!editing}
      selectedId={editing?.selectedId}
      onAdd={editing?.onAdd}
      onSelect={editing?.onSelect}
      onMove={editing?.onMove}
    />
  );

  const freeParts = free ? (
    <>
      <Draggable
        pos={style.header_pos ?? DEFAULT_HEADER}
        area={area}
        editable={!!editing}
        onMove={(p) => editing?.onMovePart('header', p)}
      >
        <CertificateCard state={state} style={style} part="header" />
      </Draggable>
      <Draggable
        pos={style.card_pos ?? DEFAULT_CARD}
        area={area}
        editable={!!editing}
        onMove={(p) => editing?.onMovePart('card', p)}
      >
        <CertificateCard state={state} style={style} part="body" />
      </Draggable>
    </>
  ) : null;

  const rawTitle = style.title.trim();
  const headingTitle = !rawTitle || rawTitle === 'Certificate verification' ? DEFAULT_HEADING : rawTitle;
  const topTitleColor =
    style.text_color === 'light'
      ? '#ffffff'
      : style.text_color === 'dark'
        ? '#475569'
        : style.bg_image || readableOn(style.page_bg) !== '#ffffff'
          ? '#475569'
          : '#ffffff';

  const stacked = (
    <div className="relative z-10 w-full max-w-xl pointer-events-none">
      <div className="pointer-events-auto">
        {!free && (
          <h1
            className="mb-5 text-center text-2xl sm:text-[26px] font-bold leading-tight"
            style={{ color: topTitleColor, fontFamily: "'Inter', system-ui, -apple-system, sans-serif" }}
          >
            {headingTitle}
          </h1>
        )}
        <CertificateCard state={state} style={style} />
        {note}
      </div>
    </div>
  );

  if (style.bg_image && style.bg_fit === 'natural') {
    if (editing) {
      return (
        <div className={`flex flex-col items-center justify-center ${className}`} style={portalBackground(style)}>
          <div className="grid place-items-center max-w-full">
            <div ref={area} className="[grid-area:1/1] relative max-w-full">
              <img src={style.bg_image} alt="" className="block max-w-full h-auto select-none pointer-events-none" />
              {layer}
              {freeParts}
            </div>
            {!free && <div className="[grid-area:1/1] w-full max-w-xl px-4 py-6 flex justify-center pointer-events-none">{stacked}</div>}
          </div>
          {free && note}
        </div>
      );
    }

    return (
      <>
        {/* Affichage téléphone : fond blanc propre, filigrane en arrière-plan, titre + tableau centrés */}
        <div
          className="md:hidden min-h-screen bg-white px-5 py-10 flex flex-col items-center justify-start bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url("${style.bg_image}")` }}
        >
          <div className="w-full max-w-md">{stacked}</div>
        </div>

        {/* Affichage PC : document à gauche sur le fond de page */}
        <div className={`hidden md:flex flex-col items-start justify-start md:pl-5 ${className}`} style={portalBackground(style)}>
          <div className="grid place-items-center max-w-full">
            <div ref={area} className="[grid-area:1/1] relative max-w-full">
              <img src={style.bg_image} alt="" className="block max-w-full h-auto select-none pointer-events-none" />
              {layer}
              {freeParts}
            </div>
            {!free && <div className="[grid-area:1/1] w-full max-w-xl px-6 py-10 flex justify-center pointer-events-none">{stacked}</div>}
          </div>
          {free && note}
        </div>
      </>
    );
  }

  return (
    <div ref={area} className={`relative flex flex-col items-center justify-center px-4 py-10 ${className}`} style={portalBackground(style)}>
      {layer}
      {free ? (
        <>
          {freeParts}
          <div className="absolute bottom-4 inset-x-0">{note}</div>
        </>
      ) : (
        stacked
      )}
    </div>
  );
}
