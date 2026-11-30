import { useState } from 'react';
import { RotateCcw, Save, Upload } from 'lucide-react';
import { saveSiteLogo } from '@/lib/admin-data';
import { DEFAULT_LOGO, publishLogo, useLogoUrl } from '@/lib/branding';
import { prepareLogo, PhotoError } from '@/lib/image';
import { ErrorBox, NoticeBox } from '@/pages/admin/ui';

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
          L’icône de l’onglet du navigateur et l’image affichée quand on partage le lien du site ne changent pas :
          demandez-le si vous voulez aussi les remplacer.
        </p>
      </div>
    </div>
  );
}
