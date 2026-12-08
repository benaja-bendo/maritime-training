import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { decodeValue } from '@/lib/catalog';

// Apparence de la page publique d'un certificat (/certificate/<jeton>), réglable dans
// /admin > Portail certificats : couleurs, fond, logo, titre, libellés, ordre des lignes.
// Les valeurs des lignes viennent toujours de la base, jamais d'un texte libre, et la ligne
// « Issued by <nom de l'école> » est fixe (CertificateCard.tsx) : elle identifie l'émetteur.
// Document Firestore `site_settings/certificate_portal`, lu par l'API REST une fois par visite.

export type CardStyle = 'bordered' | 'shadow' | 'rounded' | 'plain' | 'lines';
export type LogoPosition = 'top' | 'center' | 'watermark' | 'none';
export type BgFit = 'cover' | 'contain' | 'tile' | 'natural';

export interface PortalStyle {
  page_bg: string;
  card_bg: string;
  header_bg: string;
  accent: string;
  card_style: CardStyle;
  logo_position: LogoPosition;
  footer_note: string;
  /** Image d'arrière-plan de la page (data URL JPEG/PNG/WebP), vide = couleur seule. */
  bg_image: string;
  bg_fit: BgFit;
  /** Textes de présentation (les valeurs affichées viennent toujours de la base). */
  title: string;
  status_text: string;
  label_name: string;
  label_id: string;
  label_number: string;
  label_course: string;
  label_date: string;
  /** Ordre des lignes, et lignes masquées (le nom et le numéro restent toujours affichés). */
  row_order: RowKey[];
  hidden_rows: HideableRow[];
  text_align: 'left' | 'center';
  font_size: 'sm' | 'md' | 'lg';
  /** Opacité du tableau et du bandeau, en % (0 = transparent, 100 = plein). */
  card_opacity: number;
  header_opacity: number;
  /** Couleur du texte du tableau : auto (selon le fond de la carte), foncé ou clair. */
  text_color: 'auto' | 'dark' | 'light';
  /** Ombre portée sous le texte, pour rester lisible sur une image. */
  text_shadow: boolean;
  /** Zones de texte libres posées sur l'arrière-plan (6 au plus), positions en % de la zone. */
  text_blocks: TextBlock[];
  /** Position libre du bandeau du titre et du tableau (centre, en % de la zone) ; null = empilés au centre. */
  header_pos: Pos | null;
  card_pos: Pos | null;
}

export interface Pos {
  x: number;
  y: number;
}

/** Position gardée dans la zone visible. */
export const clampPos = (x: number, y: number): Pos => ({
  x: Math.round(Math.min(95, Math.max(5, x)) * 10) / 10,
  y: Math.round(Math.min(95, Math.max(5, y)) * 10) / 10,
});

function sanitizePos(v: unknown): Pos | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  if (typeof o.x !== 'number' || typeof o.y !== 'number' || !Number.isFinite(o.x) || !Number.isFinite(o.y)) return null;
  return clampPos(o.x, o.y);
}

export interface TextBlock {
  id: string;
  text: string;
  x: number;
  y: number;
  size: 'sm' | 'md' | 'lg' | 'xl';
  color: string;
  bold: boolean;
  align: 'left' | 'center' | 'right';
}

export const TEXT_BLOCK_MAX = 6;
export const TEXT_BLOCK_CHARS = 120;

const pct = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v)) * 10) / 10 : 50);

function sanitizeBlocks(raw: unknown): TextBlock[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, TEXT_BLOCK_MAX)
    .map((b): TextBlock | null => {
      const o = (b && typeof b === 'object' ? b : {}) as Record<string, unknown>;
      const text = typeof o.text === 'string' ? o.text.replace(/[<>]/g, '').slice(0, TEXT_BLOCK_CHARS) : '';
      if (!text.trim()) return null;
      return {
        id: typeof o.id === 'string' && /^[A-Za-z0-9-]{1,40}$/.test(o.id) ? o.id : crypto.randomUUID(),
        text,
        x: pct(o.x),
        y: pct(o.y),
        size: o.size === 'sm' || o.size === 'lg' || o.size === 'xl' ? o.size : 'md',
        color: typeof o.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.color) ? o.color.toLowerCase() : '#1e293b',
        bold: o.bold === true,
        align: o.align === 'left' || o.align === 'right' ? o.align : 'center',
      };
    })
    .filter((b): b is TextBlock => b !== null);
}

export type RowKey = 'name' | 'id' | 'number' | 'course' | 'date';
export type HideableRow = 'id' | 'course' | 'date';
export const ROW_KEYS: RowKey[] = ['name', 'id', 'number', 'course', 'date'];
const HIDEABLE: HideableRow[] = ['id', 'course', 'date'];
export const TITLE_MAX = 80;
export const LABEL_MAX = 60;

