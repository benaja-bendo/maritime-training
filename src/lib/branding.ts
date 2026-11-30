import { useEffect, useState } from 'react';
import { decodeValue } from '@/lib/catalog';

// Logo du site, modifiable depuis /admin > Logo du site. Stocké en data URL dans le document
// Firestore `site_settings/branding` (formule gratuite : pas de Cloud Storage). Lu par l'API REST
// (sans charger le SDK Firebase), une fois par visite, et gardé en mémoire locale pour éviter
// un clignotement au chargement suivant. Sans logo enregistré : écusson d'origine.

export const DEFAULT_LOGO = '/logo-mark-sm.jpg';
const CACHE_KEY = 'pmts_logo_v1';
const EVENT = 'pmts-logo-changed';
const FETCH_TIMEOUT_MS = 4000;

const isLogo = (v: unknown): v is string =>
  typeof v === 'string' && /^data:image\/(png|webp|jpeg);base64,/.test(v);

function cached(): string {
  try {
    const v = localStorage.getItem(CACHE_KEY);
    return isLogo(v) ? v : DEFAULT_LOGO;
  } catch {
    return DEFAULT_LOGO;
  }
}

function remember(url: string) {
  try {
    if (url === DEFAULT_LOGO) localStorage.removeItem(CACHE_KEY);
    else localStorage.setItem(CACHE_KEY, url);
  } catch {
    // Stockage local plein ou interdit : sans conséquence.
  }
}

async function fetchLogo(): Promise<string | null> {
  const project = import.meta.env.VITE_FIREBASE_PROJECT_ID;
  if (!project) return null;
  const emulator = import.meta.env.DEV ? import.meta.env.VITE_FIRESTORE_EMULATOR : undefined;
  const base = emulator ? `http://${emulator}` : 'https://firestore.googleapis.com';
  const key = import.meta.env.VITE_FIREBASE_API_KEY;
  const query = !emulator && key ? `?key=${encodeURIComponent(key)}` : '';
  const url = `${base}/v1/projects/${project}/databases/(default)/documents/site_settings/branding${query}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: controller.signal, cache: 'no-store' });
    if (res.status === 404) {
      applyFavicon('', DEFAULT_LOGO);
      return DEFAULT_LOGO;
    }
    if (!res.ok) return null;
    const body = (await res.json()) as { fields?: Record<string, unknown> };
    const v = decodeValue(body.fields?.logo_data_url);
    const logo = isLogo(v) ? v : DEFAULT_LOGO;
    const fav = decodeValue(body.fields?.favicon_data_url);
    applyFavicon(isFavicon(fav) ? fav : '', logo);
    return logo;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Icône de l'onglet (favicon) ----------
// Choisie dans /admin > Logo du site ; à défaut le logo choisi, à défaut les fichiers d'origine
// (favicon.ico, icon-*.png). Les moteurs de recherche gardent parfois l'icône d'origine en cache.
const FAVICON_KEY = 'pmts_favicon_v1';
const isFavicon = (v: unknown): v is string => typeof v === 'string' && /^data:image\/png;base64,/.test(v);
const ORIGINAL_ICONS = new Map<HTMLLinkElement, string>();

function applyFavicon(favicon: string, logo: string) {
  if (typeof document === 'undefined') return;
  const icon = favicon || (logo !== DEFAULT_LOGO ? logo : '');
  try {
    if (favicon) localStorage.setItem(FAVICON_KEY, favicon);
    else localStorage.removeItem(FAVICON_KEY);
  } catch {
    // sans conséquence
  }
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]')) {
    if (!ORIGINAL_ICONS.has(link)) ORIGINAL_ICONS.set(link, link.href);
    link.href = icon || ORIGINAL_ICONS.get(link) || link.href;
  }
}

/** À appeler au démarrage : applique tout de suite l'icône gardée en mémoire, puis lit la base. */
export function initBranding() {
  try {
    const saved = localStorage.getItem(FAVICON_KEY);
    if (isFavicon(saved)) applyFavicon(saved, DEFAULT_LOGO);
  } catch {
    // sans conséquence
  }
  pending ??= fetchLogo().then((remote) => {
    if (remote) setCurrent(remote);
  });
}

/** À appeler par l'administration après l'enregistrement d'une icône d'onglet (vide = retour à l'original). */
export function publishFavicon(favicon: string) {
  applyFavicon(isFavicon(favicon) ? favicon : '', current);
}

let current = typeof window === 'undefined' ? DEFAULT_LOGO : cached();
let pending: Promise<void> | null = null;

function setCurrent(url: string) {
  if (url === current) return;
  current = url;
  remember(url);
  window.dispatchEvent(new Event(EVENT));
}

/** À appeler par l'administration après l'enregistrement d'un nouveau logo (ou le retour à l'original). */
export function publishLogo(url: string | null) {
  setCurrent(url && isLogo(url) ? url : DEFAULT_LOGO);
}

/** Adresse du logo à afficher (logo choisi dans l'admin, sinon écusson d'origine). */
export function useLogoUrl(): string {
  const [url, setUrl] = useState(current);
  useEffect(() => {
    const onChange = () => setUrl(current);
    window.addEventListener(EVENT, onChange);
    pending ??= fetchLogo().then((remote) => {
      if (remote) setCurrent(remote);
    });
    setUrl(current);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  return url;
}
