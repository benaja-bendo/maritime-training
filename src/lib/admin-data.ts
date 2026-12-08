import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  runTransaction,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { COURSES } from '@/data/courses';
import { getDb } from '@/lib/firebase';
import { describeChanges as describeCatalogChanges, parseCourses, resetCatalogCache } from '@/lib/catalog';
import { emptyStudent, missingForPublish, newCertificate } from '@/lib/certificates';
import type { RenumberChange } from '@/lib/certificates';
import { lookupKey, normalizeIdentifier, todayInPanama } from '@/lib/verification';
import { sanitizePortalStyle } from '@/lib/portal-style';
import { CERTIFICATE_LINK_BASE } from '@/config/site';
import { cleanCertificateBase } from '@/lib/branding';
import type { PortalStyle } from '@/lib/portal-style';
import type { VerificationMethod } from '@/lib/verification';
import type { Course } from '@/types';
import type {
  AdminCertificate,
  AdminMessage,
  AdminRegistration,
  AdminStudent,
  AuditEntry,
  RegistrationPayments,
  RegistrationStatus,
} from '@/types/admin';

// Accès aux données de l'espace d'administration. Les règles Firestore font foi : sans
// compte autorisé, aucune de ces lectures ou écritures n'aboutit.

const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const num = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const iso = (v: unknown): string => (v instanceof Timestamp ? v.toDate().toISOString() : '');

// ---------- Certificats ----------

export { emptyStudent, newCertificate, missingForPublish };

// ---------- Dossiers ----------

function toStudent(id: string, d: Record<string, unknown>): AdminStudent {
  const certs = Array.isArray(d.certificates) ? d.certificates : [];
  return {
    id,
    student_code: str(d.student_code),
    full_name: str(d.full_name),
    national_id: str(d.national_id),
    passport: str(d.passport),
    nationality: str(d.nationality),
    photo_data_url: str(d.photo_data_url),
    notes: str(d.notes),
    certificates: certs.map((raw) => {
      const c = (raw ?? {}) as Record<string, unknown>;
      const status = c.status === 'published' || c.status === 'revoked' ? c.status : 'draft';
      const mode = c.mode === 'in_person' || c.mode === 'online' || c.mode === 'blended' ? c.mode : '';
      return {
        id: str(c.id) || crypto.randomUUID(),
        course_name: str(c.course_name),
        imo_number: str(c.imo_number) || null,
        certificate_number: str(c.certificate_number),
        completed_on: str(c.completed_on),
        valid_until: str(c.valid_until),
        session_start: str(c.session_start),
        session_end: str(c.session_end),
        mode,
        result: c.result === 'passed' ? 'passed' : '',
        assessor: str(c.assessor),
        status,
        revoked_reason: str(c.revoked_reason),
        published_by: str(c.published_by),
        published_on: str(c.published_on),
        bundle: str(c.bundle),
        link_token: str(c.link_token),
        custom_link_url: str(c.custom_link_url),
        link_aliases: Array.isArray(c.link_aliases) ? (c.link_aliases as unknown[]).map(str).filter(Boolean) : [],
        previous_number: str(c.previous_number),
      } satisfies AdminCertificate;
    }),
  };
}

export async function listAdminStudents(): Promise<AdminStudent[]> {
  const snap = await getDocs(query(collection(getDb(), 'admin_students'), orderBy('full_name')));
  return snap.docs.map((d) => toStudent(d.id, d.data()));
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newStudentCode = () =>
  'STU-' +
  Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => CODE_ALPHABET[b % 32]).join('');

// Jeton du lien public d'un certificat : 24 caractères aléatoires (~143 bits), impossible à deviner.
const TOKEN_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const newLinkToken = () => {
  const out: string[] = [];
  while (out.length < 24) {
    for (const b of crypto.getRandomValues(new Uint8Array(32))) {
      if (b < 248 && out.length < 24) out.push(TOKEN_ALPHABET[b % 62]); // 248 = 4 × 62 : pas de biais
    }
  }
  return out.join('');
};