export const DEFAULT_PORTAL_STYLE: PortalStyle = {
  page_bg: '#f1f5f9',
  card_bg: '#ffffff',
  header_bg: '#ffffff',
  accent: '#22c55e',
  card_style: 'lines',
  logo_position: 'none',
  footer_note: '',
  bg_image: '',
  bg_fit: 'cover',
  title: 'PMTS Authentic Certificate',
  status_text: 'Authentic Certificate',
  label_name: "Participant's Name:",
  label_id: "Participant's Passport/ID:",
  label_number: 'Register Code:',
  label_course: 'Course:',
  label_date: 'Certificate Date of Issuance:',
  row_order: ['name', 'id', 'number', 'course', 'date'],
  hidden_rows: [],
  text_align: 'left',
  font_size: 'md',
  card_opacity: 100,
  header_opacity: 100,
  text_color: 'auto',
  text_shadow: false,
  text_blocks: [],
  header_pos: null,
  card_pos: null,
};

const HEX = /^#[0-9a-fA-F]{6}$/;
export const FOOTER_NOTE_MAX = 200;
export const BG_IMAGE_MAX = 350_000;

/** Valeurs lues ou saisies, ramenées à des valeurs sûres (couleurs hexadécimales, choix connus). */
export function sanitizePortalStyle(raw: unknown): PortalStyle {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const color = (k: keyof PortalStyle) =>
    typeof o[k] === 'string' && HEX.test(o[k] as string) ? (o[k] as string).toLowerCase() : (DEFAULT_PORTAL_STYLE[k] as string);
  return {
    page_bg: color('page_bg'),
    card_bg: color('card_bg'),
    header_bg: color('header_bg'),
    accent: color('accent'),
    card_style: (['bordered', 'shadow', 'rounded', 'plain', 'lines'] as const).includes(o.card_style as CardStyle)
      ? (o.card_style as CardStyle)
      : DEFAULT_PORTAL_STYLE.card_style,
    logo_position: (['top', 'center', 'watermark', 'none'] as const).includes(o.logo_position as LogoPosition)
      ? (o.logo_position as LogoPosition)
      : DEFAULT_PORTAL_STYLE.logo_position,
    footer_note: typeof o.footer_note === 'string' ? o.footer_note.replace(/[<>]/g, '').slice(0, FOOTER_NOTE_MAX) : '',
    bg_image:
      typeof o.bg_image === 'string' && o.bg_image.length <= BG_IMAGE_MAX && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(o.bg_image)
        ? o.bg_image
        : '',
    bg_fit: (['cover', 'contain', 'tile', 'natural'] as const).includes(o.bg_fit as BgFit) ? (o.bg_fit as BgFit) : 'cover',
    title: label('title', TITLE_MAX),
    status_text: label('status_text', LABEL_MAX),
    label_name: label('label_name', LABEL_MAX),
    label_id: label('label_id', LABEL_MAX),
    label_number: label('label_number', LABEL_MAX),
    label_course: label('label_course', LABEL_MAX),
    label_date: label('label_date', LABEL_MAX),
    row_order:
      Array.isArray(o.row_order) &&
      o.row_order.length === ROW_KEYS.length &&
      ROW_KEYS.every((k) => (o.row_order as unknown[]).includes(k))
        ? (o.row_order as RowKey[])
        : [...DEFAULT_PORTAL_STYLE.row_order],
    hidden_rows: Array.isArray(o.hidden_rows)
      ? HIDEABLE.filter((k) => (o.hidden_rows as unknown[]).includes(k))
      : [],
    text_align: o.text_align === 'center' ? 'center' : 'left',
    font_size: o.font_size === 'sm' || o.font_size === 'lg' ? o.font_size : 'md',
    card_opacity: percent(o.card_opacity),
    header_opacity: percent(o.header_opacity),
    text_color: o.text_color === 'dark' || o.text_color === 'light' ? o.text_color : 'auto',
    text_shadow: o.text_shadow === true,
    text_blocks: sanitizeBlocks(o.text_blocks),
    header_pos: sanitizePos(o.header_pos),
    card_pos: sanitizePos(o.card_pos),
  };

  function percent(v: unknown): number {
    return typeof v === 'number' && Number.isFinite(v) ? Math.min(100, Math.max(0, Math.round(v))) : 100;
  }

  // Texte court sur une ligne, sans balises ; vide -> valeur par défaut.
  function label(k: 'title' | 'status_text' | 'label_name' | 'label_id' | 'label_number' | 'label_course' | 'label_date', max: number): string {
    const v = typeof o[k] === 'string' ? (o[k] as string).replace(/[<>\n\r]/g, '').trim().slice(0, max) : '';
    return v || DEFAULT_PORTAL_STYLE[k];
  }
}

