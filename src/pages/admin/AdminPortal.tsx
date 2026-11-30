import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ImagePlus, RotateCcw, Save, Trash2 } from 'lucide-react';
import CertificateCard from '@/components/CertificateCard';
import PortalStage from '@/components/PortalStage';
import { saveCertificatePortalStyle } from '@/lib/admin-data';
import { prepareBackground, PhotoError } from '@/lib/image';
import {
  DEFAULT_PORTAL_STYLE,
  FOOTER_NOTE_MAX,
  LABEL_MAX,
  TITLE_MAX,
  portalBackground,
  publishPortalStyle,
  readableOn,
  sanitizePortalStyle,
  usePortalStyle,
} from '@/lib/portal-style';
import type { BgFit, CardStyle, HideableRow, LogoPosition, PortalStyle, RowKey } from '@/lib/portal-style';
import { ErrorBox, Lbl, NoticeBox } from '@/pages/admin/ui';
import { inputCls } from '@/pages/admin/ui-helpers';

// Apparence de la page publique d'un certificat. Le nom de l'école, le titre et le statut
// (« Valid certificate ») ne se modifient pas ici : ils restent fixes dans le code.

const SAMPLE = {
  full_name: 'JOHN SAMPLE DOE',
  id_masked: '••••1234',
  certificate_number: 'PMTS/BST/2026-11-43289',
  course_name: 'Basic Safety Training (BST)',
  issued_on: '2026-11-20',
};

const LABEL_FIELD = {
  name: 'label_name',
  id: 'label_id',
  number: 'label_number',
  course: 'label_course',
  date: 'label_date',
} as const satisfies Record<RowKey, keyof PortalStyle>;

const ROW_NAMES: Record<RowKey, string> = {
  name: 'Nom du participant',
  id: 'Passeport / pièce (masqué)',
  number: 'Numéro de certificat',
  course: 'Formation',
  date: 'Date de délivrance',
};

const COLORS: { key: keyof PortalStyle; label: string }[] = [
  { key: 'page_bg', label: 'Fond de la page' },
  { key: 'card_bg', label: 'Fond de la carte' },
  { key: 'header_bg', label: 'Bandeau du haut' },
  { key: 'accent', label: 'Couleur du statut (coche)' },
];

