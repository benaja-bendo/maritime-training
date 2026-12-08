export type AccessStatus = 'active' | 'revoked' | 'expired';

export interface AssignedCourseSummary {
  course_id: string;
  course_name: string;
  imo_number: string | null;
  category: string;
  duration_days: number | null;
  duration_hours: number | null;
  has_pedagogical_content: boolean;
  total_calibrated_hours: number;
}

export interface StudentAccessRecord {
  id: string; // Identifiant interne unique
  token: string; // Token d'accès sécurisé dans l'URL (ex: PMTS-ACC-7K9F2M)
  student_name: string;
  student_email: string;
  student_id_number?: string;
  registration_ref?: string; // Référence d'inscription (ex: PMTS-R5WM6ZNQ) si lié
  student_code?: string; // Numéro d'étudiant généré (ex: SCMS-STU-7K9F2M)
  password_hash?: string; // Empreinte SHA-256 du mot de passe d'accès
  assigned_course_ids: string[];
  assigned_courses: AssignedCourseSummary[];
  created_at: string;
  created_by: string;
  expires_at: string | null; // null si illimité
  status: AccessStatus;
  last_accessed_at?: string | null;
  notes?: string;
}

export interface CreateStudentAccessInput {
  student_name: string;
  student_email: string;
  student_id_number?: string;
  registration_ref?: string;
  student_code?: string;
  password?: string;
  assigned_course_ids: string[];
  expires_in_days?: number | null; // null si permanent
  notes?: string;
}
