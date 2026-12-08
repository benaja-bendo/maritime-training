import { useEffect, useState } from 'react';
import { RotateCcw, Save, Type, Upload } from 'lucide-react';
import { saveSiteFavicon, saveSiteLogo, saveSiteTitle } from '@/lib/admin-data';
import {
  DEFAULT_LOGO,
  DEFAULT_TITLE,
  publishFavicon,
  publishLogo,
  publishTitle,
  useLogoUrl,
  useSiteTitle,
} from '@/lib/branding';
import { prepareFavicon, prepareLogo, PhotoError } from '@/lib/image';
import { ErrorBox, NoticeBox } from '@/pages/admin/ui';
import { inputCls } from '@/pages/admin/ui-helpers';

// Logo du site : remplacé partout (en-tête, pied de page, admin, page de certificat).
// L'icône d'onglet (favicon) et l'image de partage restent les fichiers d'origine.
export default function AdminLogo({ email }: { email: string }) {
  const current = useLogoUrl();
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setNotice(null);
    try {
      setDraft(await prepareLogo(file));
    } catch (e) {
      setError(e instanceof PhotoError ? e.message : 'Cette image n’a pas pu être préparée.');
    }
  };

  const save = async (value: string) => {
    setBusy(true);
    setError(null);
    try {
      await saveSiteLogo(value, email);
      publishLogo(value || null);
      setDraft(null);
      setNotice(value ? 'Nouveau logo enregistré : il est visible sur tout le site.' : 'Le logo d’origine est rétabli.');
    } catch {
      setError('Enregistrement impossible. Vérifiez votre connexion et réessayez.');
    }
    setBusy(false);
  };

  const preview = draft ?? current;

  return (
    <div className="max-w-2xl space-y-5">
      <div className="card p-6 space-y-5">
        <div>
          <h2 className="font-semibold text-white">Logo du site</h2>
          <p className="mt-1 text-sm text-slate-400">
            Le logo choisi remplace l’écusson partout : en-tête, pied de page, espace admin et pages de certificat.
            Formats : PNG (de préférence avec fond transparent), JPG, WebP ou SVG. L’image est réduite automatiquement.
          </p>
        </div>

        {error && <ErrorBox>{error}</ErrorBox>}
        {notice && <NoticeBox>{notice}</NoticeBox>}

        <div className="flex flex-wrap items-center gap-6">
          <div className="flex flex-col items-center gap-2">
            <div className="w-36 h-36 rounded-full bg-white flex items-center justify-center overflow-hidden ring-4 ring-[#e1b936]">
              <img src={preview} alt="Aperçu du logo" className="max-h-[78%] max-w-[78%] object-contain" />
            </div>
            <span className="text-xs text-slate-400">Sur fond blanc</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="w-36 h-36 rounded-sm bg-[#1a5aa6] flex items-center justify-center overflow-hidden">
              <img src={preview} alt="" className="max-h-[70%] max-w-[70%] object-contain" />
            </div>
            <span className="text-xs text-slate-400">Sur fond bleu</span>
          </div>
        </div>
        {draft && <p className="text-xs text-amber-300">Aperçu : ce logo n’est pas encore enregistré.</p>}

        <div className="flex flex-wrap gap-3">
          <label className="btn-secondary !py-2 !px-4 text-sm cursor-pointer">
            <Upload className="w-4 h-4" /> Choisir une image
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                pick(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <button disabled={busy || !draft} onClick={() => draft && save(draft)} className="btn-primary !py-2 !px-4 text-sm disabled:opacity-50">
            <Save className="w-4 h-4" /> Enregistrer
          </button>
          {draft && (
            <button disabled={busy} onClick={() => setDraft(null)} className="btn-secondary !py-2 !px-4 text-sm">
              Annuler
            </button>
          )}
          {!draft && current !== DEFAULT_LOGO && (
            <button
              disabled={busy}
              onClick={() => window.confirm('Revenir au logo d’origine ?') && save('')}
              className="btn-secondary !py-2 !px-4 text-sm"
            >
              <RotateCcw className="w-4 h-4" /> Revenir au logo d’origine
            </button>
          )}
        </div>

        <p className="text-xs text-slate-500">
          L’image affichée quand on partage le lien du site (WhatsApp, Facebook…) ne change pas : demandez-le si
          vous voulez aussi la remplacer.
        </p>
      </div>

      <TitleCard email={email} />
      <FaviconCard email={email} />
    </div>
  );
}

