import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from '@/lib/firebase';
import type { Course } from '@/types';
import type {
  CreateStudentAccessInput,
  StudentAccessPrivate,
  StudentAccessPublic,
  StudentAccessRecord,
} from '@/types/student-access';
import { calculateCalibratedHours } from '@/lib/pedagogy-generator';
import { listSavedPedagogicalIndex } from '@/lib/pedagogy-data';

// Deux collections Firestore pour un même accès (même identifiant : le jeton) :
// - `student_access/{token}` : partie publique, lue par la page /learn/<token> ;
// - `admin_student_access/{token}` : e-mail, n° de pièce, notes, auteur. Personnel seulement.
const PUBLIC_COLLECTION = 'student_access';
const PRIVATE_COLLECTION = 'admin_student_access';

// Champs qu'un ancien document public (créé avant la séparation) peut encore contenir.
const PRIVATE_KEYS = [
  'id',
  'student_email',
  'student_id_number',
  'student_code',
  'created_by',
  'notes',
  'last_accessed_at',
  'updated_by',
  'revoked_at',
  'revoked_by',
  'reactivated_at',
  'reactivated_by',
] as const;

const STORAGE_PREFIX = 'pmts_access_';
const STORAGE_INDEX = 'pmts_access_index';
const CRED_STORAGE_KEY = 'pmts_access_creds_v1';

// Alphabet lisible sans caractères ambigus (pas de 0, O, 1, I)
const TOKEN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode(len: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => TOKEN_ALPHABET[b % TOKEN_ALPHABET.length]).join('');
}

export function generateAccessToken(): string {
  return `PMTS-ACC-${randomCode(8)}`;
}

export function generateStudentCode(): string {
  return `SCMS-${randomCode(6)}`;
}

export function generateStudentPassword(): string {
  return randomCode(8);
}

/** Empreinte SHA-256 hexadécimale d'un texte. */
export async function hashAccessPassword(password: string): Promise<string> {
  const encoded = new TextEncoder().encode(password.trim());
  const buf = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Clé de recherche publique d'un accès étudiant (SHA-256 de l'identifiant normalisé). */