export default function AdminPortal({ email }: { email: string }) {
  const { style: saved, ready } = usePortalStyle();
  const [draft, setDraft] = useState<PortalStyle>(saved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (ready) setDraft(saved);
  }, [ready, saved]);

  const set = <K extends keyof PortalStyle>(k: K, v: PortalStyle[K]) => {
    setNotice(null);
    setDraft((d) => ({ ...d, [k]: v }));
  };

  const save = async (value: PortalStyle) => {
    setBusy(true);
    setError(null);
    try {
      const clean = sanitizePortalStyle(value);
      await saveCertificatePortalStyle(clean, email);
      publishPortalStyle(clean);
      setDraft(clean);
      setNotice('Apparence enregistrée : elle s’applique à tous les liens de certificat.');
    } catch {
      setError('Enregistrement impossible. Vérifiez votre connexion et réessayez.');
    }
    setBusy(false);
  };

  const move = (i: number, dir: -1 | 1) => {
    const order = [...draft.row_order];
    [order[i], order[i + dir]] = [order[i + dir], order[i]];
    set('row_order', order);
  };
  const toggleRow = (k: HideableRow) =>
    set('hidden_rows', draft.hidden_rows.includes(k) ? draft.hidden_rows.filter((x) => x !== k) : [...draft.hidden_rows, k]);

  const pickBackground = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      set('bg_image', await prepareBackground(file));
    } catch (e) {
      setError(e instanceof PhotoError ? e.message : 'Cette image n’a pas pu être préparée.');
    }
  };

  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      <div className="card p-6 space-y-5">
        <div>
          <h2 className="font-semibold text-white">Portail des certificats</h2>
          <p className="mt-1 text-sm text-slate-400">
            Apparence de la page qui s’ouvre avec le lien d’un certificat. C’est une page seule : ni menu, ni
            pied de page, ni coordonnées du site. Le titre, le statut « Valid certificate » et la ligne
            « Issued by {'<'}nom de l’école{'>'} » restent fixes.
          </p>
        </div>
        {error && <ErrorBox>{error}</ErrorBox>}
        {notice && <NoticeBox>{notice}</NoticeBox>}

        <div className="grid grid-cols-2 gap-4">
          {COLORS.map(({ key, label }) => (
            <Lbl key={key} label={label}>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={draft[key] as string}
                  onChange={(e) => set(key, e.target.value)}
                  className="h-10 w-12 rounded border border-[#385371] bg-transparent cursor-pointer"
                />
                <code className="text-xs text-slate-300">{draft[key] as string}</code>
              </div>
            </Lbl>
          ))}
        </div>

        <div className="space-y-3 pt-2 border-t border-[#294769]">
          <span className="block text-sm font-semibold text-white">Textes (en anglais)</span>
          <Lbl label={`Titre de la page (${TITLE_MAX} car. max.)`}>
            <input className={inputCls} maxLength={TITLE_MAX} value={draft.title} onChange={(e) => set('title', e.target.value)} />
          </Lbl>
          <Lbl label={`Texte du statut (${LABEL_MAX} car. max.)`}>
            <input className={inputCls} maxLength={LABEL_MAX} value={draft.status_text} onChange={(e) => set('status_text', e.target.value)} />
          </Lbl>
          <span className="block text-sm text-slate-300">Lignes du tableau : libellé, ordre, affichage</span>
          <p className="text-xs text-slate-500">
            Les valeurs (nom, numéro…) viennent toujours du certificat enregistré. Le nom et le numéro de
            certificat sont toujours affichés.
          </p>
          <ul className="space-y-2">
            {draft.row_order.map((k, i) => {
              const hideable = k !== 'name' && k !== 'number';
              const hidden = (draft.hidden_rows as string[]).includes(k);
              return (
                <li key={k} className="flex items-center gap-2">
                  <div className="flex flex-col">
                    <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="text-slate-300 disabled:opacity-30" aria-label="Monter">
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button type="button" disabled={i === draft.row_order.length - 1} onClick={() => move(i, 1)} className="text-slate-300 disabled:opacity-30" aria-label="Descendre">
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    className={`${inputCls} flex-1 ${hidden ? 'opacity-50' : ''}`}
                    maxLength={LABEL_MAX}
                    value={draft[LABEL_FIELD[k]]}
                    onChange={(e) => set(LABEL_FIELD[k], e.target.value)}
                    aria-label={`Libellé : ${ROW_NAMES[k]}`}
                    title={ROW_NAMES[k]}
                  />
                  {hideable ? (
                    <label className="flex items-center gap-1 text-xs text-slate-300 w-20 shrink-0">
                      <input type="checkbox" checked={!hidden} onChange={() => toggleRow(k as HideableRow)} /> Afficher
                    </label>
                  ) : (
                    <span className="text-xs text-slate-500 w-20 shrink-0">Toujours</span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="grid grid-cols-2 gap-4">
            <Lbl label="Alignement du texte">
              <select className={inputCls} value={draft.text_align} onChange={(e) => set('text_align', e.target.value as PortalStyle['text_align'])}>
                <option value="left">À gauche</option>
                <option value="center">Centré</option>
              </select>
            </Lbl>
            <Lbl label="Taille du texte">
              <select className={inputCls} value={draft.font_size} onChange={(e) => set('font_size', e.target.value as PortalStyle['font_size'])}>
                <option value="sm">Petite</option>
                <option value="md">Normale</option>
                <option value="lg">Grande</option>
              </select>
            </Lbl>
          </div>
          <p className="text-xs text-slate-500">
            La ligne « Issued by {'<'}nom de l’école{'>'} » en bas de la carte est fixe : elle indique qui a délivré le certificat.
          </p>
        </div>

        <Lbl label="Style de la carte">
          <select className={inputCls} value={draft.card_style} onChange={(e) => set('card_style', e.target.value as CardStyle)}>
            <option value="shadow">Ombre</option>
            <option value="bordered">Bordure</option>
            <option value="rounded">Coins arrondis</option>
            <option value="plain">Sans bordure ni ombre</option>
          </select>
        </Lbl>

        <div className="space-y-3">
          <span className="block text-sm text-slate-300">Transparence (pour laisser voir l’arrière-plan)</span>
          {([
            ['card_opacity', 'Tableau'],
            ['header_opacity', 'Bandeau du titre'],
          ] as const).map(([k, label]) => (
            <label key={k} className="flex items-center gap-3 text-sm text-slate-300">
              <span className="w-32 shrink-0">{label}</span>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={draft[k]}
                onChange={(e) => set(k, Number(e.target.value))}
                className="flex-1 accent-[#e1b936]"
              />
              <span className="w-24 text-right text-xs text-slate-400">
                {draft[k] === 0 ? 'transparent' : draft[k] === 100 ? 'plein' : `${draft[k]} %`}
              </span>
            </label>
          ))}
          <div className="grid grid-cols-2 gap-4">
            <Lbl label="Couleur du texte">
              <select className={inputCls} value={draft.text_color} onChange={(e) => set('text_color', e.target.value as PortalStyle['text_color'])}>
                <option value="auto">Automatique</option>
                <option value="dark">Foncé</option>
                <option value="light">Blanc</option>
              </select>
            </Lbl>
            <label className="flex items-center gap-2 text-sm text-slate-300 mt-6">
              <input type="checkbox" checked={draft.text_shadow} onChange={(e) => set('text_shadow', e.target.checked)} />
              Ombre sous le texte (lisibilité)
            </label>
          </div>
          <p className="text-xs text-slate-500">
            Avec un tableau transparent, choisissez « Foncé » ou « Blanc » selon votre image, et vérifiez dans l’aperçu que tout reste lisible.
          </p>
        </div>

        <Lbl label="Logo">
          <select className={inputCls} value={draft.logo_position} onChange={(e) => set('logo_position', e.target.value as LogoPosition)}>
            <option value="top">En haut, à gauche du titre</option>
            <option value="center">En haut, centré</option>
            <option value="watermark">En filigrane derrière la carte</option>
            <option value="none">Pas de logo</option>
          </select>
        </Lbl>

        <div className="space-y-2">
          <span className="block text-sm text-slate-300">Image d’arrière-plan de la page (facultatif)</span>
          <div className="flex flex-wrap items-center gap-3">
            <label className="btn-secondary !py-2 !px-4 text-sm cursor-pointer">
              <ImagePlus className="w-4 h-4" /> {draft.bg_image ? 'Changer l’image' : 'Choisir une image'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  pickBackground(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
            {draft.bg_image && (
              <button onClick={() => set('bg_image', '')} className="text-sm text-red-300 hover:underline inline-flex items-center gap-1">
                <Trash2 className="w-4 h-4" /> Retirer l’image
              </button>
            )}
          </div>
          {draft.bg_image && (
            <Lbl label="Affichage de l’image">
              <select className={inputCls} value={draft.bg_fit} onChange={(e) => set('bg_fit', e.target.value as BgFit)}>
                <option value="cover">Remplir toute la page</option>
                <option value="contain">Image entière, centrée</option>
                <option value="tile">Répétée en mosaïque</option>
                <option value="natural">Taille réelle de l’image (tableau posé dessus)</option>
              </select>
            </Lbl>
          )}
        </div>

        <Lbl label={`Note sous la carte (facultatif, ${FOOTER_NOTE_MAX} caractères max.)`}>
          <textarea
            className={inputCls}
            rows={3}
            maxLength={FOOTER_NOTE_MAX}
            value={draft.footer_note}
            onChange={(e) => set('footer_note', e.target.value)}
            placeholder="ex. For any question about this certificate, call +507 833-6462."
          />
        </Lbl>
        <p className="text-xs text-slate-500">Écrivez la note en anglais : elle est lue par les employeurs et les autorités.</p>

        <div className="flex flex-wrap gap-3">
          <button disabled={busy || !changed} onClick={() => save(draft)} className="btn-primary !py-2 !px-4 text-sm disabled:opacity-50">
            <Save className="w-4 h-4" /> Enregistrer
          </button>
          {changed && (
            <button disabled={busy} onClick={() => setDraft(saved)} className="btn-secondary !py-2 !px-4 text-sm">
              Annuler
            </button>
          )}
          <button
            disabled={busy}
            onClick={() => window.confirm('Revenir à l’apparence d’origine ?') && save(DEFAULT_PORTAL_STYLE)}
            className="btn-secondary !py-2 !px-4 text-sm"
          >
            <RotateCcw className="w-4 h-4" /> Apparence d’origine
          </button>
        </div>
      </div>

      <div>
        <p className="text-xs text-slate-400 mb-2">Aperçu (données fictives)</p>
        <div className="p-6 rounded-sm min-h-[32rem] flex items-center justify-center overflow-hidden" style={portalBackground(draft)}>
          <PortalStage style={draft}>
            <CertificateCard state={{ kind: 'found', cert: SAMPLE }} style={draft} />
            {draft.footer_note && (
              <p className="mt-4 text-center text-sm whitespace-pre-line" style={{ color: readableOn(draft.page_bg) }}>
                {draft.footer_note}
              </p>
            )}
          </PortalStage>
        </div>
        {draft.bg_image && draft.bg_fit === 'natural' && (
          <p className="mt-2 text-xs text-slate-500">
            L’aperçu est réduit à la largeur de cette colonne ; sur la vraie page, l’image s’affiche à sa taille réelle.
          </p>
        )}
      </div>
    </div>
  );
}
