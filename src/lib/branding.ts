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
    if (res.status === 404) return DEFAULT_LOGO;
    if (!res.ok) return null;
    const body = (await res.json()) as { fields?: Record<string, unknown> };
    const v = decodeValue(body.fields?.logo_data_url);
    return isLogo(v) ? v : DEFAULT_LOGO;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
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
