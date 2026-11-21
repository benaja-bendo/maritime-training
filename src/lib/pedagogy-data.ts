import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from '@/lib/firebase';
import type { CoursePedagogicalContent } from '@/types/pedagogy';

const STORAGE_PREFIX = 'pmts_pedagogy_';

/**
 * Charge le contenu pédagogique d'une formation par son identifiant unique.
 * Consulte Firestore en priorité, avec repli transparent sur le miroir local.
 */
export async function loadCoursePedagogicalContent(
  courseId: string
): Promise<CoursePedagogicalContent | null> {
  if (!courseId) return null;

  // 1. Essai Firestore si configuré
  if (isFirebaseConfigured) {
    try {
      const snap = await getDoc(doc(getDb(), 'course_pedagogy', courseId));
      if (snap.exists()) {
        const data = snap.data() as CoursePedagogicalContent;
        // Met à jour le cache local miroir
        try {
          localStorage.setItem(`${STORAGE_PREFIX}${courseId}`, JSON.stringify(data));
        } catch {
          // ignore localStorage quota
        }
        return data;
      }
    } catch (err) {
      console.warn('Lecture Firestore indisponible ou non autorisée, utilisation du cache local :', err);
    }
  }

  // 2. Repli sur le stockage local
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${courseId}`);
    if (raw) {
      return JSON.parse(raw) as CoursePedagogicalContent;
    }
  } catch (e) {
    console.error('Erreur lecture cache local :', e);
  }

  return null;
}

/**
 * Enregistre le contenu pédagogique structuré dans Firestore et dans le miroir local.
 */
export async function saveCoursePedagogicalContent(
  content: CoursePedagogicalContent,
  actorEmail: string
): Promise<void> {
  const updated: CoursePedagogicalContent = {
    ...content,
    updated_at: new Date().toISOString(),
    updated_by: actorEmail || 'admin',
    version: (content.version || 1) + 1,
  };

  // 1. Sauvegarde locale immédiate (garantie anti-perte)
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${content.course_id}`, JSON.stringify(updated));
    // Enregistre aussi dans l'index local
    const index = getLocalIndex();
    index[content.course_id] = {
      status: updated.status,
      updated_at: updated.updated_at,
      version: updated.version,
      module_count: updated.modules.length,
    };
    localStorage.setItem('pmts_pedagogy_index', JSON.stringify(index));
  } catch (err) {
    console.warn('Erreur écriture cache local :', err);
  }

  // 2. Sauvegarde Firestore
  if (isFirebaseConfigured) {
    try {
      await setDoc(doc(getDb(), 'course_pedagogy', content.course_id), updated);
    } catch (err) {
      console.warn('Avertissement Firestore (enregistré localement) :', err);
      // On ne bloque pas l'utilisateur si la connexion réseau est coupée
    }
  }
}

/**
 * Récupère l'index de toutes les formations ayant déjà un contenu pédagogique sauvegardé.
 */
function getLocalIndex(): Record<
  string,
  { status: string; updated_at: string; version: number; module_count: number }
> {
  try {
    const raw = localStorage.getItem('pmts_pedagogy_index');
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export async function listSavedPedagogicalIndex(): Promise<
  Record<string, { status: string; updated_at: string; version: number; module_count: number }>
> {
  const index = getLocalIndex();

  if (isFirebaseConfigured) {
    try {
      const snap = await getDocs(collection(getDb(), 'course_pedagogy'));
      snap.forEach((d) => {
        const data = d.data() as Partial<CoursePedagogicalContent>;
        index[d.id] = {
          status: data.status ?? 'draft',
          updated_at: data.updated_at ?? '',
          version: data.version ?? 1,
          module_count: data.modules?.length ?? 0,
        };
      });
    } catch {
      // repli sur index local
    }
  }

  return index;
}
