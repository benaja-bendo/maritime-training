import { todayInPanama } from '@/lib/verification';
import type { AdminCertificate, AdminStudent } from '@/types/admin';

// Règles métier des certificats, sans dépendance à Firebase (testables seules).

export const emptyStudent = (): AdminStudent => ({
  id: '',
  student_code: '',
  full_name: '',
  national_id: '',
  passport: '',
  nationality: '',
  photo_data_url: '',
  notes: '',
  certificates: [],
});

export const newCertificate = (course: {
  name: string;
  imo_number: string | null;
}): AdminCertificate => ({
  id: crypto.randomUUID(),
  course_name: course.name,
  imo_number: course.imo_number,
  certificate_number: '',
  completed_on: '',
  valid_until: '',
  session_start: '',
  session_end: '',
  mode: '',
  result: '',
  assessor: '',
  status: 'draft',
  revoked_reason: '',
  published_by: '',
  published_on: '',
  bundle: '',
  link_token: '',
  link_aliases: [],
  previous_number: '',
});

// ---------- Numéros de certificat : PMTS/<sigle>/<AAAA>-<MM>-<numéro> ----------

export const START_CERT_NUMBER = 43289;
export const NEW_FORMAT = /^PMTS\/[A-Z0-9]{1,10}\/\d{4}-\d{2}-\d+$/;

// Sigle d'une formation : celui entre parenthèses s'il existe (« Basic Safety Training (BST) » -> BST),
// sinon les initiales des mots significatifs (un sigle déjà en capitales, ex. ISM, est gardé entier).
const SIGLE_SKIP = new Set(['AND', 'OF', 'THE', 'FOR', 'IN', 'TO', 'WITH', 'ON', 'A', 'AN', 'ONLINE', 'PERSON', 'LEVEL']);
export function courseSigle(name: string): string {
  const paren = [...name.matchAll(/\(([A-Z0-9][A-Z0-9-]{1,9})\)/g)].map((m) => m[1].replace(/-/g, ''));
  if (paren.length) return paren[paren.length - 1];
  const words = name
    .split(/\s+[–-]\s+/)[0]
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .split(/[^A-Za-z0-9]+/)
    .filter((w) => w && !SIGLE_SKIP.has(w.toUpperCase()));
  const sigle = words.map((w) => (w.length > 1 && w === w.toUpperCase() ? w : w[0].toUpperCase())).join('');
  return (sigle || 'CRS').slice(0, 8);
}

export interface RenumberChange {
  studentId: string;
  studentName: string;
  certIds: string[]; // plusieurs pour un BST (4 modules, un seul numéro)
  course: string;
  from: string;
  to: string;
}

/**
 * Prépare le passage des numéros existants au nouveau format, sans rien écrire.
 * - Ancien format PMTS-AAAA-MM-N : on garde l'année, le mois et le même numéro d'ordre.
 * - Autre numéro (ou vide) : nouveau numéro d'ordre à la suite du plus grand existant, par date
 *   d'obtention, avec l'année et le mois de la date d'obtention.
 * Les certificats révoqués (figés) et ceux déjà au nouveau format ne changent pas.
 */
export function planRenumbering(students: AdminStudent[]): RenumberChange[] {
  const used = new Set<string>();
  let maxSeq = START_CERT_NUMBER - 1;
  for (const s of students) {
    for (const c of s.certificates) {
      const n = c.certificate_number.trim().toUpperCase();
      if (n) used.add(n);
      const m = n.match(/(\d{5,})$/);
      if (m) maxSeq = Math.max(maxSeq, Number(m[1]));
    }
  }

  // Un groupe = un numéro à changer pour une personne (les modules d'un BST le partagent).
  const groups: (Omit<RenumberChange, 'to'> & { date: string; bundle: string })[] = [];
  for (const s of students) {
    const seen = new Map<string, (typeof groups)[number]>();
    for (const c of s.certificates) {
      if (c.status === 'revoked') continue;
      const num = c.certificate_number.trim();
      if (!num || NEW_FORMAT.test(num)) continue; // sans numéro : il en recevra un au nouveau format à la saisie
      const key = c.bundle && num ? `${c.bundle}|${num}` : c.id;
      const g = seen.get(key);
      if (g) {
        g.certIds.push(c.id);
        continue;
      }
      const group = {
        studentId: s.id,
        studentName: s.full_name,
        certIds: [c.id],
        course: c.bundle || c.course_name,
        from: num,
        date: c.completed_on,
        bundle: c.bundle,
      };
      seen.set(key, group);
      groups.push(group);
    }
  }
  groups.sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));

  const today = new Date();
  return groups.map((g) => {
    const sigle = courseSigle(g.course);
    const old = g.from.toUpperCase().match(/^PMTS-?(\d{4})-?(\d{2})-(\d+)$/);
    let candidate: string;
    if (old) {
      candidate = `PMTS/${sigle}/${old[1]}-${old[2]}-${old[3]}`;
    } else {
      const [y, m] = g.date ? g.date.split('-') : [String(today.getFullYear()), String(today.getMonth() + 1).padStart(2, '0')];
      do {
        maxSeq += 1;
        candidate = `PMTS/${sigle}/${y}-${m}-${maxSeq}`;
      } while (used.has(candidate.toUpperCase()));
    }
    used.add(candidate.toUpperCase());
    const { date: _d, bundle: _b, ...rest } = g; // eslint-disable-line @typescript-eslint/no-unused-vars
    return { ...rest, to: candidate };
  });
}

// Ce qu'il faut renseigner avant qu'un certificat puisse être vu du public.
export function missingForPublish(c: AdminCertificate, today = todayInPanama()): string[] {
  const out: string[] = [];
  if (!c.certificate_number.trim()) out.push('numéro de certificat');
  if (!c.completed_on) out.push('date d’obtention');
  if (!c.mode) out.push('mode (présentiel, en ligne, mixte)');
  if (c.result !== 'passed') out.push('résultat « réussi »');
  if (!c.assessor.trim()) out.push('évaluateur');
  if (c.session_start && c.session_end && c.session_end < c.session_start) {
    out.push('fin de session antérieure au début');
  }
  if (c.completed_on && c.session_start && c.completed_on < c.session_start) {
    out.push('date d’obtention antérieure au début de session');
  }
  if (c.completed_on && c.completed_on > today) out.push('date d’obtention dans le futur');
  if (c.valid_until && c.completed_on && c.valid_until < c.completed_on) {
    out.push('échéance antérieure à l’obtention');
  }
  return out;
}