export async function studentLoginKey(username: string): Promise<string> {
  const clean = username.trim().toLowerCase();
  const encoded = new TextEncoder().encode(`student_login:${clean}`);
  const buf = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function acceptedIdentifiers(record: StudentAccessRecord): string[] {
  return [
    record.student_email,
    record.student_code,
    record.registration_ref,
    record.student_id_number,
    record.token,
  ]
    .map((v) => (v ?? '').trim().toLowerCase())
    .filter(Boolean);
}

/** Vérifie l'identifiant (email, numéro d'étudiant, dossier ou pièce) et le mot de passe. */
export async function verifyStudentCredentials(
  record: StudentAccessRecord,
  usernameInput: string,
  passwordInput: string,
): Promise<boolean> {
  const u = usernameInput.trim().toLowerCase();
  if (!u) return false;
  if (!acceptedIdentifiers(record).includes(u)) return false;

  if (!record.password_hash) return true;
  const pw = passwordInput.trim();
  if (!pw) return false;
  const hash = await hashAccessPassword(pw);
  return hash === record.password_hash;
}

/** Enregistre les clés d'identifiant (SHA-256) pour permettre la connexion directe sans /learn/<jeton>. */
export async function indexStudentAccessKeys(records: StudentAccessRecord[]): Promise<void> {
  if (!isFirebaseConfigured || records.length === 0) return;
  const db = getDb();
  const entries: { key: string; token: string }[] = [];
  for (const rec of records) {
    if (rec.status === 'revoked') continue;
    const ids = [...new Set(acceptedIdentifiers(rec))];
    const hashes = await Promise.all(ids.map((id) => studentLoginKey(id)));
    for (const key of hashes) {
      entries.push({ key, token: rec.token });
    }
  }
  for (let i = 0; i < entries.length; i += 400) {
    const batch = writeBatch(db);
    for (const item of entries.slice(i, i + 400)) {
      batch.set(doc(db, 'student_access_keys', item.key), { token: item.token });
    }
    await batch.commit();
  }
}

/** Recherche et vérifie un étudiant directement par son identifiant + mot de passe (sans jeton dans l'URL). */
export async function loginStudentWithoutToken(
  username: string,
  password: string,
): Promise<{ record: StudentAccessRecord } | { error: string }> {
  const cleanUser = username.trim().toLowerCase();
  if (!cleanUser) {
    return { error: 'Please enter your username.' };
  }

  let record: StudentAccessRecord | null = null;
  if (isFirebaseConfigured) {
    try {
      const key = await studentLoginKey(cleanUser);
      const alias = await getDoc(doc(getDb(), 'student_access_keys', key));
      const token = alias.exists() ? (alias.data() as { token?: unknown }).token : null;
      if (typeof token === 'string' && token) {
        record = await getStudentAccessByToken(token);
      }
    } catch (err) {
      console.warn('Recherche student_access_keys indisponible :', err);
    }
  }

  if (!record) {
    const localMatch = getLocalRecords().find(
      (r) => r.status !== 'revoked' && acceptedIdentifiers(r).includes(cleanUser),
    );
    if (localMatch) record = checkExpiration(localMatch);
  }

  if (!record) {
    return { error: 'Invalid username or password.' };
  }
  if (record.status === 'revoked') {
    return { error: 'This access has been revoked by the administration.' };
  }
  if (record.status === 'expired') {
    return { error: 'This access has expired.' };
  }

  const ok = await verifyStudentCredentials(record, username, password);
  if (!ok) {
    return { error: 'Invalid username or password.' };
  }
  return { record };
}

function getLocalCredentials(): Record<string, string> {
  try {
    const raw = localStorage.getItem(CRED_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveLocalCredential(token: string, password: string) {
  try {
    const current = getLocalCredentials();
    if (password) current[token] = password;
    else delete current[token];
    localStorage.setItem(CRED_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // sans conséquence
  }
}

function pickPublic(r: StudentAccessPublic): StudentAccessPublic {
  return {
    token: r.token,
    student_name: r.student_name,
    registration_ref: r.registration_ref || '',
    assigned_course_ids: r.assigned_course_ids || [],
    assigned_courses: r.assigned_courses || [],
    created_at: r.created_at,
    expires_at: r.expires_at ?? null,
    status: r.status,
  };
}

function pickPrivate(r: Partial<StudentAccessPrivate>): StudentAccessPrivate {
  return {
    id: r.id || crypto.randomUUID(),
    student_email: r.student_email || '',
    student_id_number: r.student_id_number || '',
    student_code: r.student_code || '',
    created_by: r.created_by || '',
    notes: r.notes || '',
  };
}

function hasPrivateFields(data: Record<string, unknown>): boolean {
  return PRIVATE_KEYS.some((k) => k in data);
}

/**
 * Construit le résumé des formations attribuées
 */
async function buildAssignedSummaries(
  courseIds: string[],
  catalog: Course[]
) {
  const index = await listSavedPedagogicalIndex();
  const catalogMap = new Map(catalog.map((c) => [c.id, c]));

  return courseIds.map((id) => {
    const course = catalogMap.get(id);
    const hasPedagogy = !!index[id];
    return {
      course_id: id,
      course_name: course ? course.name : id,
      imo_number: course ? course.imo_number : null,
      category: course ? course.category : 'STCW',
      duration_days: course ? course.duration_days : null,
      duration_hours: course ? course.duration_hours : null,
      has_pedagogical_content: hasPedagogy,
      total_calibrated_hours: course ? calculateCalibratedHours(course) : 8,
    };
  });
}

// Cache local : sert de secours hors ligne. Il ne contient des données privées que dans le
// navigateur du personnel ; la page /learn n'y enregistre que la partie publique.
function getLocalRecords(): StudentAccessRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_INDEX);
    if (!raw) return [];
    const tokens: string[] = JSON.parse(raw);
    const records: StudentAccessRecord[] = [];
    for (const t of tokens) {
      const item = localStorage.getItem(`${STORAGE_PREFIX}${t}`);
      if (item) {
        const parsed = JSON.parse(item);
        records.push({ ...pickPrivate(parsed), ...pickPublic(parsed) });
      }
    }
    return records;
  } catch {
    return [];
  }
}

function saveLocalRecord(record: StudentAccessPublic | StudentAccessRecord) {
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${record.token}`, JSON.stringify(record));
    const raw = localStorage.getItem(STORAGE_INDEX);
    const tokens: string[] = raw ? JSON.parse(raw) : [];
    if (!tokens.includes(record.token)) {
      tokens.unshift(record.token);
      localStorage.setItem(STORAGE_INDEX, JSON.stringify(tokens));
    }
  } catch (e) {
    console.warn('Erreur cache local accès étudiant :', e);
  }
}

/**
 * Écrit les deux parties d'un accès dans un même lot (tout ou rien).
 * La partie publique est remplacée entièrement : aucun ancien champ privé n'y reste.
 */
async function writeRecord(record: StudentAccessRecord, extraPrivate: Record<string, unknown> = {}) {
  saveLocalRecord(record);
  if (!isFirebaseConfigured) return;
  const db = getDb();
  const batch = writeBatch(db);
  batch.set(doc(db, PUBLIC_COLLECTION, record.token), {
    ...pickPublic(record),
    updated_at: new Date().toISOString(),
  });
  batch.set(
    doc(db, PRIVATE_COLLECTION, record.token),
    { ...pickPrivate(record), ...extraPrivate },
    { merge: true },
  );
  await batch.commit();
}

/**
 * Crée un accès étudiant sécurisé et unique dans Firestore
 */
export async function createStudentAccess(
  input: CreateStudentAccessInput,
  catalog: Course[],
  actorEmail: string
): Promise<{ record: StudentAccessRecord; password: string }> {
  const token = generateAccessToken();
  const studentCode = input.student_code?.trim() || generateStudentCode();
  const plainPassword = input.password?.trim() || generateStudentPassword();
  const passwordHash = await hashAccessPassword(plainPassword);
  const now = new Date();
  let expiresAt: string | null = null;

  if (input.expires_in_days && input.expires_in_days > 0) {
    const expDate = new Date(now.getTime() + input.expires_in_days * 24 * 60 * 60 * 1000);
    expiresAt = expDate.toISOString();
  }

  const assignedSummaries = await buildAssignedSummaries(input.assigned_course_ids, catalog);

  const record: StudentAccessRecord = {
    id: crypto.randomUUID(),
    token,
    student_name: input.student_name.trim(),
    student_email: input.student_email.trim().toLowerCase(),
    student_id_number: input.student_id_number?.trim() || '',
    registration_ref: input.registration_ref?.trim() || '',
    student_code: studentCode,
    password_hash: passwordHash,
    assigned_course_ids: input.assigned_course_ids,
    assigned_courses: assignedSummaries,
    created_at: now.toISOString(),
    created_by: actorEmail || 'admin',
    expires_at: expiresAt,
    status: 'active',
    notes: input.notes?.trim() || '',
  };

  saveLocalRecord(record);
  saveLocalCredential(token, plainPassword);

  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(getDb(), 'student_access', token), record);
      await setDoc(doc(getDb(), 'admin_student_credentials', token), {
        password: plainPassword,
        student_code: studentCode,
        updated_at: now.toISOString(),
        updated_by: actorEmail || 'admin',
      });
      await indexStudentAccessKeys([record]);
    } catch (err) {
      console.warn('Avertissement Firestore student_access (sauvegardé localement) :', err);
    }
  }

  return { record, password: plainPassword };
}

/** Lit les mots de passe stockés pour l'administration (privés). */
export async function listStudentAccessCredentials(): Promise<Record<string, string>> {
  const creds = getLocalCredentials();
  if (isFirebaseConfigured) {
    try {
      const snap = await getDocs(collection(getDb(), 'admin_student_credentials'));
      snap.forEach((d) => {
        const pw = (d.data() as { password?: unknown }).password;
        if (typeof pw === 'string' && pw) {
          creds[d.id] = pw;
          saveLocalCredential(d.id, pw);
        }
      });
    } catch (err) {
      console.warn('Lecture admin_student_credentials indisponible :', err);
    }
  }
  return creds;
}

/** Met à jour (ou réinitialise) le mot de passe d'un accès étudiant existant. */
export async function updateStudentAccessPassword(
  token: string,
  newPassword: string,
  actorEmail: string,
): Promise<string> {
  const plain = newPassword.trim() || generateStudentPassword();
  const hash = await hashAccessPassword(plain);
  const current = await getStudentAccessByToken(token);
  if (current) {
    saveLocalRecord({ ...current, password_hash: hash });
  }
  saveLocalCredential(token, plain);

  if (isFirebaseConfigured) {
    await updateDoc(doc(getDb(), 'student_access', token), {
      password_hash: hash,
      updated_at: new Date().toISOString(),
      updated_by: actorEmail,
    });
    await setDoc(doc(getDb(), 'admin_student_credentials', token), {
      password: plain,
      student_code: current?.student_code ?? '',
      updated_at: new Date().toISOString(),
      updated_by: actorEmail,
    });
  }
  return plain;
}

export interface StudentAccessList {
  records: StudentAccessRecord[];
  /** Accès créés avant la séparation, dont le document public contient encore des données privées. */
  legacyTokens: string[];
}

/**
 * Liste tous les accès étudiants générés (personnel seulement)
 */
export async function listStudentAccessRecords(): Promise<StudentAccessList> {
  const localList = getLocalRecords();
  const map = new Map<string, StudentAccessRecord>(localList.map((r) => [r.token, r]));
  const legacyTokens: string[] = [];

  if (isFirebaseConfigured) {
    try {
      const db = getDb();
      const [pubSnap, privSnap] = await Promise.all([
        getDocs(query(collection(db, PUBLIC_COLLECTION), orderBy('created_at', 'desc'))),
        getDocs(collection(db, PRIVATE_COLLECTION)),
      ]);
      const privates = new Map<string, Record<string, unknown>>();
      privSnap.forEach((d) => privates.set(d.id, d.data()));

      pubSnap.forEach((d) => {
        const data = d.data();
        if (hasPrivateFields(data)) legacyTokens.push(d.id);
        // La partie privée l'emporte ; à défaut (ancien document), on lit le document public.
        const priv = privates.get(d.id) ?? data;
        const item: StudentAccessRecord = {
          ...pickPrivate(priv as Partial<StudentAccessPrivate>),
          ...pickPublic({ ...(data as StudentAccessPublic), token: d.id }),
        };
        map.set(item.token, item);
        saveLocalRecord(item);
      });
    } catch (err) {
      console.warn('Lecture Firestore student_access indisponible, repli local :', err);
    }
  }

  const records = Array.from(map.values())
    .map(checkExpiration)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return { records, legacyTokens };
}

/**
 * Déplace les données privées des anciens accès vers `admin_student_access` et réécrit
 * leur document public sans ces données. Le jeton (et donc le lien de l'étudiant) ne change pas.
 */
export async function migrateLegacyStudentAccess(tokens: string[]): Promise<number> {
  if (!isFirebaseConfigured || tokens.length === 0) return 0;
  const db = getDb();
  let done = 0;
  for (const token of tokens) {
    const snap = await getDoc(doc(db, PUBLIC_COLLECTION, token));
    if (!snap.exists()) continue;
    const data = snap.data();
    if (!hasPrivateFields(data)) continue;

    const batch = writeBatch(db);
    batch.set(doc(db, PUBLIC_COLLECTION, token), {
      ...pickPublic({ ...(data as StudentAccessPublic), token }),
      updated_at: new Date().toISOString(),
    });
    const priv: Record<string, unknown> = {};
    for (const k of PRIVATE_KEYS) if (k in data) priv[k] = data[k];
    batch.set(doc(db, PRIVATE_COLLECTION, token), priv, { merge: true });
    await batch.commit();
    done += 1;
  }
  return done;
}

/**
 * Récupère la partie publique d'un accès par son jeton (page /learn).
 */
export async function getStudentAccessByToken(token: string): Promise<StudentAccessPublic | null> {
  const cleanToken = token.trim();

  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(getDb(), PUBLIC_COLLECTION, cleanToken));
      if (snap.exists()) {
        const record = pickPublic({ ...(snap.data() as StudentAccessPublic), token: cleanToken });
        saveLocalRecord(record);
        return checkExpiration(record);
      }
    } catch (err) {
      console.warn('Lecture Firestore token indisponible, repli local :', err);
    }
  }

  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${cleanToken}`);
    if (raw) {
      return checkExpiration(pickPublic(JSON.parse(raw) as StudentAccessPublic));
    }
  } catch {
    // ignore
  }

  return null;
}

