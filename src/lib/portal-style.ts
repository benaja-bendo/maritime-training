import { useEffect, useState } from 'react';
import { decodeValue } from '@/lib/catalog';

// Apparence de la page publique d'un certificat (/certificate/<jeton>), réglable dans
// /admin > Portail certificats. Seule l'apparence se règle : le nom de l'école, le titre
// « Certificate verification » et le statut « Valid certificate » restent fixes dans le code.
// Document Firestore `site_settings/certificate_portal`, lu par l'API REST une fois par visite.

export type CardStyle = 'bordered' | 'shadow' | 'rounded';
export type LogoPosition = 'top' | 'center' | 'watermark';

export interface PortalStyle {
  page_bg: string;
  card_bg: string;
  header_bg: string;
  accent: string;
  card_style: CardStyle;
  logo_position: LogoPosition;
  footer_note: string;
}

export const DEFAULT_PORTAL_STYLE: PortalStyle = {
  page_bg: '#f1f5f9',
  card_bg: '#ffffff',
  header_bg: '#1a5aa6',
  accent: '#059669',
  card_style: 'shadow',
  logo_position: 'top',
  footer_note: '',
};

const HEX = /^#[0-9a-fA-F]{6}$/;
export const FOOTER_NOTE_MAX = 200;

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
    card_style: (['bordered', 'shadow', 'rounded'] as const).includes(o.card_style as CardStyle)
      ? (o.card_style as CardStyle)
      : DEFAULT_PORTAL_STYLE.card_style,
    logo_position: (['top', 'center', 'watermark'] as const).includes(o.logo_position as LogoPosition)
      ? (o.logo_position as LogoPosition)
      : DEFAULT_PORTAL_STYLE.logo_position,
    footer_note: typeof o.footer_note === 'string' ? o.footer_note.replace(/[<>]/g, '').slice(0, FOOTER_NOTE_MAX) : '',
  };
}

/** Texte lisible (sombre ou clair) sur une couleur de fond donnée. */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#1e293b' : '#ffffff';
}

const EVENT = 'pmts-portal-style-changed';
let current: PortalStyle = DEFAULT_PORTAL_STYLE;
let pending: Promise<void> | null = null;
let loaded = false;

async function fetchStyle(): Promise<PortalStyle | null> {
  const project = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (!project) return null;
  const emulator = import.meta.env.DEV ? import.meta.env.VITE_FIRESTORE_EMULATOR : undefined;
  const base = emulator ? `http://${emulator}` : 'https://firestore.googleapis.com';
  const key = import.meta.env.VITE_FIREBASE_API_KEY;
  const query = !emulator && key ? `?key=${encodeURIComponent(key)}` : '';
  const url = `${base}/v1/projects/${project}/databases/(default)/documents/site_settings/certificate_portal${query}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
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

/** À appeler par l'administration après un enregistrement. */
export function publishPortalStyle(style: PortalStyle) {
  current = style;
  loaded = true;
  window.dispatchEvent(new Event(EVENT));
}

/** Apparence courante de la page de certificat, avec les valeurs par défaut tant qu'elle n'est pas lue. */
export function usePortalStyle(): { style: PortalStyle; ready: boolean } {
  const [state, setState] = useState({ style: current, ready: loaded });
  useEffect(() => {
    const onChange = () => setState({ style: current, ready: loaded });
    window.addEventListener(EVENT, onChange);
    pending ??= fetchStyle().then((s) => {
      if (s) current = s;
      loaded = true;
      window.dispatchEvent(new Event(EVENT));
    });
    onChange();
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  return state;
}