// Certificats publiés regroupés par lien : un BST (modules au même numéro et au même `bundle`)
// forme un seul groupe ; tout autre certificat est seul dans son groupe.
function linkGroups(certs: AdminCertificate[]): AdminCertificate[][] {
  const groups = new Map<string, AdminCertificate[]>();
  for (const c of certs) {
    if (c.status !== 'published') continue;
    const key = c.bundle && c.certificate_number ? `b|${c.bundle}|${c.certificate_number}` : `c|${c.id}`;
    groups.set(key, [...(groups.get(key) ?? []), c]);
  }
  return [...groups.values()];
}

/** Donne un jeton à chaque groupe publié ; dans un BST, un seul jeton commun (les anciens deviennent des alias). */
function assignLinkTokens(certs: AdminCertificate[]): void {
  for (const group of linkGroups(certs)) {
    const primary = group.find((c) => c.link_token)?.link_token || newLinkToken();
    for (const c of group) {
      if (c.link_token && c.link_token !== primary && !c.link_aliases.includes(c.link_token)) {
        c.link_aliases = [...c.link_aliases, c.link_token];
      }
      c.link_token = primary;
    }
  }
}

/** Vrai si le dossier a un certificat publié sans lien, ou un BST dont les modules n'ont pas encore un lien commun. */
export function needsLinkUpdate(s: AdminStudent): boolean {
  return linkGroups(s.certificates).some((g) => g.some((c) => !c.link_token || c.link_token !== g[0].link_token));
}

// Retourne le numéro de pièce complet sans masquage (demande du client).
export function maskIdentifier(v: string): string {
  return v.trim();
}

export const certificateLinkUrl = (token: string, base: string = CERTIFICATE_LINK_BASE) =>
  `${(base || CERTIFICATE_LINK_BASE).replace(/\/+$/, '')}/certificate/${token}`;
/** Même lien sur le domaine principal (secours tant que scms.panamamaritimetraining.co n'est pas branché). */
export const certificateFallbackUrl = (token: string) => `${window.location.origin}/certificate/${token}`;

function describeChanges(prev: AdminStudent | null, next: AdminStudent): string {
  const parts: string[] = [];
  if (!prev) parts.push(`création de la fiche « ${next.full_name} »`);
  else if (
    prev.full_name !== next.full_name ||
    prev.national_id !== next.national_id ||
    prev.passport !== next.passport ||
    prev.nationality !== next.nationality ||
    prev.photo_data_url !== next.photo_data_url ||
    prev.notes !== next.notes
  ) {
    parts.push('modification de la fiche');
  }
  const before = new Map((prev?.certificates ?? []).map((c) => [c.id, c]));
  for (const c of next.certificates) {
    const old = before.get(c.id);
    const label = `« ${c.course_name} »${c.certificate_number ? ` n° ${c.certificate_number}` : ''}`;
    if (!old) parts.push(`ajout du brouillon ${label}`);
    else if (old.status !== c.status) {
      if (c.status === 'published') parts.push(`PUBLICATION ${label}`);
      else if (c.status === 'revoked') parts.push(`RÉVOCATION ${label} : ${c.revoked_reason}`);
    } else if (JSON.stringify(old) !== JSON.stringify(c)) {
      parts.push(`${c.status === 'published' ? 'MODIFICATION du certificat publié' : 'modification du brouillon'} ${label}`);
    }
    before.delete(c.id);
  }
  for (const c of before.values()) {
    const l = `« ${c.course_name} »${c.certificate_number ? ` n° ${c.certificate_number}` : ''}`;
    parts.push(c.status === 'draft' ? `suppression du brouillon ${l}` : `SUPPRESSION du certificat ${c.status === 'published' ? 'publié' : 'révoqué'} ${l}`);
  }
  return (parts.join(' ; ') || 'enregistrement sans changement').slice(0, 1900);
}

