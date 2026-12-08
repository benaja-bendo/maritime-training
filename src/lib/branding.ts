import { useEffect, useState } from 'react';
import { CERTIFICATE_LINK_BASE, SCMS_HOST, SITE } from '@/config/site';
import { decodeValue } from '@/lib/catalog';

// Logo, icône d'onglet, titre et domaine des liens du site, modifiables depuis /admin.
// Stockés dans le document Firestore `site_settings/branding` (formule gratuite : pas de Cloud Storage).
// Lus par l'API REST (sans charger le SDK Firebase), une fois par visite, et gardés en mémoire
// locale pour éviter un clignotement au chargement suivant. Sans valeurs enregistrées : valeurs d'origine.

export const DEFAULT_LOGO = '/logo-mark-sm.jpg';
export const DEFAULT_TITLE = SITE.name;
export const DEFAULT_CERT_BASE = CERTIFICATE_LINK_BASE;

const CACHE_KEY = 'pmts_logo_v1';
const EVENT = 'pmts-logo-changed';
const TITLE_KEY = 'pmts_title_v1';
const TITLE_EVENT = 'pmts-title-changed';
const CERT_BASE_KEY = 'pmts_cert_base_v1';
const CERT_BASE_EVENT = 'pmts-cert-base-changed';
const FETCH_TIMEOUT_MS = 12000;

const isLogo = (v: unknown): v is string =>
  typeof v === 'string' && /^data:image\/(png|webp|jpeg);base64,/.test(v);

const cleanTitle = (v: unknown): string =>
  typeof v === 'string' ? v.trim().slice(0, 120) : '';

export function cleanCertificateBase(v: unknown): string {
  if (typeof v !== 'string') return '';
  const trimmed = v.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?(\/.*)?$/i.test(trimmed)) return '';
  return trimmed.slice(0, 200);
}

function cached(): string {
  try {
    const v = localStorage.getItem(CACHE_KEY);
    return isLogo(v) ? v : DEFAULT_LOGO;
  } catch {
    return DEFAULT_LOGO;
  }
}

function cachedTitle(): string {
  try {
    return cleanTitle(localStorage.getItem(TITLE_KEY)) || DEFAULT_TITLE;
  } catch {
    return DEFAULT_TITLE;
  }
}