/** Fond de la page : couleur, et image éventuelle selon le mode choisi dans l'admin. */
export function portalBackground(style: PortalStyle): CSSProperties {
  // « natural » : l'image est posée telle quelle sous le tableau (voir PortalStage), pas en fond.
  if (!style.bg_image || style.bg_fit === 'natural') return { backgroundColor: style.page_bg };
  return {
    backgroundColor: style.page_bg,
    backgroundImage: `url("${style.bg_image}")`,
    backgroundRepeat: style.bg_fit === 'tile' ? 'repeat' : 'no-repeat',
    backgroundSize: style.bg_fit === 'tile' ? 'auto' : style.bg_fit,
    backgroundPosition: 'center',
  };
}

/** Couleur #rrggbb avec une opacité en % -> rgba(). */
export function withOpacity(hex: string, percent: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${percent / 100})`;
}

/** Texte lisible (sombre ou clair) sur une couleur de fond donnée. */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1e293b' : '#ffffff';
}

const EVENT = 'pmts-portal-style-changed';
const STYLE_CACHE_KEY = 'pmts_portal_style_v1';
const STYLE_FETCH_TIMEOUT_MS = 12000;

function readCachedStyle(): PortalStyle | null {
  try {
    const raw = localStorage.getItem(STYLE_CACHE_KEY);
    if (!raw) return null;
    return sanitizePortalStyle(JSON.parse(raw));
  } catch {
    return null;
  }
}

function saveCachedStyle(style: PortalStyle) {
  try {
    localStorage.setItem(STYLE_CACHE_KEY, JSON.stringify(style));
  } catch {
    // Stockage local plein : sans conséquence.
  }
}

const initialCachedStyle = typeof window === 'undefined' ? null : readCachedStyle();
let current: PortalStyle = initialCachedStyle ?? DEFAULT_PORTAL_STYLE;
let pending: Promise<void> | null = null;
let loaded = initialCachedStyle !== null;

async function fetchStyleViaRest(): Promise<PortalStyle | null> {
  const project = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (!project) return null;
  const emulator = import.meta.env.DEV ? import.meta.env.VITE_FIRESTORE_EMULATOR : undefined;
  const base = emulator ? `http://${emulator}` : 'https://firestore.googleapis.com';
  const key = import.meta.env.VITE_FIREBASE_API_KEY;
  const query = !emulator && key ? `?key=${encodeURIComponent(key)}` : '';
  const url = `${base}/v1/projects/${project}/databases/(default)/documents/site_settings/certificate_portal${query}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), STYLE_FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (res.status === 404) return DEFAULT_PORTAL_STYLE;
    if (!res.ok) return null;
    const body = (await res.json()) as { fields?: Record<string, unknown> };
    const decoded = Object.fromEntries(Object.entries(body.fields ?? {}).map(([k, v]) => [k, decodeValue(v)]));
    return sanitizePortalStyle(decoded);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchStyleViaSdk(): Promise<PortalStyle | null> {
  try {
    const { isFirebaseConfigured, getDb } = await import('@/lib/firebase');
    if (!isFirebaseConfigured) return null;
    const { doc, getDoc } = await import('firebase/firestore');
    const snap = await getDoc(doc(getDb(), 'site_settings', 'certificate_portal'));
    if (!snap.exists()) return DEFAULT_PORTAL_STYLE;
    return sanitizePortalStyle(snap.data());
  } catch {
    return null;
  }
}

async function fetchStyle(): Promise<PortalStyle | null> {
  return (await fetchStyleViaRest()) ?? (await fetchStyleViaSdk());
}

/** À appeler par l'administration après un enregistrement. */
export function publishPortalStyle(style: PortalStyle) {
  current = style;
  loaded = true;
  saveCachedStyle(style);
  window.dispatchEvent(new Event(EVENT));
}

/** Apparence courante de la page de certificat, avec cache local et rechargement Firestore fiable. */
export function usePortalStyle(): { style: PortalStyle; ready: boolean } {
  const [state, setState] = useState({ style: current, ready: loaded });
  useEffect(() => {
    const onChange = () => setState({ style: current, ready: loaded });
    window.addEventListener(EVENT, onChange);
    pending ??= fetchStyle()
      .then((s) => {
        if (s) {
          current = s;
          saveCachedStyle(s);
        }
        loaded = true;
        window.dispatchEvent(new Event(EVENT));
      })
      .finally(() => {
        pending = null;
      });
    onChange();
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  return state;
}
