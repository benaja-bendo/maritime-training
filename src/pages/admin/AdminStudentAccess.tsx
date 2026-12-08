import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { loadAdminCatalog, listRegistrations } from '@/lib/admin-data';
import { useCertificateBaseUrl } from '@/lib/branding';
import { listSavedPedagogicalIndex } from '@/lib/pedagogy-data';
import {
  createStudentAccess,
  generateStudentCode,
  generateStudentPassword,
  indexStudentAccessKeys,
  listStudentAccessCredentials,
  listStudentAccessRecords,
  migrateLegacyStudentAccess,
  revokeStudentAccess,
  reactivateStudentAccess,
  regenerateStudentAccessToken,
  updateAssignedCourses,
  updateStudentAccessPassword,
} from '@/lib/student-access-data';
import type { Course } from '@/types';
import type { AdminRegistration } from '@/types/admin';
import type { StudentAccessRecord } from '@/types/student-access';
import { ErrorBox, Lbl, NoticeBox } from '@/pages/admin/ui';
import { inputCls } from '@/pages/admin/ui-helpers';
import { formatDays, formatHours } from '@/lib/format';

export default function AdminStudentAccess({ email }: { email: string }) {
  const scmsBaseUrl = useCertificateBaseUrl();
  const [catalog, setCatalog] = useState<Course[]>([]);
  const [registrations, setRegistrations] = useState<AdminRegistration[]>([]);
  const [pedagogyIndex, setPedagogyIndex] = useState<Record<string, unknown>>({});
  const [accessList, setAccessList] = useState<StudentAccessRecord[]>([]);
  const [credentials, setCredentials] = useState<Record<string, string>>({});

  // Formulaire d'attribution
  const [isCreating, setIsCreating] = useState(false);
  const [selectedRegRef, setSelectedRegRef] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentEmail, setStudentEmail] = useState('');
  const [studentIdNumber, setStudentIdNumber] = useState('');
  const [studentCode, setStudentCode] = useState(() => generateStudentCode());
  const [accessPassword, setAccessPassword] = useState(() => generateStudentPassword());
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [validityDays, setValidityDays] = useState<number | null>(60);
  const [notes, setNotes] = useState('');

  // Gestion des accès existants & édition
  const [editingToken, setEditingToken] = useState<string | null>(null);
  const [editCourseIds, setEditCourseIds] = useState<string[]>([]);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);
  const [copiedCredsToken, setCopiedCredsToken] = useState<string | null>(null);
  const [passwordEditToken, setPasswordEditToken] = useState<string | null>(null);
  const [passwordDraft, setPasswordDraft] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const indexedTokensRef = useRef<Set<string>>(new Set());

  // 1. Chargement des données
  const refresh = useCallback(async () => {
    try {
      const [catState, regs, pIndex, accesses, creds] = await Promise.all([
        loadAdminCatalog(),
        listRegistrations().catch(() => [] as AdminRegistration[]),
        listSavedPedagogicalIndex().catch(() => ({})),
        listStudentAccessRecords().catch(() => [] as StudentAccessRecord[]),
        listStudentAccessCredentials().catch(() => ({} as Record<string, string>)),
      ]);
      setCatalog(catState.courses);
      setRegistrations(regs);
      setPedagogyIndex(pIndex);
      setAccessList(accesses);
      setCredentials(creds);
      setError(null);

      // Indexe automatiquement les accès existants pour la connexion directe sur scms.panamamaritimetraining.co
      const toIndex = accesses.filter((a) => !indexedTokensRef.current.has(a.token));
      if (toIndex.length > 0) {
        toIndex.forEach((a) => indexedTokensRef.current.add(a.token));
        void indexStudentAccessKeys(toIndex).catch(() => {
          toIndex.forEach((a) => indexedTokensRef.current.delete(a.token));
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors du chargement des données.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // 2. Sélection automatique d'un dossier d'inscription
  const handleSelectRegistration = (regRef: string) => {
    setSelectedRegRef(regRef);
    if (!regRef) return;

    const reg = registrations.find((r) => r.reference === regRef);
    if (!reg) return;

    setStudentName(`${reg.first_names} ${reg.last_name}`.trim());
    setStudentEmail(reg.email);
    setStudentIdNumber(reg.id_number || '');
    setStudentCode(reg.reference);

    // Coche automatiquement les cours choisis par l'étudiant lors de son inscription
    const regCourseIds = (reg.courses || []).map((c) => c.id);
    setSelectedCourseIds(regCourseIds);

    setNotice(
      `Dossier ${reg.reference} sélectionné. ${regCourseIds.length} formation(s) cochée(s) automatiquement selon son inscription.`
    );
  };

  // 3. Bascule d'un cours pour le nouveau formulaire
  const toggleCourse = (cId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(cId) ? prev.filter((id) => id !== cId) : [...prev, cId]
    );
  };

  const resetForm = () => {
    setSelectedRegRef('');
    setStudentName('');
    setStudentEmail('');
    setStudentIdNumber('');
    setStudentCode(generateStudentCode());
    setAccessPassword(generateStudentPassword());
    setSelectedCourseIds([]);
    setNotes('');
  };

  // 4. Génération de l'accès sécurisé
  const handleCreateAccess = async () => {
    if (!studentName.trim() || !studentEmail.trim()) {
      setError('Veuillez renseigner le nom et l’email de l’étudiant.');
      return;
    }
    if (!accessPassword.trim()) {
      setError('Veuillez saisir ou générer un mot de passe pour cet étudiant.');
      return;
    }
    if (selectedCourseIds.length === 0) {
      setError('Veuillez cocher au moins une formation à attribuer à cet étudiant.');
      return;
    }

    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const { record, password } = await createStudentAccess(
        {
          student_name: studentName,
          student_email: studentEmail,
          student_id_number: studentIdNumber,
          registration_ref: selectedRegRef,
          student_code: studentCode,
          password: accessPassword,
          assigned_course_ids: selectedCourseIds,
          expires_in_days: validityDays,
          notes,
        },
        catalog,
        email
      );

      setNotice(
        `Accès SCMS généré pour ${record.student_name} — ID étudiant : ${record.student_code || record.student_email} · Mot de passe : ${password}`
      );
      setIsCreating(false);
      resetForm();
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible de générer l’accès étudiant.');
    }
    setSaving(false);
  };

  // 5. Liens SCMS + copie (sans /learn/<jeton> : le sous-domaine mène directement au portail)
  const scmsPortalUrl = scmsBaseUrl.replace(/\/+$/, '');
  const getFullLink = () => scmsPortalUrl;
  const getFallbackLink = () => `${window.location.origin}/scms`;

  const copyLink = (token: string) => {
    const link = getFullLink();
    navigator.clipboard.writeText(link);
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 3000);
  };

  const copyFullCredentials = (rec: StudentAccessRecord) => {
    const link = getFullLink();
    const pw = credentials[rec.token] || '(à définir)';
    const idLabel = rec.student_code ? `${rec.student_code} ou ${rec.student_email}` : rec.student_email;
    const text = [
      `Centre de formation maritime SCMS`,
      `Lien d’accès : ${link}`,
      `Nom d'utilisateur : ${idLabel}`,
      `Mot de passe : ${pw}`,
    ].join('\n');
    navigator.clipboard.writeText(text);
    setCopiedCredsToken(rec.token);
    setTimeout(() => setCopiedCredsToken(null), 3000);
  };

  // 6. Révocation / Réactivation / Régénération / Mot de passe
  const handleRevoke = async (token: string) => {
    if (!window.confirm('Voulez-vous vraiment révoquer immédiatement cet accès étudiant ?')) return;
    try {
      await revokeStudentAccess(token, email);
      setNotice(`Accès ${token} révoqué.`);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la révocation.');
    }
  };

  const handleReactivate = async (token: string) => {
    try {
      await reactivateStudentAccess(token, email);
      setNotice(`Accès ${token} réactivé.`);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la réactivation.');
    }
  };

  const handleRegenerate = async (oldToken: string) => {
    if (
      !window.confirm(
        'Cette action va invalider l’ancien lien et générer un NOUVEAU jeton d’accès pour cet étudiant. Continuer ?'
      )
    ) {
      return;
    }
    try {
      const { record, password } = await regenerateStudentAccessToken(oldToken, catalog, email);
      setNotice(`Nouveau lien généré : ${record.token} (Mot de passe : ${password}).`);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la régénération.');
    }
  };

  const saveNewPassword = async (token: string) => {
    if (!passwordDraft.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const savedPw = await updateStudentAccessPassword(token, passwordDraft, email);
      setNotice(`Mot de passe mis à jour pour ${token} : ${savedPw}`);
      setPasswordEditToken(null);
      setPasswordDraft('');
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Impossible de mettre à jour le mot de passe.');
    }
    setSaving(false);
  };

  // 7. Modification des cours attribués
  const startEditingCourses = (record: StudentAccessRecord) => {
    setEditingToken(record.token);
    setEditCourseIds([...record.assigned_course_ids]);
  };

  const saveEditedCourses = async () => {
    if (!editingToken) return;
    setSaving(true);
    try {
      await updateAssignedCourses(editingToken, editCourseIds, catalog, email);
      setNotice(`Formations attribuées mises à jour pour l’accès ${editingToken}.`);
      setEditingToken(null);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur lors de la mise à jour des cours.');
    }
    setSaving(false);
  };

  // Filtrage de la liste des accès
  const filteredAccessList = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return accessList;
    return accessList.filter(
      (a) =>
        a.student_name.toLowerCase().includes(q) ||
        a.student_email.toLowerCase().includes(q) ||
        a.token.toLowerCase().includes(q) ||
        (a.student_code && a.student_code.toLowerCase().includes(q)) ||
        (a.registration_ref && a.registration_ref.toLowerCase().includes(q))
    );
  }, [accessList, searchFilter]);

  return (
    <div className="space-y-6">
      {/* ─── BANDEAU SUPÉRIEUR ─── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#08182d] p-6 rounded-2xl border border-[#294769] shadow-md">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#e1b936] bg-[#e1b936]/10 px-3 py-1 rounded-full mb-2">
            <KeyRound className="w-3.5 h-3.5" /> Portail SCMS &amp; Liens Étudiants
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Attribution des Cours &amp; Accès Étudiant Sécurisé
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Générez l’identifiant étudiant et le mot de passe permettant d’ouvrir uniquement ses cours sur le portail <code className="text-amber-300">{scmsPortalUrl}</code>.
          </p>
        </div>

        <button
          onClick={() => {
            setIsCreating(!isCreating);
            resetForm();
          }}
          className="inline-flex items-center gap-2 btn-primary px-4 py-2.5 text-sm font-bold shadow-md self-start md:self-auto"
        >
          {isCreating ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {isCreating ? 'Fermer le formulaire' : 'Nouvelle Attribution'}
        </button>
      </div>

      {error && <ErrorBox>{error}</ErrorBox>}
      {notice && <NoticeBox>{notice}</NoticeBox>}

      {legacyTokens.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-amber-500/10 border border-amber-500/40 text-amber-200 text-sm px-4 py-3 rounded-lg">
          <span className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 mt-0.5 flex-shrink-0" />
            {legacyTokens.length} accès créé(s) avant la mise à jour laissent encore l’e-mail, le numéro de pièce et les notes lisibles par toute personne qui a le lien. La mise en conformité les déplace dans l’espace réservé au personnel, sans changer les liens.
          </span>
          <button
            onClick={handleMigrate}
            disabled={migrating}
            className="btn-primary px-3 py-2 text-xs font-bold whitespace-nowrap self-start sm:self-auto"
          >
            {migrating ? 'Mise en conformité…' : 'Mettre en conformité'}
          </button>
        </div>
      )}

      {/* ─── FORMULAIRE D'ATTRIBUTION & GÉNÉRATION DE LIEN ─── */}
      {isCreating && (
        <div className="bg-[#0e223d] p-6 rounded-2xl border border-[#e1b936]/50 shadow-xl space-y-6">
          <div className="border-b border-[#294769] pb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-amber-400" />
              Générer un nouvel accès étudiant sécurisé (SCMS)
            </h2>
            <span className="text-xs text-slate-400">Accès privé protégé par mot de passe</span>
          </div>

          {/* 1. Sélection du candidat / dossier */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              1. Informations de l’étudiant &amp; Identifiants de connexion
            </h3>

            {registrations.length > 0 && (
              <div>
                <Lbl label="Lier à un dossier d'inscription existant (coche automatiquement ses cours) :">
                  <select
                    value={selectedRegRef}
                    onChange={(e) => handleSelectRegistration(e.target.value)}
                    className={`${inputCls} w-full bg-[#08182d] font-semibold text-amber-300`}
                  >
                    <option value="">-- Saisie libre ou sélectionner une inscription reçue --</option>
                    {registrations.map((r) => (
                      <option key={r.reference} value={r.reference}>
                        [{r.reference}] {r.first_names} {r.last_name} ({r.email}) —{' '}
                        {r.courses ? r.courses.length : 0} cours demandés
                      </option>
                    ))}
                  </select>
                </Lbl>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Lbl label="Nom complet de l'étudiant *">
                <input
                  type="text"
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className={`${inputCls} w-full`}
                  placeholder="ex. Jean Dupont"
                  required
                />
              </Lbl>
              <Lbl label="Adresse e-mail (acceptée en identifiant) *">
                <input
                  type="email"
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  className={`${inputCls} w-full`}
                  placeholder="ex. etudiant@mail.com"
                  required
                />
              </Lbl>
              <Lbl label="N° Pièce d'identité / Passeport (facultatif)">
                <input
                  type="text"
                  value={studentIdNumber}
                  onChange={(e) => setStudentIdNumber(e.target.value)}
                  className={`${inputCls} w-full`}
                  placeholder="ex. 09343780"
                />
              </Lbl>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <Lbl label="Numéro d’étudiant / ID de connexion *">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    className={`${inputCls} flex-1 font-mono`}
                    placeholder="ex. SCMS-7K9F2M"
                  />
                  <button
                    type="button"
                    onClick={() => setStudentCode(generateStudentCode())}
                    className="btn-secondary !py-2 !px-3 text-xs shrink-0"
                    title="Générer un nouveau numéro étudiant"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Générer
                  </button>
                </div>
              </Lbl>
              <Lbl label="Mot de passe d’accès *">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={accessPassword}
                    onChange={(e) => setAccessPassword(e.target.value)}
                    className={`${inputCls} flex-1 font-mono`}
                    placeholder="Mot de passe fourni à l’étudiant"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setAccessPassword(generateStudentPassword())}
                    className="btn-secondary !py-2 !px-3 text-xs shrink-0"
                    title="Générer un mot de passe"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Générer
                  </button>
                </div>
              </Lbl>
            </div>
          </div>

          {/* 2. Liste des formations et sélection des cours */}
          <div className="space-y-3 pt-3 border-t border-[#294769]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  2. Formations attribuées ({selectedCourseIds.length} sélectionnée(s))
                </h3>
                <p className="text-xs text-slate-400">
                  L’étudiant n’aura accès <strong className="text-white">qu’aux cours cochés ci-dessous</strong> après connexion.
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCourseIds(catalog.map((c) => c.id))}
                  className="text-amber-300 hover:underline"
                >
                  Tout cocher
                </button>
                <span className="text-slate-500">·</span>
                <button
                  type="button"
                  onClick={() => setSelectedCourseIds([])}
                  className="text-slate-400 hover:underline"
                >
                  Tout décocher
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto p-3 bg-[#08182d] rounded-xl border border-[#294769] space-y-2">
              {catalog.map((c) => {
                const isChecked = selectedCourseIds.includes(c.id);
                const hasPedagogy = !!pedagogyIndex[c.id];

                return (
                  <label
                    key={c.id}
                    className={`flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                      isChecked
                        ? 'bg-sky-950/40 border-sky-600 text-white font-medium'
                        : 'bg-[#0e223d]/60 border-slate-800 text-slate-300 hover:bg-[#0e223d]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 flex-1 min-w-0 pr-3">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCourse(c.id)}
                        className="rounded border-slate-700 text-[#1b64b8] focus:ring-0 w-4 h-4 cursor-pointer"
                      />
                      <span className="truncate">{c.name}</span>
                      {c.imo_number && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-sky-900/60 text-sky-200">
                          IMO {c.imo_number}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      {hasPedagogy ? (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Contenu prêt
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 opacity-60">À générer</span>
                      )}
                      <span className="text-[11px] text-slate-400">
                        {c.duration_hours ? formatHours(c.duration_hours) : c.duration_days ? formatDays(c.duration_days) : ''}
                      </span>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 3. Paramètres de validité & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[#294769]">
            <div>
              <Lbl label="Durée de validité du lien d'accès">
                <select
                  value={validityDays === null ? 'unlimited' : String(validityDays)}
                  onChange={(e) =>
                    setValidityDays(e.target.value === 'unlimited' ? null : parseInt(e.target.value, 10))
                  }
                  className={`${inputCls} w-full`}
                >
                  <option value="15">15 jours</option>
                  <option value="30">30 jours (1 mois)</option>
                  <option value="60">60 jours (2 mois - recommandé)</option>
                  <option value="90">90 jours (3 mois)</option>
                  <option value="180">180 jours (6 mois)</option>
                  <option value="365">1 an (365 jours)</option>
                  <option value="unlimited">Accès permanent (illimité)</option>
                </select>
              </Lbl>
            </div>
            <div>
              <Lbl label="Notes administratives (optionnel)">
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`${inputCls} w-full`}
                  placeholder="ex. Inscription validée après versement acompte 50%"
                />
              </Lbl>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-[#294769]">
            <button
              type="button"
              onClick={() => setIsCreating(false)}
              className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleCreateAccess}
              disabled={saving}
              className="btn-primary px-6 py-2.5 text-sm font-bold flex items-center gap-2 shadow-lg"
            >
              <KeyRound className="w-4 h-4" />
              {saving ? 'Génération en cours...' : 'Générer le lien et les accès'}
            </button>
          </div>
        </div>
      )}

      {/* ─── 4. LISTE & GESTION DES ACCÈS ÉTUDIANTS GÉNÉRÉS ─── */}
      <div className="bg-[#0e223d] p-6 rounded-2xl border border-[#294769] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#294769]">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-sky-400" />
              Accès Étudiants Générés ({filteredAccessList.length})
            </h2>
            <p className="text-xs text-slate-400">
              Copiez le lien SCMS avec l’identifiant et le mot de passe pour les envoyer en privé à l’étudiant.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Rechercher par nom, email, ID, jeton..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className={`${inputCls} pl-9 w-full text-xs`}
            />
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-slate-400">Chargement des accès enregistrés...</div>
        ) : filteredAccessList.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <p className="text-slate-400 text-sm">Aucun accès étudiant trouvé.</p>
            <button
              onClick={() => setIsCreating(true)}
              className="text-xs text-amber-300 hover:underline"
            >
              + Créer un premier accès étudiant
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAccessList.map((rec) => {
              const link = getFullLink();
              const fallback = getFallbackLink();
              const isCopied = copiedToken === rec.token;
              const isCredsCopied = copiedCredsToken === rec.token;
              const isEditing = editingToken === rec.token;
              const savedPassword = credentials[rec.token];

              return (
                <div
                  key={rec.token}
                  className={`p-5 rounded-xl border transition-all ${
                    rec.status === 'revoked'
                      ? 'bg-[#08182d]/60 border-red-900/40 opacity-70'
                      : rec.status === 'expired'
                      ? 'bg-[#08182d]/60 border-amber-900/40 opacity-80'
                      : 'bg-[#08182d] border-[#294769]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                    {/* Informations étudiant & identifiants */}
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-bold text-white text-base">{rec.student_name}</span>
                        <span className="text-xs text-slate-300">({rec.student_email})</span>

                        {rec.student_code && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-950 text-indigo-200 border border-indigo-800">
                            ID : {rec.student_code}
                          </span>
                        )}

                        {rec.registration_ref && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800">
                            Dossier : {rec.registration_ref}
                          </span>
                        )}

                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                            rec.status === 'active'
                              ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30'
                              : rec.status === 'revoked'
                              ? 'bg-red-500/10 text-red-300 border border-red-500/30'
                              : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {rec.status === 'active' ? 'Actif' : rec.status === 'revoked' ? 'Révoqué' : 'Expiré'}
                        </span>
                      </div>

                      {/* Lien SCMS principal + secours */}
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <code className="text-xs font-mono text-amber-300 bg-[#0e223d] px-2.5 py-1 rounded border border-[#294769] select-all break-all">
                          {link}
                        </code>

                        <button
                          onClick={() => copyLink(rec.token)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold transition-colors ${
                            isCopied
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                          }`}
                          title="Copier le lien SCMS"
                        >
                          {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {isCopied ? 'Copié !' : 'Copier le lien'}
                        </button>

                        <button
                          onClick={() => copyFullCredentials(rec)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold transition-colors ${
                            isCredsCopied
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#1b64b8] hover:bg-[#155198] text-white'
                          }`}
                          title="Copier le message prêt à envoyer (Lien + Identifiant + Mot de passe)"
                        >
                          {isCredsCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {isCredsCopied ? 'Accès copiés !' : 'Copier lien + identifiants'}
                        </button>

                        <a
                          href={fallback}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs text-sky-300 hover:text-white bg-sky-950/60 hover:bg-sky-900/60 border border-sky-800/60"
                          title="Tester la page de connexion dans un nouvel onglet"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Tester
                        </a>
                      </div>

                      {/* Identifiants & mot de passe */}
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                        <span>
                          Identifiant accepté : <strong className="text-white">{rec.student_code || rec.student_email}</strong>
                          {rec.student_code && rec.student_email ? ` / ${rec.student_email}` : ''}
                        </span>
                        <span>·</span>
                        <span>
                          Mot de passe :{' '}
                          {savedPassword ? (
                            <code className="font-mono text-emerald-300 bg-[#0e223d] px-2 py-0.5 rounded border border-[#294769]">
                              {savedPassword}
                            </code>
                          ) : (
                            <span className="text-amber-300">
                              {rec.password_hash ? 'Défini (non visible localement)' : 'Aucun mot de passe défini'}
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (passwordEditToken === rec.token) {
                              setPasswordEditToken(null);
                            } else {
                              setPasswordEditToken(rec.token);
                              setPasswordDraft(savedPassword || generateStudentPassword());
                            }
                          }}
                          className="text-sky-300 hover:underline"
                        >
                          {passwordEditToken === rec.token ? 'Fermer' : 'Définir / changer le mot de passe'}
                        </button>
                      </div>

                      {passwordEditToken === rec.token && (
                        <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-[#0e223d] border border-[#294769]">
                          <input
                            type="text"
                            value={passwordDraft}
                            onChange={(e) => setPasswordDraft(e.target.value)}
                            placeholder="Nouveau mot de passe"
                            className={`${inputCls} !py-1.5 !px-3 text-xs font-mono max-w-[14rem]`}
                          />
                          <button
                            type="button"
                            onClick={() => setPasswordDraft(generateStudentPassword())}
                            className="btn-secondary !py-1.5 !px-2.5 text-xs"
                          >
                            <RefreshCw className="w-3 h-3" /> Générer
                          </button>
                          <button
                            type="button"
                            disabled={saving || !passwordDraft.trim()}
                            onClick={() => saveNewPassword(rec.token)}
                            className="btn-primary !py-1.5 !px-3 text-xs disabled:opacity-50"
                          >
                            Enregistrer
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Actions de gestion */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        onClick={() => startEditingCourses(rec)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0e223d] text-slate-200 hover:bg-slate-800 border border-[#294769]"
                      >
                        Modifier les cours ({rec.assigned_course_ids.length})
                      </button>

                      <button
                        onClick={() => handleRegenerate(rec.token)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0e223d] text-amber-300 hover:bg-slate-800 border border-[#294769] flex items-center gap-1"
                        title="Invalide l'ancien lien et en génère un nouveau"
                      >
                        <RefreshCw className="w-3 h-3" /> Régénérer
                      </button>

                      {rec.status === 'active' ? (
                        <button
                          onClick={() => handleRevoke(rec.token)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-400 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30"
                          title="Désactiver immédiatement cet accès"
                        >
                          Révoquer
                        </button>
                      ) : (
                        <button
                          onClick={() => handleReactivate(rec.token)}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30"
                        >
                          Réactiver
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Badges des cours attribués */}
                  <div className="mt-3 pt-3 border-t border-[#294769]/60 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-slate-400">Formations autorisées :</span>
                    {rec.assigned_courses && rec.assigned_courses.length > 0 ? (
                      rec.assigned_courses.map((c) => (
                        <span
                          key={c.course_id}
                          className="text-[11px] px-2 py-0.5 rounded bg-[#0e223d] text-slate-200 border border-[#294769]"
                        >
                          {c.course_name}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-red-400">Aucun cours attribué</span>
                    )}
                  </div>

                  {/* Mode édition inline des cours attribués */}
                  {isEditing && (
                    <div className="mt-4 p-4 rounded-xl bg-[#0e223d] border border-sky-600/60 space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xs font-bold text-white uppercase">
                          Modifier les formations autorisées pour {rec.student_name} :
                        </span>
                        <button
                          onClick={() => setEditingToken(null)}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="max-h-48 overflow-y-auto space-y-1 p-2 bg-[#08182d] rounded-lg border border-[#294769]">
                        {catalog.map((c) => {
                          const isChecked = editCourseIds.includes(c.id);
                          return (
                            <label
                              key={c.id}
                              className="flex items-center gap-2 p-1.5 rounded text-xs text-slate-300 hover:bg-[#0e223d] cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() =>
                                  setEditCourseIds((prev) =>
                                    prev.includes(c.id)
                                      ? prev.filter((id) => id !== c.id)
                                      : [...prev, c.id]
                                  )
                                }
                                className="rounded border-slate-700 text-[#1b64b8]"
                              />
                              <span className="truncate">{c.name}</span>
                            </label>
                          );
                        })}
                      </div>

                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => setEditingToken(null)}
                          className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                        >
                          Annuler
                        </button>
                        <button
                          onClick={saveEditedCourses}
                          disabled={saving}
                          className="btn-primary text-xs !py-1.5 !px-4"
                        >
                          {saving ? 'Enregistrement...' : 'Enregistrer la sélection'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