function cachedCertBase(): string {
  try {
    return cleanCertificateBase(localStorage.getItem(CERT_BASE_KEY)) || DEFAULT_CERT_BASE;
  } catch {
    return DEFAULT_CERT_BASE;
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

function rememberTitle(title: string) {
  try {
    if (!title || title === DEFAULT_TITLE) localStorage.removeItem(TITLE_KEY);
    else localStorage.setItem(TITLE_KEY, title);
  } catch {
    // sans conséquence
  }
}

function rememberCertBase(base: string) {
  try {
    if (!base || base === DEFAULT_CERT_BASE) localStorage.removeItem(CERT_BASE_KEY);
    else localStorage.setItem(CERT_BASE_KEY, base);
  } catch {
    // sans conséquence
  }
}

interface RemoteBranding {
  logo: string;
  favicon: string;
  title: string;
  certBase: string;
}

function parseBrandingFields(fields: Record<string, unknown> | undefined, decodedDirectly = false): RemoteBranding {
  const read = (k: string) => (decodedDirectly ? fields?.[k] : decodeValue(fields?.[k]));
  const v = read('logo_data_url');
  const logo = isLogo(v) ? v : DEFAULT_LOGO;
  const fav = read('favicon_data_url');
  const favicon = isFavicon(fav) ? fav : '';
  const title = cleanTitle(read('site_title')) || DEFAULT_TITLE;
  const certBase = cleanCertificateBase(read('certificate_base_url')) || DEFAULT_CERT_BASE;
  return { logo, favicon, title, certBase };
}

async function fetchBrandingViaRest(): Promise<RemoteBranding | null> {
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
      return { logo: DEFAULT_LOGO, favicon: '', title: DEFAULT_TITLE, certBase: DEFAULT_CERT_BASE };
    }
    if (!res.ok) return null;
    const body = (await res.json()) as { fields?: Record<string, unknown> };
    return parseBrandingFields(body.fields, false);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBrandingViaSdk(): Promise<RemoteBranding | null> {
  try {
    const { isFirebaseConfigured, getDb } = await import('@/lib/firebase');
    if (!isFirebaseConfigured) return null;
    const { doc, getDoc } = await import('firebase/firestore');
    const snap = await getDoc(doc(getDb(), 'site_settings', 'branding'));
    if (!snap.exists()) {
      return { logo: DEFAULT_LOGO, favicon: '', title: DEFAULT_TITLE, certBase: DEFAULT_CERT_BASE };
    }
    return parseBrandingFields(snap.data(), true);
  } catch {
    return null;
  }
}

async function fetchBranding(): Promise<RemoteBranding | null> {
  return (await fetchBrandingViaRest()) ?? (await fetchBrandingViaSdk());
}

// ---------- Icône de l'onglet (favicon) ----------
// Choisie dans /admin > Logo du site ; à défaut le logo choisi, à défaut les fichiers d'origine
// (favicon.ico, icon-*.png). Les moteurs de recherche gardent parfois l'icône d'origine en cache.
const FAVICON_KEY = 'pmts_favicon_v1';
const isFavicon = (v: unknown): v is string => typeof v === 'string' && /^data:image\/png;base64,/.test(v);
const ORIGINAL_ICONS = new Map<HTMLLinkElement, { href: string; type: string; sizes: string }>();

function mimeFromDataUrl(url: string): string {
  const m = /^data:(image\/[a-z0-9.+-]+);base64,/i.exec(url);
  return m ? m[1] : '';
}

function applyFavicon(favicon: string, logo: string, persistFavicon = true) {
  if (typeof document === 'undefined') return;
  const icon = favicon || (logo !== DEFAULT_LOGO ? logo : '');
  if (persistFavicon) {
    try {
      if (favicon) localStorage.setItem(FAVICON_KEY, favicon);
      else localStorage.removeItem(FAVICON_KEY);
    } catch {
      // sans conséquence
    }
  }
  const mime = icon ? mimeFromDataUrl(icon) : '';
  for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]')) {
    if (!ORIGINAL_ICONS.has(link)) {
      ORIGINAL_ICONS.set(link, {
        href: link.href,
        type: link.getAttribute('type') || '',
        sizes: link.getAttribute('sizes') || '',
      });
    }
    const orig = ORIGINAL_ICONS.get(link)!;
    if (icon) {
      link.href = icon;
      if (mime) link.type = mime;
      link.removeAttribute('sizes');
    } else {
      link.href = orig.href;
      if (orig.type) link.type = orig.type;
      else link.removeAttribute('type');
      if (orig.sizes) link.setAttribute('sizes', orig.sizes);
    }
  }
}

function isStandalonePortalPage(): boolean {
  if (typeof window === 'undefined') return false;
  const { pathname, hostname } = window.location;
  return (
    hostname === SCMS_HOST ||
    pathname.startsWith('/certificate/') ||
    pathname === '/scms' ||
    pathname === '/learn' ||
    pathname.startsWith('/learn/') ||
    pathname.startsWith('/etudiant/')
  );
}

function applyDocumentTitle(title: string) {
  if (typeof document === 'undefined' || isStandalonePortalPage()) return;
  document.title = title || DEFAULT_TITLE;
}

let current = typeof window === 'undefined' ? DEFAULT_LOGO : cached();
let currentTitle = typeof window === 'undefined' ? DEFAULT_TITLE : cachedTitle();
let currentCertBase = typeof window === 'undefined' ? DEFAULT_CERT_BASE : cachedCertBase();
let pending: Promise<void> | null = null;

function setCurrent(url: string) {
  if (url === current) return;
  current = url;
  remember(url);
  window.dispatchEvent(new Event(EVENT));
}

function setCurrentTitle(next: string) {
  const title = cleanTitle(next) || DEFAULT_TITLE;
  applyDocumentTitle(title);
  rememberTitle(title);
  if (title === currentTitle) return;
  currentTitle = title;
  window.dispatchEvent(new Event(TITLE_EVENT));
}