/**
 * Récupère un accès complet (parties publique et privée). Personnel seulement.
 */
async function getFullRecord(token: string): Promise<StudentAccessRecord> {
  const cleanToken = token.trim();
  if (isFirebaseConfigured) {
    const db = getDb();
    const [pub, priv] = await Promise.all([
      getDoc(doc(db, PUBLIC_COLLECTION, cleanToken)),
      getDoc(doc(db, PRIVATE_COLLECTION, cleanToken)),
    ]);
    if (!pub.exists()) throw new Error('Accès introuvable.');
    const pubData = pub.data();
    return {
      ...pickPrivate((priv.exists() ? priv.data() : pubData) as Partial<StudentAccessPrivate>),
      ...pickPublic({ ...(pubData as StudentAccessPublic), token: cleanToken }),
    };
  }
  const local = getLocalRecords().find((r) => r.token === cleanToken);
  if (!local) throw new Error('Accès introuvable.');
  return local;
}

function checkExpiration<T extends StudentAccessPublic>(record: T): T {
  if (record.status === 'active' && record.expires_at) {
    if (new Date(record.expires_at).getTime() < Date.now()) {
      return { ...record, status: 'expired' };
    }
  }
  return record;
}

/**
 * Met à jour la liste des cours assignés pour un étudiant
 */