// Enregistre le dossier de travail et, s'il contient au moins un certificat publié ou
// révoqué, sa version publique et ses clés de recherche. Le tout dans un seul lot, avec
// son entrée de journal.
export async function saveAdminStudent(
  next: AdminStudent,
  prev: AdminStudent | null,
  actor: string,
  action = 'certificats',
): Promise<AdminStudent> {
  const db = getDb();
  const full_name = next.full_name.trim();
  if (!full_name) throw new Error('Le nom complet est obligatoire.');
  const ident = { national_id: next.national_id.trim(), passport: next.passport.trim() };
  if (!normalizeIdentifier(ident.national_id) && !normalizeIdentifier(ident.passport)) {
    throw new Error('Renseignez au moins un numéro de carte d’identité ou de passeport.');
  }
  for (const [label, v] of [['carte d’identité', ident.national_id], ['passeport', ident.passport]] as const) {
    if (v && normalizeIdentifier(v).length < 4) throw new Error(`Numéro de ${label} trop court (4 caractères minimum).`);
  }

  const before = new Map((prev?.certificates ?? []).map((c) => [c.id, c]));
  const today = todayInPanama();
  const stamped = next.certificates.map((c) => {
    const old = before.get(c.id);
    if (old && old.status !== 'draft') {
      // Un certificat publié reste modifiable (les mêmes contrôles qu'à la publication s'appliquent) ;
      // un certificat révoqué ne change plus. Chaque modification est inscrite au journal.
      if (c.status === 'published' && old.status === 'published') {
        const missing = missingForPublish(c, today);
        if (missing.length) {
          throw new Error(`« ${c.course_name} » ne peut pas être enregistré : ${missing.join(', ')}.`);
        }
        return { ...c, published_by: old.published_by, published_on: old.published_on };
      }
      if (c.status === 'revoked' && old.status === 'published') {
        if (!c.revoked_reason.trim()) throw new Error('Indiquez le motif de la révocation.');
        return { ...old, status: 'revoked' as const, revoked_reason: c.revoked_reason.trim() };
      }
      return old;
    }
    if (c.status === 'revoked') throw new Error('Seul un certificat publié peut être révoqué.');
    if (c.status === 'published') {
      const missing = missingForPublish(c, today);
      if (missing.length) {
        throw new Error(`« ${c.course_name} » ne peut pas être publié : ${missing.join(', ')}.`);
      }
      return { ...c, published_by: actor, published_on: today };
    }
    return c;
  }).map((c) => {
    const customUrl = (c.custom_link_url ?? '').trim();
    if (customUrl && !/^https:\/\/.+/i.test(customUrl)) {
      throw new Error(`« ${c.course_name} » : le lien personnalisé doit commencer par https://.`);
    }
    return { ...c, custom_link_url: customUrl, link_aliases: [...(c.link_aliases ?? [])] };
  }); // copies : prev reste intact
  assignLinkTokens(stamped);

  const id = next.id || doc(collection(db, 'admin_students')).id;
  const code = next.student_code.trim() || newStudentCode();
  const merged: AdminStudent = { ...next, id, full_name, student_code: code, ...ident, certificates: stamped };

  // Une fiche déjà publique reste écrite (même sans certificat) pour que ses anciens certificats disparaissent.
  const isPublic =
    merged.certificates.some((c) => c.status !== 'draft') ||
    (prev?.certificates ?? []).some((c) => c.status !== 'draft');
  const wanted = isPublic
    ? await Promise.all(
        (
          [
            ['student_code', code],
            ['national_id', ident.national_id],
            ['passport', ident.passport],
            ...merged.certificates
              .filter((c) => c.status === 'published' && c.certificate_number)
              .map((c) => ['certificate_number', c.certificate_number] as const),
          ] as const
        )
          .filter(([, v]) => normalizeIdentifier(v))
          .map(async ([method, v]) => ({ hash: await lookupKey(method as VerificationMethod, v) })),
      )
    : [];
  // Un numéro partagé (BST : 4 modules) ne donne qu'une clé.
  const seenHash = new Set<string>();
  const wantedUnique = wanted.filter((w) => !seenHash.has(w.hash) && seenHash.add(w.hash));

  // Chaque clé doit pointer vers ce dossier ou être libre.
  const missingKeys: string[] = [];
  for (const { hash } of wantedUnique) {
    const snap = await getDoc(doc(db, 'certificate_keys', hash));
    if (snap.exists() && snap.data().student_id !== id) {
      throw new Error('Un de ces numéros est déjà associé à un autre dossier.');
    }
    if (!snap.exists()) missingKeys.push(hash);
  }
  // Clés devenues obsolètes (numéro corrigé).
  const obsolete: string[] = [];
  if (prev && (await getDoc(doc(db, 'students', id))).exists()) {
    const old = await Promise.all(
      (
        [
          ['student_code', prev.student_code],
          ['national_id', prev.national_id],
          ['passport', prev.passport],
          ...(prev.certificates ?? [])
            .filter((c) => c.status !== 'draft' && c.certificate_number)
            .map((c) => ['certificate_number', c.certificate_number] as const),
        ] as const
      )
        .filter(([, v]) => normalizeIdentifier(v))
        .map(async ([method, v]) => lookupKey(method as VerificationMethod, v)),
    );
    const keep = new Set(wantedUnique.map((w) => w.hash));
    obsolete.push(...old.filter((h) => !keep.has(h)));
  }

  const auditRef = doc(collection(db, 'audit_log'));
  const batch = writeBatch(db);
  batch.set(auditRef, {
    actor,
    action,
    student_id: id,
    detail: describeChanges(prev, merged),
    at: serverTimestamp(),
  });
  const { id: _omit, ...fields } = merged; // eslint-disable-line @typescript-eslint/no-unused-vars
  batch.set(doc(db, 'admin_students', id), {
    ...fields,
    audit_id: auditRef.id,
    updated_by: actor,
    updated_at: serverTimestamp(),
  });
  if (isPublic) {
    batch.set(doc(db, 'students', id), {
      student_code: code,
      full_name,
      // Photo affichée sur le portail de vérification (accord du client, 2026-11-12).
      photo_data_url: merged.photo_data_url || null,
      // Les certificats révoqués ne sont plus publiés : le portail ne les montre pas.
      certificates: merged.certificates
        .filter((c) => c.status === 'published')
        .map((c) => ({
          course_name: c.course_name,
          imo_number: c.imo_number,
          certificate_number: c.certificate_number || null,
          completed_on: c.completed_on,
          valid_until: c.valid_until || null,
          revoked: c.status === 'revoked',
          bundle: c.bundle || null,
        })),
      audit_id: auditRef.id,
      updated_at: serverTimestamp(),
    });
    for (const hash of missingKeys) {
      batch.set(doc(db, 'certificate_keys', hash), { student_id: id, audit_id: auditRef.id });
    }
    batch.set(doc(db, 'site_status', 'verification'), { open: true, updated_at: serverTimestamp() });
  }
  for (const hash of obsolete) batch.delete(doc(db, 'certificate_keys', hash));

  // Liens publics par certificat : écrits pour chaque certificat publié, retirés dès qu'un
  // certificat est révoqué, supprimé ou perd son jeton. Numéro de pièce complet affiché.
  // BST : les 4 modules (même numéro) partagent un seul lien, qui affiche les 4 formations.
  // Les anciens jetons propres à un module (link_aliases) restent valides et montrent le groupe.
  const fullId = (ident.passport || ident.national_id).trim();
  const liveTokens = new Set<string>();
  for (const group of linkGroups(merged.certificates)) {
    const first = group[0];
    const dates = new Set(group.map((c) => c.completed_on));
    const isBundle = group.length > 1;
    const data = {
      full_name,
      id_masked: fullId,
      certificate_number: first.certificate_number,
      course_name: isBundle ? first.bundle : first.course_name,
      courses: isBundle
        ? group.map((c) => (dates.size > 1 ? `${c.course_name} (${c.completed_on})` : c.course_name).slice(0, 120))
        : [],
      issued_on: group.map((c) => c.completed_on).sort()[0],
      audit_id: auditRef.id,
      updated_at: serverTimestamp(),
    };
    const tokens = new Set(group.flatMap((c) => [c.link_token, ...c.link_aliases]).filter(Boolean));
    for (const t of tokens) {
      liveTokens.add(t);
      batch.set(doc(db, 'certificate_links', t), data);
    }
  }
  for (const c of prev?.certificates ?? []) {
    for (const t of [c.link_token, ...(c.link_aliases ?? [])]) {
      if (t && !liveTokens.has(t)) batch.delete(doc(db, 'certificate_links', t));
    }
  }
  await batch.commit();
  return merged;
}