function setCurrentCertBase(next: string) {
  const base = cleanCertificateBase(next) || DEFAULT_CERT_BASE;
  rememberCertBase(base);
  if (base === currentCertBase) return;
  currentCertBase = base;
  window.dispatchEvent(new Event(CERT_BASE_EVENT));
}

let remoteLoaded = false;

/** À appeler au démarrage : applique tout de suite l'icône et le titre en mémoire, puis lit la base. */
export function initBranding() {
  applyDocumentTitle(currentTitle);
  try {
    const saved = localStorage.getItem(FAVICON_KEY);
    applyFavicon(isFavicon(saved) ? saved : '', current, false);
  } catch {
    applyFavicon('', current, false);
  }
  if (remoteLoaded) return;
  pending ??= fetchBranding()
    .then((remote) => {
      if (!remote) return;
      remoteLoaded = true;
      setCurrent(remote.logo);
      applyFavicon(remote.favicon, remote.logo, true);
      setCurrentTitle(remote.title);
      setCurrentCertBase(remote.certBase);
    })
    .finally(() => {
      pending = null;
    });
}

/** À appeler par l'administration après l'enregistrement d'une icône d'onglet (vide = retour à l'original). */
export function publishFavicon(favicon: string) {
  applyFavicon(isFavicon(favicon) ? favicon : '', current, true);
}

/** À appeler par l'administration après l'enregistrement d'un nouveau logo (ou le retour à l'original). */
export function publishLogo(url: string | null) {
  setCurrent(url && isLogo(url) ? url : DEFAULT_LOGO);
  try {
    const saved = localStorage.getItem(FAVICON_KEY);
    applyFavicon(isFavicon(saved) ? saved : '', current, false);
  } catch {
    applyFavicon('', current, false);
  }
}

/** À appeler par l'administration après l'enregistrement du titre du site (vide = titre d'origine). */
export function publishTitle(title: string) {
  setCurrentTitle(title);
}

/** À appeler par l'administration après modification du domaine des liens de certificat. */
export function publishCertificateBase(baseUrl: string) {
  setCurrentCertBase(baseUrl);
}

/** Découpe le titre complet sur deux lignes pour le pied de page. */
export function splitSiteTitle(title: string): { line1: string; line2: string } {
  const clean = title.trim() || DEFAULT_TITLE;
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length <= 1) return { line1: clean, line2: '' };
  const splitAt = Math.ceil(words.length / 2);
  return {
    line1: words.slice(0, splitAt).join(' '),
    line2: words.slice(splitAt).join(' '),
  };
}

/** Adresse du logo à afficher (logo choisi dans l'admin, sinon écusson d'origine). */
export function useLogoUrl(): string {
  const [url, setUrl] = useState(current);
  useEffect(() => {
    const onChange = () => setUrl(current);
    window.addEventListener(EVENT, onChange);
    initBranding();
    setUrl(current);
    return () => window.removeEventListener(EVENT, onChange);
  }, []);
  return url;
}

/** Titre courant du site (choisi dans l'admin, sinon `SITE.name`). */
export function useSiteTitle(): string {
  const [title, setTitle] = useState(currentTitle);
  useEffect(() => {
    const onChange = () => setTitle(currentTitle);
    window.addEventListener(TITLE_EVENT, onChange);
    initBranding();
    setTitle(currentTitle);
    return () => window.removeEventListener(TITLE_EVENT, onChange);
  }, []);
  return title;
}

/** Domaine de base des liens de vérification de certificats (par défaut `https://scms.panamamaritimetraining.co`). */
export function useCertificateBaseUrl(): string {
  const [base, setBase] = useState(currentCertBase);
  useEffect(() => {
    const onChange = () => setBase(currentCertBase);
    window.addEventListener(CERT_BASE_EVENT, onChange);
    initBranding();
    setBase(currentCertBase);
    return () => window.removeEventListener(CERT_BASE_EVENT, onChange);
  }, []);
  return base;
}