export async function updateAssignedCourses(
  token: string,
  newCourseIds: string[],
  catalog: Course[],
  actorEmail: string
): Promise<void> {
  const current = await getFullRecord(token);
  const updatedSummaries = await buildAssignedSummaries(newCourseIds, catalog);
  await writeRecord(
    { ...current, assigned_course_ids: newCourseIds, assigned_courses: updatedSummaries },
    { updated_at: new Date().toISOString(), updated_by: actorEmail },
  );
}

/**
 * Révoque un accès étudiant
 */
export async function revokeStudentAccess(token: string, actorEmail: string): Promise<void> {
  const current = await getFullRecord(token);
  await writeRecord(
    { ...current, status: 'revoked' },
    { revoked_at: new Date().toISOString(), revoked_by: actorEmail },
  );
}

/**
 * Réactive un accès étudiant révoqué
 */
export async function reactivateStudentAccess(token: string, actorEmail: string): Promise<void> {
  const current = await getFullRecord(token);
  await writeRecord(
    { ...current, status: 'active' },
    { reactivated_at: new Date().toISOString(), reactivated_by: actorEmail },
  );
}

/**
 * Régénère un nouveau jeton unique (invalide le précédent et crée un nouveau lien)
 */
export async function regenerateStudentAccessToken(
  oldToken: string,
  catalog: Course[],
  actorEmail: string
): Promise<{ record: StudentAccessRecord; password: string }> {
  const old = await getStudentAccessByToken(oldToken);
  if (!old) throw new Error('Accès introuvable.');

  const creds = getLocalCredentials();
  await revokeStudentAccess(oldToken, actorEmail);

  return createStudentAccess(
    {
      student_name: old.student_name,
      student_email: old.student_email,
      student_id_number: old.student_id_number,
      registration_ref: old.registration_ref,
      student_code: old.student_code,
      password: creds[oldToken],
      assigned_course_ids: old.assigned_course_ids,
      notes: old.notes,
    },
    catalog,
    actorEmail
  );
}