// Passage des numéros existants au nouveau format (plan calculé par planRenumbering).
// Un enregistrement par dossier, journalisé ; l'ancien numéro est gardé dans previous_number.
// Les jetons des liens ne changent pas : les QR codes déjà imprimés restent valables.
export async function applyRenumbering(
  changes: RenumberChange[],
  students: AdminStudent[],
  actor: string,
): Promise<number> {
  const byStudent = new Map<string, Map<string, RenumberChange>>();
  for (const ch of changes) {
    const m = byStudent.get(ch.studentId) ?? new Map<string, RenumberChange>();
    for (const id of ch.certIds) m.set(id, ch);
    byStudent.set(ch.studentId, m);
  }
  let done = 0;
  for (const s of students) {
    const m = byStudent.get(s.id);
    if (!m) continue;
    const next: AdminStudent = {
      ...s,
      certificates: s.certificates.map((c) => {
        const ch = m.get(c.id);
        return ch ? { ...c, previous_number: c.certificate_number, certificate_number: ch.to } : c;
      }),
    };
    await saveAdminStudent(next, s, actor, 'renumérotation');
    done += new Set(m.values()).size;
  }
  return done;
}

/** Remet les anciens numéros (previous_number) sur les certificats renumérotés. */
export async function undoRenumbering(students: AdminStudent[], actor: string): Promise<number> {
  let done = 0;
  for (const s of students) {
    const touched = s.certificates.filter((c) => c.previous_number && c.status !== 'revoked');
    if (!touched.length) continue;
    const next: AdminStudent = {
      ...s,
      certificates: s.certificates.map((c) =>
        c.previous_number && c.status !== 'revoked'
          ? { ...c, certificate_number: c.previous_number, previous_number: '' }
          : c,
      ),
    };
    await saveAdminStudent(next, s, actor, 'annulation renumérotation');
    done += touched.length;
  }
  return done;
}

