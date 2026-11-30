import { useEffect, useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import CertificateCard from '@/components/CertificateCard';
import { saveCertificatePortalStyle } from '@/lib/admin-data';
import {
  DEFAULT_PORTAL_STYLE,
  FOOTER_NOTE_MAX,
  publishPortalStyle,
  readableOn,
  sanitizePortalStyle,
  usePortalStyle,
} from '@/lib/portal-style';
import type { CardStyle, LogoPosition, PortalStyle } from '@/lib/portal-style';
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

  const changed = JSON.stringify(draft) !== JSON.stringify(saved);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
      <div className="card p-6 space-y-5">
        <div>
          <h2 className="font-semibold text-white">Portail des certificats</h2>
          <p className="mt-1 text-sm text-slate-400">
            Apparence de la page qui s’ouvre avec le lien d’un certificat. Le nom de l’école, le titre et le
            statut « Valid certificate » restent fixes.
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

        <Lbl label="Style de la carte">
          <select className={inputCls} value={draft.card_style} onChange={(e) => set('card_style', e.target.value as CardStyle)}>
            <option value="shadow">Ombre</option>
            <option value="bordered">Bordure</option>
            <option value="rounded">Coins arrondis</option>
          </select>
        </Lbl>

        <Lbl label="Position du logo">
          <select className={inputCls} value={draft.logo_position} onChange={(e) => set('logo_position', e.target.value as LogoPosition)}>
            <option value="top">En haut, à gauche du nom</option>
            <option value="center">En haut, centré</option>
            <option value="watermark">En filigrane derrière la carte</option>
          </select>
        </Lbl>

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
        <div className="p-6 rounded-sm" style={{ backgroundColor: draft.page_bg }}>
          <CertificateCard state={{ kind: 'found', cert: SAMPLE }} style={draft} />
          {draft.footer_note && (
            <p className="mt-4 text-center text-sm whitespace-pre-line" style={{ color: readableOn(draft.page_bg) }}>
              {draft.footer_note}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
