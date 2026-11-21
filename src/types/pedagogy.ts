export interface CourseChapter {
  id: string;
  title: string;
  duration_minutes: number;
  content: string; // Contenu textuel complet du cours
  key_takeaways: string[]; // Points clés à retenir
}

export interface CourseModule {
  id: string;
  module_number: number;
  title: string;
  description: string;
  duration_hours: number;
  objectives: string[];
  chapters: CourseChapter[];
  summary: string;
}

export type PedagogicalStatus = 'draft' | 'reviewed' | 'published';

export interface CoursePedagogicalContent {
  course_id: string;
  course_name: string;
  imo_number: string | null;
  category: string;
  duration_days: number | null;
  duration_hours: number | null;
  total_calibrated_hours: number;
  regulatory_framework: string; // STCW / IMO / MLC / ISM / Industry
  target_audience: string;
  prerequisites: string[];
  general_objectives: string[];
  modules: CourseModule[];
  status: PedagogicalStatus;
  updated_at: string;
  updated_by: string;
  version: number;
}