// Crée les liens manquants et regroupe les BST sur un lien commun (un enregistrement par dossier).
// Les anciens liens d'un module de BST restent valides et affichent les 4 formations.
export async function generateMissingLinks(students: AdminStudent[], actor: string): Promise<number> {
  let count = 0;
  for (const s of students) {
    if (!needsLinkUpdate(s)) continue;
    await saveAdminStudent(s, s, actor, 'liens certificats');
    count += 1;
  }
  return count;
}

/** Met à jour tous les liens publics publiés dont le numéro est encore masqué ou différent. */
export async function refreshAllCertificateLinks(students: AdminStudent[], actor: string): Promise<number> {
  const db = getDb();
  const auditRef = doc(collection(db, 'audit_log'));
  const pendingWrites: { token: string; data: Record<string, unknown> }[] = [];

  const groupsToCheck: { s: AdminStudent; group: AdminCertificate[]; fullId: string; tokens: string[] }[] = [];
  for (const s of students) {
    const fullId = (s.passport || s.national_id).trim();
    if (!fullId) continue;
    for (const group of linkGroups(s.certificates)) {
      const tokens = [...new Set(group.flatMap((c) => [c.link_token, ...(c.link_aliases ?? [])]).filter(Boolean))];
      if (!tokens.length) continue;
      groupsToCheck.push({ s, group, fullId, tokens });
    }
  }

  const snaps = await Promise.all(
    groupsToCheck.map((item) => getDoc(doc(db, 'certificate_links', item.tokens[0]))),
  );

  for (let i = 0; i < groupsToCheck.length; i += 1) {
    const { s, group, fullId, tokens } = groupsToCheck[i];
    const snap = snaps[i];
    if (snap.exists() && str(snap.data().id_masked) === fullId) continue;
    const first = group[0];
    const dates = new Set(group.map((c) => c.completed_on));
    const isBundle = group.length > 1;
    const data = {
      full_name: s.full_name.trim(),
      id_masked: fullId,
      certificate_number: first.certificate_number,
      course_name: isBundle ? first.bundle : first.course_name,
      courses: isBundle
        ? group.map((c) => (dates.size > 1 ? `${c.course_name} (${c.completed_on})` : c.course_name).slice(0, 120))
        : [],
      issued_on: group.map((c) => c.completed_on).sort()[0],
      audit_id: auditRef.id,
      updated_at: serverTimestamp(),
    };
    for (const token of tokens) {
      pendingWrites.push({ token, data });
    }
  }

  if (pendingWrites.length === 0) return 0;

  const batch = writeBatch(db);
  batch.set(auditRef, {
    actor,
    action: 'actualisation liens certificats',
    detail: `numéro complet appliqué sur ${pendingWrites.length} lien(s)`,
    at: serverTimestamp(),
  });
  for (const w of pendingWrites.slice(0, 450)) {
    batch.set(doc(db, 'certificate_links', w.token), w.data);
  }
  await batch.commit();
  return pendingWrites.length;
}