// Titre du site (onglet du navigateur, en-tête, pied de page et pages publiques).
function TitleCard({ email }: { email: string }) {
  const current = useSiteTitle();
  const [draft, setDraft] = useState(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setDraft(current);
  }, [current]);

  const cleaned = draft.trim();
  const dirty = cleaned !== current;

  const save = async (value: string) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await saveSiteTitle(value, email);
      publishTitle(value);
      setNotice(value ? 'Nouveau titre enregistré : il est visible sur tout le site.' : 'Le titre d’origine est rétabli.');
    } catch {
      setError('Enregistrement impossible. Vérifiez votre connexion et réessayez.');
    }
    setBusy(false);
  };

  return (
    <div className="card p-6 space-y-4">
      <div>
        <h2 className="font-semibold text-white flex items-center gap-2">
          <Type className="w-4 h-4 text-[#e1b936]" /> Modifier le nom du site web
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Le nom choisi remplace celui affiché dans l’onglet du navigateur, l’en-tête, le pied de page et les
          pages publiques (y compris « Issued by … » sur la vérification des certificats).
        </p>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      {notice && <NoticeBox>{notice}</NoticeBox>}
      <label className="block">
        <span className="block text-xs font-medium text-slate-300 mb-1">Nom du site web</span>
        <input
          type="text"
          maxLength={120}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setNotice(null);
          }}
          placeholder={DEFAULT_TITLE}
          className={inputCls}
        />
      </label>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy || !dirty || !cleaned}
          onClick={() => cleaned && save(cleaned)}
          className="btn-primary !py-2 !px-4 text-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" /> Enregistrer
        </button>
        {dirty && (
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setDraft(current);
              setError(null);
              setNotice(null);
            }}
            className="btn-secondary !py-2 !px-4 text-sm"
          >
            Annuler
          </button>
        )}
        {current !== DEFAULT_TITLE && (
          <button
            type="button"
            disabled={busy}
            onClick={() => window.confirm('Revenir au titre d’origine ?') && save('')}
            className="btn-secondary !py-2 !px-4 text-sm"
          >
            <RotateCcw className="w-4 h-4" /> Titre d’origine
          </button>
        )}
      </div>
    </div>
  );
}

// Icône de l'onglet du navigateur (favicon).
function FaviconCard({ email }: { email: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setNotice(null);
    try {
      setDraft(await prepareFavicon(file));
    } catch (e) {
      setError(e instanceof PhotoError ? e.message : 'Cette image n’a pas pu être préparée.');
    }
  };

  const save = async (value: string) => {
    setBusy(true);
    setError(null);
    try {
      await saveSiteFavicon(value, email);
      publishFavicon(value);
      setDraft(null);
      setNotice(
        value
          ? 'Nouvelle icône enregistrée. Certains navigateurs gardent l’ancienne quelques heures en mémoire.'
          : 'L’icône d’origine est rétablie.',
      );
    } catch {
      setError('Enregistrement impossible. Vérifiez votre connexion et réessayez.');
    }
    setBusy(false);
  };

  return (
    <div className="card p-6 space-y-4">
      <div>
        <h2 className="font-semibold text-white">Icône de l’onglet (favicon)</h2>
        <p className="mt-1 text-sm text-slate-400">
          La petite image affichée dans l’onglet du navigateur. Choisissez une image carrée et simple (elle est
          affichée en tout petit) ; elle est recadrée au centre et réduite automatiquement. Sans icône choisie, le
          logo du site est utilisé.
        </p>
      </div>
      {error && <ErrorBox>{error}</ErrorBox>}
      {notice && <NoticeBox>{notice}</NoticeBox>}
      {draft && (
        <div className="flex items-center gap-4">
          <img src={draft} alt="Aperçu de l’icône" className="w-16 h-16 rounded-sm bg-white p-1" />
          <img src={draft} alt="" className="w-4 h-4" />
          <span className="text-xs text-amber-300">Aperçu (grande taille et taille réelle) : pas encore enregistrée.</span>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <label className="btn-secondary !py-2 !px-4 text-sm cursor-pointer">
          <Upload className="w-4 h-4" /> Choisir une image
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
        <button disabled={busy || !draft} onClick={() => draft && save(draft)} className="btn-primary !py-2 !px-4 text-sm disabled:opacity-50">
          <Save className="w-4 h-4" /> Enregistrer
        </button>
        <button
          disabled={busy}
          onClick={() => window.confirm('Revenir à l’icône d’origine ?') && save('')}
          className="btn-secondary !py-2 !px-4 text-sm"
        >
          <RotateCcw className="w-4 h-4" /> Icône d’origine
        </button>
      </div>
    </div>
  );
}
