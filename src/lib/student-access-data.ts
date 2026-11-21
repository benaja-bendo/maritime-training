import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from '@/lib/firebase';
import type { Course } from '@/types';
import type {
  CreateStudentAccessInput,
  StudentAccessRecord,
} from '@/types/student-access';
import { calculateCalibratedHours } from '@/lib/pedagogy-generator';
import { listSavedPedagogicalIndex } from '@/lib/pedagogy-data';

const STORAGE_PREFIX = 'pmts_access_';
const STORAGE_INDEX = 'pmts_access_index';

// Alphabet lisible sans caractères ambigus (pas de 0, O, 1, I)
const TOKEN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateAccessToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const code = Array.from(bytes, (b) => TOKEN_ALPHABET[b % TOKEN_ALPHABET.length]).join('');
  return `PMTS-ACC-${code}`;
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

function getLocalRecords(): StudentAccessRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_INDEX);
    if (!raw) return [];
    const tokens: string[] = JSON.parse(raw);
    const records: StudentAccessRecord[] = [];
    for (const t of tokens) {
      const item = localStorage.getItem(`${STORAGE_PREFIX}${t}`);
      if (item) {
        records.push(JSON.parse(item));
      }
    }
    return records;
  } catch {
    return [];
  }
}

function saveLocalRecord(record: StudentAccessRecord) {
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
 * Crée un accès étudiant sécurisé et unique dans Firestore
 */
export async function createStudentAccess(
  input: CreateStudentAccessInput,
  catalog: Course[],
  actorEmail: string
): Promise<StudentAccessRecord> {
  const token = generateAccessToken();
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
    student_code: input.student_code?.trim() || '',
    assigned_course_ids: input.assigned_course_ids,
    assigned_courses: assignedSummaries,
    created_at: now.toISOString(),
    created_by: actorEmail || 'admin',
    expires_at: expiresAt,
    status: 'active',
    notes: input.notes?.trim() || '',
  };

  // 1. Sauvegarde locale immédiate
  saveLocalRecord(record);

  // 2. Sauvegarde Firestore
  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(getDb(), 'student_access', token), record);
    } catch (err) {
      console.warn('Avertissement Firestore student_access (sauvegardé localement) :', err);
    }
  }

  return record;
}

/**
 * Liste tous les accès étudiants générés
 */
export async function listStudentAccessRecords(): Promise<StudentAccessRecord[]> {
  const localList = getLocalRecords();
  const map = new Map<string, StudentAccessRecord>(localList.map((r) => [r.token, r]));

  if (isFirebaseConfigured) {
    try {
      const snap = await getDocs(
        query(collection(getDb(), 'student_access'), orderBy('created_at', 'desc'))
      );
      snap.forEach((d) => {
        const item = d.data() as StudentAccessRecord;
        map.set(item.token, item);
        saveLocalRecord(item);
      });
    } catch (err) {
      console.warn('Lecture Firestore student_access indisponible, repli local :', err);
    }
  }

  return Array.from(map.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

/**
 * Récupère un accès étudiant par son token unique (utilisé par l'espace étudiant)
 */
export async function getStudentAccessByToken(token: string): Promise<StudentAccessRecord | null> {
  const cleanToken = token.trim();

  // 1. Essai Firestore
  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(getDb(), 'student_access', cleanToken));
      if (snap.exists()) {
        const record = snap.data() as StudentAccessRecord;
        saveLocalRecord(record);
        return checkExpiration(record);
      }
    } catch (err) {
      console.warn('Lecture Firestore token indisponible, repli local :', err);
    }
  }

  // 2. Repli local
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${cleanToken}`);
    if (raw) {
      const record = JSON.parse(raw) as StudentAccessRecord;
      return checkExpiration(record);
    }
  } catch {
    // ignore
  }

  return null;
}

function checkExpiration(record: StudentAccessRecord): StudentAccessRecord {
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
  const current = await getStudentAccessByToken(token);
  if (!current) throw new Error('Accès introuvable.');

  const updatedSummaries = await buildAssignedSummaries(newCourseIds, catalog);
  const updated: StudentAccessRecord = {
    ...current,
    assigned_course_ids: newCourseIds,
    assigned_courses: updatedSummaries,
  };

  saveLocalRecord(updated);

  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(getDb(), 'student_access', token), {
        assigned_course_ids: newCourseIds,
        assigned_courses: updatedSummaries,
        updated_at: new Date().toISOString(),
        updated_by: actorEmail,
      });
    } catch (err) {
      console.warn('Erreur mise à jour Firestore student_access :', err);
    }
  }
}

/**
 * Révoque un accès étudiant
 */
export async function revokeStudentAccess(token: string, actorEmail: string): Promise<void> {
  const current = await getStudentAccessByToken(token);
  if (!current) throw new Error('Accès introuvable.');

  const updated: StudentAccessRecord = {
    ...current,
    status: 'revoked',
  };

  saveLocalRecord(updated);

  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(getDb(), 'student_access', token), {
        status: 'revoked',
        revoked_at: new Date().toISOString(),
        revoked_by: actorEmail,
      });
    } catch (err) {
      console.warn('Erreur révocation Firestore student_access :', err);
    }
  }
}

/**
 * Réactive un accès étudiant révoqué
 */
export async function reactivateStudentAccess(token: string, actorEmail: string): Promise<void> {
  const current = await getStudentAccessByToken(token);
  if (!current) throw new Error('Accès introuvable.');

  const updated: StudentAccessRecord = {
    ...current,
    status: 'active',
  };

  saveLocalRecord(updated);

  if (isFirebaseConfigured) {
    try {
      await updateDoc(doc(getDb(), 'student_access', token), {
        status: 'active',
        reactivated_at: new Date().toISOString(),
        reactivated_by: actorEmail,
      });
    } catch (err) {
      console.warn('Erreur réactivation Firestore student_access :', err);
    }
  }
}

/**
 * Régénère un nouveau jeton unique (invalide le précédent et crée un nouveau lien)
 */
export async function regenerateStudentAccessToken(
  oldToken: string,
  catalog: Course[],
  actorEmail: string
): Promise<StudentAccessRecord> {
  const old = await getStudentAccessByToken(oldToken);
  if (!old) throw new Error('Accès introuvable.');

  // 1. Révoque l'ancien
  await revokeStudentAccess(oldToken, actorEmail);

  // 2. Crée le nouveau token
  return createStudentAccess(
    {
      student_name: old.student_name,
      student_email: old.student_email,
      student_id_number: old.student_id_number,
      registration_ref: old.registration_ref,
      student_code: old.student_code,
      assigned_course_ids: old.assigned_course_ids,
      notes: old.notes,
    },
    catalog,
    actorEmail
  );
}