// ---------- Logo du site ----------

/** Enregistre le logo du site (data URL) ou, avec une chaîne vide, revient à l'écusson d'origine. */
export async function saveSiteLogo(logoDataUrl: string, actor: string): Promise<void> {
  const db = getDb();
  const auditRef = doc(collection(db, 'audit_log'));
  const batch = writeBatch(db);
  batch.set(auditRef, {
    actor,
    action: 'logo du site',
    detail: logoDataUrl ? `nouveau logo (${Math.round(logoDataUrl.length / 1024)} Ko)` : 'retour au logo d’origine',
    at: serverTimestamp(),
  });
  batch.set(
    doc(db, 'site_settings', 'branding'),
    { logo_data_url: logoDataUrl, audit_id: auditRef.id, updated_at: serverTimestamp() },
    { merge: true }, // garde l'icône d'onglet
  );
  await batch.commit();
}

/** Enregistre l'icône de l'onglet (PNG 64 x 64 en data URL) ; chaîne vide = icône d'origine. */
export async function saveSiteFavicon(faviconDataUrl: string, actor: string): Promise<void> {
  const db = getDb();
  const auditRef = doc(collection(db, 'audit_log'));
  const batch = writeBatch(db);
  batch.set(auditRef, {
    actor,
    action: 'icône d’onglet',
    detail: faviconDataUrl ? 'nouvelle icône d’onglet' : 'retour à l’icône d’origine',
    at: serverTimestamp(),
  });
  batch.set(
    doc(db, 'site_settings', 'branding'),
    { favicon_data_url: faviconDataUrl, audit_id: auditRef.id, updated_at: serverTimestamp() },
    { merge: true }, // garde le logo et le titre
  );
  await batch.commit();
}

/** Enregistre le titre du site ; chaîne vide = titre d'origine. */
export async function saveSiteTitle(siteTitle: string, actor: string): Promise<void> {
  const clean = siteTitle.trim().slice(0, 120);
  const db = getDb();
  const auditRef = doc(collection(db, 'audit_log'));
  const batch = writeBatch(db);
  batch.set(auditRef, {
    actor,
    action: 'titre du site',
    detail: clean ? `nouveau titre : « ${clean} »` : 'retour au titre d’origine',
    at: serverTimestamp(),
  });
  batch.set(
    doc(db, 'site_settings', 'branding'),
    { site_title: clean, audit_id: auditRef.id, updated_at: serverTimestamp() },
    { merge: true }, // garde le logo, l'icône et le domaine
  );
  await batch.commit();
}

/** Enregistre le domaine des liens de vérification des certificats ; chaîne vide = valeur par défaut. */
export async function saveCertificateBaseUrl(baseUrl: string, actor: string): Promise<string> {
  const raw = baseUrl.trim();
  const clean = raw ? cleanCertificateBase(raw) : '';
  if (raw && !clean) {
    throw new Error('Le domaine doit commencer par https:// (ex. https://scms.panamamaritimetraining.co).');
  }
  const db = getDb();
  const auditRef = doc(collection(db, 'audit_log'));
  const batch = writeBatch(db);
  batch.set(auditRef, {
    actor,
    action: 'domaine certificats',
    detail: clean ? `domaine des liens : ${clean}` : 'retour au domaine par défaut',
    at: serverTimestamp(),
  });
  batch.set(
    doc(db, 'site_settings', 'branding'),
    { certificate_base_url: clean, audit_id: auditRef.id, updated_at: serverTimestamp() },
    { merge: true }, // garde le logo, le titre et l'icône
  );
  await batch.commit();
  return clean;
}

// ---------- Apparence du portail des certificats ----------

export async function saveCertificatePortalStyle(style: PortalStyle, actor: string): Promise<void> {
  const clean = sanitizePortalStyle(style);
  const db = getDb();
  const auditRef = doc(collection(db, 'audit_log'));
  const batch = writeBatch(db);
  batch.set(auditRef, {
    actor,
    action: 'portail certificats',
    detail: `apparence : fond ${clean.page_bg}, carte ${clean.card_bg}, bandeau ${clean.header_bg}, accent ${clean.accent}, ${clean.card_style}, logo ${clean.logo_position}${clean.footer_note ? ', note de bas de page' : ''}${clean.bg_image ? `, image d’arrière-plan (${clean.bg_fit})` : ''}`,
    at: serverTimestamp(),
  });
  batch.set(doc(db, 'site_settings', 'certificate_portal'), {
    ...clean,
    audit_id: auditRef.id,
    updated_at: serverTimestamp(),
  });
  await batch.commit();
}

// ---------- Inscriptions ----------

export async function listRegistrations(): Promise<AdminRegistration[]> {
  const snap = await getDocs(
    query(collection(getDb(), 'registrations'), orderBy('created_at', 'desc'), limit(200)),
  );
  return snap.docs.map((d) => {
    const x = d.data();
    const p = (x.payments ?? {}) as Record<string, unknown>;
    const courses = Array.isArray(x.courses) ? x.courses : [];
    return {
      reference: d.id,
      created_at: iso(x.created_at),
      last_name: str(x.last_name),
      first_names: str(x.first_names),
      email: str(x.email),
      nationality: str(x.nationality),
      id_type: x.id_type === 'passport' ? 'passport' : 'national_id',
      id_number: str(x.id_number),
      birth_date: str(x.birth_date),
      photo_data_url: str(x.photo_data_url),
      id_document_data_url: str(x.id_document_data_url),
      position: str(x.position),
      courses: courses.map((c) => {
        const r = (c ?? {}) as Record<string, unknown>;
        return { id: str(r.id), name: str(r.name), imo_number: str(r.imo_number) || null, price_usd: num(r.price_usd) };
      }),
      quote_total_usd: num(x.quote_total_usd),
      quote_deposit_usd: num(x.quote_deposit_usd),
      quote_discount_usd: num(x.quote_discount_usd) ?? 0,
      status: ((['pending_deposit', 'deposit_paid', 'in_training', 'balance_due', 'completed', 'cancelled'] as string[]).includes(str(x.status)) ? x.status : 'pending_deposit') as RegistrationStatus,
      payments: {
        deposit_usd: num(p.deposit_usd),
        deposit_on: str(p.deposit_on),
        balance_usd: num(p.balance_usd),
        balance_on: str(p.balance_on),
      },
      admin_notes: str(x.admin_notes),
    };
  });
}

export async function updateRegistration(
  reg: AdminRegistration,
  patch: { status: RegistrationStatus; payments: RegistrationPayments; admin_notes: string },
  actor: string,
): Promise<void> {
  const db = getDb();
  const auditRef = doc(collection(db, 'audit_log'));
  const batch = writeBatch(db);
  const changes: string[] = [];
  if (patch.status !== reg.status) changes.push(`statut ${reg.status} -> ${patch.status}`);
  if (JSON.stringify(patch.payments) !== JSON.stringify(reg.payments)) changes.push('paiements modifiés');
  if (patch.admin_notes !== reg.admin_notes) changes.push('notes modifiées');
  batch.set(auditRef, {
    actor,
    action: 'inscription',
    registration: reg.reference,
    detail: changes.join(' ; ') || 'enregistrement sans changement',
    at: serverTimestamp(),
  });
  batch.update(doc(db, 'registrations', reg.reference), {
    status: patch.status,
    payments: patch.payments,
    admin_notes: patch.admin_notes,
    audit_id: auditRef.id,
    updated_by: actor,
    updated_at: serverTimestamp(),
  });
  await batch.commit();
}

// ---------- Catalogue des formations ----------

export interface CatalogState {
  courses: Course[];
  /** 0 tant que le catalogue n'a jamais été enregistré dans la base (le site affiche alors la liste d'origine). */
  version: number;
}

export async function loadAdminCatalog(): Promise<CatalogState> {
  const snap = await getDoc(doc(getDb(), 'catalog', 'courses'));
  if (!snap.exists()) return { courses: structuredClone(COURSES), version: 0 };
  const data = snap.data();
  const courses = parseCourses(data.courses);
  if (!courses) throw new Error('Le catalogue enregistré est illisible : contactez le développeur avant de le modifier.');
  return { courses, version: Number(data.version) || 0 };
}

// Un document unique pour tout le catalogue : le site le lit en une requête. L'écriture est
// versionnée (deux administrateurs ne s'écrasent pas) et journalisée dans la même transaction.
export async function saveCatalog(next: Course[], base: CatalogState, actor: string): Promise<void> {
  const db = getDb();
  const ref = doc(db, 'catalog', 'courses');
  const auditRef = doc(collection(db, 'audit_log'));
  const courses = next.map((c) => ({
    id: c.id,
    imo_number: c.imo_number,
    name: c.name.trim(),
    duration_days: c.duration_days,
    duration_hours: c.duration_hours,
    category: c.category.trim() || 'Other',
    image_url: c.image_url,
    price_usd: c.price_usd,
    ...(c.framework ? { framework: c.framework } : {}),
    ...(c.hidden ? { hidden: true } : {}),
    ...(c.module_course_ids?.length ? { module_course_ids: c.module_course_ids } : {}),
  }));
  await runTransaction(db, async (tx) => {
    const current = await tx.get(ref);
    const version = current.exists() ? Number(current.data().version) || 0 : 0;
    if (version !== base.version) {
      throw new Error('Le catalogue a été modifié par quelqu’un d’autre entre-temps. Rechargez la page, puis refaites vos modifications.');
    }
    tx.set(auditRef, {
      actor,
      action: 'catalogue',
      detail: describeCatalogChanges(base.courses, next),
      at: serverTimestamp(),
    });
    tx.set(ref, {
      courses,
      version: version + 1,
      updated_at: serverTimestamp(),
      audit_id: auditRef.id,
    });
  });
  resetCatalogCache();
}

// ---------- Messages et journal ----------

export async function listMessages(): Promise<AdminMessage[]> {
  const snap = await getDocs(
    query(collection(getDb(), 'contact_messages'), orderBy('created_at', 'desc'), limit(200)),
  );
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      created_at: iso(x.created_at),
      name: str(x.name),
      email: str(x.email),
      subject: str(x.subject),
      message: str(x.message),
      handled: x.handled === true,
      handled_by: str(x.handled_by),
    };
  });
}

export async function setMessageHandled(id: string, handled: boolean, actor: string): Promise<void> {
  await updateDoc(doc(getDb(), 'contact_messages', id), {
    handled,
    handled_by: handled ? actor : '',
    handled_at: serverTimestamp(),
  });
}

export async function listAudit(): Promise<AuditEntry[]> {
  const snap = await getDocs(query(collection(getDb(), 'audit_log'), orderBy('at', 'desc'), limit(300)));
  return snap.docs.map((d) => {
    const x = d.data();
    return {
      id: d.id,
      at: iso(x.at),
      actor: str(x.actor),
      action: str(x.action),
      student_id: str(x.student_id),
      registration: str(x.registration),
      detail: str(x.detail),
    };
  });
}
